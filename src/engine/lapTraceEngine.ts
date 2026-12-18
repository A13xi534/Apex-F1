import { Circuit, Driver, Team } from '../types/f1';
import { getSampledTrack, isProgressInDrsZone } from './trackGeometry';

export interface LapTraceSample {
  distKm: number;
  pct: number;
  sector: 1 | 2 | 3;
  drs: boolean;
  speedA: number;
  speedB: number;
  throttleA: number;
  brakeA: number;
  gearA: number;
  deltaSec: number; // A minus B (negative = A faster)
}

export interface LapTraceReport {
  samples: LapTraceSample[];
  topSpeedA: number;
  topSpeedB: number;
  minSpeedA: number;
  minSpeedB: number;
  finalDeltaSec: number;
  straightDeltaSec: number;
  slowCornerDeltaSec: number;
  fastCornerDeltaSec: number;
}

function computeCurvatures(points: [number, number][]): number[] {
  const n = points.length;
  const raw: number[] = [];
  const step = 4;

  for (let i = 0; i < n; i++) {
    const pPrev = points[(i - step + n) % n];
    const pCurr = points[i];
    const pNext = points[(i + step) % n];

    const v1x = pCurr[0] - pPrev[0];
    const v1y = pCurr[1] - pPrev[1];
    const v2x = pNext[0] - pCurr[0];
    const v2y = pNext[1] - pCurr[1];

    const len1 = Math.hypot(v1x, v1y) || 1;
    const len2 = Math.hypot(v2x, v2y) || 1;
    const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (len1 * len2)));
    const angle = Math.acos(dot); // 0 = straight, ~1.5+ = tight hairpin
    raw.push(angle);
  }

  // Smooth curvature
  return raw.map((_, i) => {
    let sum = 0;
    for (let k = -2; k <= 2; k++) {
      sum += raw[(i + k + n) % n];
    }
    return sum / 5;
  });
}

function speedForCarAtCurvature(
  curv: number,
  drs: boolean,
  team: Team,
  driver: Driver
): number {
  const car = team.car;
  const skill = driver.stats.qualiPace * 0.6 + driver.stats.pace * 0.4;

  // Base speed profile from curvature (0..1.4)
  let baseSpeed: number;
  if (curv < 0.08) {
    // Full straight
    const vMax = 308 + (car.dragEfficiency - 75) * 0.75 + (car.powerUnit - 75) * 0.65 + (drs ? 15 : 0);
    baseSpeed = vMax;
  } else if (curv < 0.28) {
    // Fast corner (210-275 km/h)
    const fastFactor = 1 - (curv - 0.08) / 0.2;
    const cornerBonus = (car.aeroHigh - 75) * 0.62 + (skill - 75) * 0.35;
    baseSpeed = 200 + fastFactor * 72 + cornerBonus;
  } else {
    // Medium/Slow hairpin (72-190 km/h)
    const severity = Math.min(1, (curv - 0.28) / 0.65);
    const lowBonus = (car.aeroLow - 75) * 0.55 + (car.chassis - 75) * 0.45 + (skill - 75) * 0.32;
    baseSpeed = 185 - severity * 106 + lowBonus;
  }

  return Math.max(66, Math.min(352, baseSpeed));
}

