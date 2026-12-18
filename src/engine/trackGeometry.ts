import { Circuit } from '../types/f1';

export interface SampledTrack {
  points: [number, number][];
  cumLengths: number[];
  totalLength: number;
  fullPathD: string;
  sectorPaths: [string, string, string];
  drsPaths: string[];
  startFinish: { x: number; y: number; nx: number; ny: number };
}

const trackCache = new Map<string, SampledTrack>();

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function buildPathSlice(points: [number, number][], startFrac: number, endFrac: number): string {
  const n = points.length;
  const startIdx = Math.floor(((startFrac % 1) + 1) % 1 * n);
  const endIdx = Math.floor(((endFrac % 1) + 1) % 1 * n);
  const segs: [number, number][] = [];

  if (startIdx <= endIdx) {
    for (let i = startIdx; i <= endIdx; i++) {
      segs.push(points[i % n]);
    }
  } else {
    for (let i = startIdx; i < n; i++) {
      segs.push(points[i]);
    }
    for (let i = 0; i <= endIdx; i++) {
      segs.push(points[i]);
    }
  }

  if (segs.length < 2) return '';
  return (
    `M ${segs[0][0].toFixed(1)} ${segs[0][1].toFixed(1)} ` +
    segs
      .slice(1)
      .map((p) => `L ${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
      .join(' ')
  );
}

export function getSampledTrack(circuit: Circuit): SampledTrack {
  const cached = trackCache.get(circuit.id);
  if (cached) return cached;

  const ctrl = circuit.svgPoints;
  const m = ctrl.length;
  const samplesPerSegment = 14;
  const rawPoints: [number, number][] = [];

  for (let i = 0; i < m; i++) {
    const p0 = ctrl[(i - 1 + m) % m];
    const p1 = ctrl[i];
    const p2 = ctrl[(i + 1) % m];
    const p3 = ctrl[(i + 2) % m];
    for (let s = 0; s < samplesPerSegment; s++) {
      const t = s / samplesPerSegment;
      rawPoints.push([
        catmullRom(p0[0], p1[0], p2[0], p3[0], t),
        catmullRom(p0[1], p1[1], p2[1], p3[1], t),
      ]);
    }
  }

  // Arc-length table
  const cumLengths: number[] = [0];
  let totalLength = 0;
  for (let i = 1; i <= rawPoints.length; i++) {
    const prev = rawPoints[i - 1];
    const curr = rawPoints[i % rawPoints.length];
    const dist = Math.hypot(curr[0] - prev[0], curr[1] - prev[1]);
    totalLength += dist;
    cumLengths.push(totalLength);
  }

  // Uniformly resample 300 points so slicing by fraction is uniform
  const uniformCount = 300;
  const uniformPoints: [number, number][] = [];
  for (let i = 0; i < uniformCount; i++) {
    const targetDist = (i / uniformCount) * totalLength;
    let lo = 0;
    let hi = rawPoints.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cumLengths[mid] < targetDist) lo = mid + 1;
      else hi = mid;
    }
    const idx = Math.max(1, Math.min(rawPoints.length, lo));
    const d0 = cumLengths[idx - 1];
    const d1 = cumLengths[idx];
    const alpha = d1 > d0 ? (targetDist - d0) / (d1 - d0) : 0;
    const a = rawPoints[idx - 1];
    const b = rawPoints[idx % rawPoints.length];
    uniformPoints.push([a[0] + (b[0] - a[0]) * alpha, a[1] + (b[1] - a[1]) * alpha]);
  }

  const fullPathD =
    `M ${uniformPoints[0][0].toFixed(1)} ${uniformPoints[0][1].toFixed(1)} ` +
    uniformPoints
      .slice(1)
      .map((p) => `L ${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
      .join(' ') +
    ' Z';

  const [s1End, s2End] = circuit.sectorSplits;
  const sectorPaths: [string, string, string] = [
    buildPathSlice(uniformPoints, 0, s1End),
    buildPathSlice(uniformPoints, s1End, s2End),
    buildPathSlice(uniformPoints, s2End, 0.999),
  ];

  const drsPaths = circuit.drsZones.map(([a, b]) => buildPathSlice(uniformPoints, a, b));

  // Start/finish normal
  const sf0 = uniformPoints[0];
  const sf1 = uniformPoints[2];
  const dx = sf1[0] - sf0[0];
  const dy = sf1[1] - sf0[1];
  const len = Math.hypot(dx, dy) || 1;
  const startFinish = { x: sf0[0], y: sf0[1], nx: -dy / len, ny: dx / len };

  const sampled: SampledTrack = {
    points: uniformPoints,
    cumLengths,
    totalLength,
    fullPathD,
    sectorPaths,
    drsPaths,
    startFinish,
  };
  trackCache.set(circuit.id, sampled);
  return sampled;
}

export function getPointOnTrack(circuit: Circuit, progress: number): [number, number] {
  const track = getSampledTrack(circuit);
  const n = track.points.length;
  const frac = ((progress % 1) + 1) % 1;
  const exact = frac * n;
  const i0 = Math.floor(exact) % n;
  const i1 = (i0 + 1) % n;
  const alpha = exact - Math.floor(exact);
  const p0 = track.points[i0];
  const p1 = track.points[i1];
  return [p0[0] + (p1[0] - p0[0]) * alpha, p0[1] + (p1[1] - p0[1]) * alpha];
}

export function isProgressInDrsZone(circuit: Circuit, progress: number): boolean {
  const p = ((progress % 1) + 1) % 1;
  return circuit.drsZones.some(([start, end]) => {
    if (start <= end) return p >= start && p <= end;
    return p >= start || p <= end;
  });
}

export interface SplineTelemetrySample {
  signedCurvature: number;   // negative = left turn, positive = right turn
  absCurvature: number;      // 0 (straight) .. ~1 (tight hairpin)
  upcomingCurvature: number; // look-ahead curvature for braking zones
  steeringDeg: number;       // realistic F1 steering wheel rotation (-125..+125 deg)
}

export function getTrackTelemetryAtProgress(
  circuit: Circuit,
  progress: number
): SplineTelemetrySample {
  const track = getSampledTrack(circuit);
  const pts = track.points;
  const n = pts.length;
  const idx = Math.floor((((progress % 1) + 1) % 1) * n) % n;

  const sampleTurnAt = (centerIdx: number) => {
    const pPrev = pts[(centerIdx - 4 + n) % n];
    const pCurr = pts[centerIdx % n];
    const pNext = pts[(centerIdx + 4) % n];
    const v1x = pCurr[0] - pPrev[0];
    const v1y = pCurr[1] - pPrev[1];
    const v2x = pNext[0] - pCurr[0];
    const v2y = pNext[1] - pCurr[1];
    const m1 = Math.hypot(v1x, v1y) || 1;
    const m2 = Math.hypot(v2x, v2y) || 1;
    const cross = (v1x * v2y - v1y * v2x) / (m1 * m2);
    const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (m1 * m2)));
    const angle = Math.acos(dot);
    return { signed: Math.sign(cross) * angle, abs: angle };
  };

  const cur = sampleTurnAt(idx);
  const ahead1 = sampleTurnAt(idx + 5);
  const ahead2 = sampleTurnAt(idx + 9);

  const absCurvature = Math.min(1, cur.abs / 0.85);
  const upcomingCurvature = Math.min(1, Math.max(ahead1.abs, ahead2.abs) / 0.85);
  const signedCurvature = Math.max(-1, Math.min(1, cur.signed / 0.85));
  const steeringDeg = Math.round(signedCurvature * 115);

  return { signedCurvature, absCurvature, upcomingCurvature, steeringDeg };
}