export function generateLapTraceComparison(
  circuit: Circuit,
  driverA: Driver,
  teamA: Team,
  driverB: Driver,
  teamB: Team
): LapTraceReport {
  const track = getSampledTrack(circuit);
  const curvatures = computeCurvatures(track.points);
  const totalPts = track.points.length; // 300
  const sampleCount = 100;
  const segDistKm = circuit.lengthKm / sampleCount;

  // First pass: raw target speeds
  const rawA: number[] = [];
  const rawB: number[] = [];
  const sampleCurvs: number[] = [];
  const sampleDrs: boolean[] = [];

  for (let i = 0; i < sampleCount; i++) {
    const frac = i / sampleCount;
    const ptIdx = Math.floor(frac * totalPts) % totalPts;
    const curv = curvatures[ptIdx];
    const drs = isProgressInDrsZone(circuit, frac);
    sampleCurvs.push(curv);
    sampleDrs.push(drs);
    rawA.push(speedForCarAtCurvature(curv, drs, teamA, driverA));
    rawB.push(speedForCarAtCurvature(curv, drs, teamB, driverB));
  }

  // Forward acceleration & backward braking physics smoothing
  const smoothSpeedProfile = (raw: number[], puRating: number) => {
    const v = [...raw];
    const maxAccelPerSeg = 26 + (puRating - 75) * 0.28; // km/h gained per segment
    const maxBrakePerSeg = 48; // F1 brakes ~5G!
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < sampleCount; i++) {
        const next = (i + 1) % sampleCount;
        if (v[next] > v[i] + maxAccelPerSeg) {
          v[next] = v[i] + maxAccelPerSeg;
        }
      }
      for (let i = sampleCount - 1; i >= 0; i--) {
        const prev = (i - 1 + sampleCount) % sampleCount;
        if (v[prev] > v[i] + maxBrakePerSeg) {
          v[prev] = v[i] + maxBrakePerSeg;
        }
      }
    }
    return v;
  };

  const speedsA = smoothSpeedProfile(rawA, teamA.car.powerUnit);
  const speedsB = smoothSpeedProfile(rawB, teamB.car.powerUnit);

  const samples: LapTraceSample[] = [];
  let cumDelta = 0;
  let straightDelta = 0;
  let slowCornerDelta = 0;
  let fastCornerDelta = 0;

  for (let i = 0; i < sampleCount; i++) {
    const frac = i / sampleCount;
    const sA = speedsA[i];
    const sB = speedsB[i];
    const nextSA = speedsA[(i + 1) % sampleCount];

    // Time spent in segment (sec) = distKm / (km/h) * 3600
    const tA = (segDistKm / Math.max(50, sA)) * 3600;
    const tB = (segDistKm / Math.max(50, sB)) * 3600;
    const dT = tA - tB;
    cumDelta += dT;

    if (sampleCurvs[i] < 0.08) straightDelta += dT;
    else if (sampleCurvs[i] < 0.28) fastCornerDelta += dT;
    else slowCornerDelta += dT;

    const braking = nextSA < sA - 6;
    const brakeA = braking ? Math.min(100, Math.round((sA - nextSA) * 2.4)) : 0;
    const throttleA = braking
      ? 0
      : nextSA >= sA - 1
      ? 100
      : Math.max(30, Math.round(85 - sampleCurvs[i] * 50));

    const gearA =
      sA < 92 ? 2 : sA < 130 ? 3 : sA < 170 ? 4 : sA < 212 ? 5 : sA < 252 ? 6 : sA < 292 ? 7 : 8;

    const sector: 1 | 2 | 3 =
      frac < circuit.sectorSplits[0] ? 1 : frac < circuit.sectorSplits[1] ? 2 : 3;

    samples.push({
      distKm: +(frac * circuit.lengthKm).toFixed(2),
      pct: i,
      sector,
      drs: sampleDrs[i],
      speedA: Math.round(sA),
      speedB: Math.round(sB),
      throttleA,
      brakeA,
      gearA,
      deltaSec: +cumDelta.toFixed(3),
    });
  }

  return {
    samples,
    topSpeedA: Math.max(...samples.map((s) => s.speedA)),
    topSpeedB: Math.max(...samples.map((s) => s.speedB)),
    minSpeedA: Math.min(...samples.map((s) => s.speedA)),
    minSpeedB: Math.min(...samples.map((s) => s.speedB)),
    finalDeltaSec: +cumDelta.toFixed(3),
    straightDeltaSec: +straightDelta.toFixed(3),
    slowCornerDeltaSec: +slowCornerDelta.toFixed(3),
    fastCornerDeltaSec: +fastCornerDelta.toFixed(3),
  };
}
