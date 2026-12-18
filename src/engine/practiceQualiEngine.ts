import { TIRE_SPECS } from '../data/constants';
import { SPRINT_POINTS } from '../data/feederSeries';
import {
  AiDifficulty,
  CarPerformance,
  CarSetup,
  Circuit,
  Driver,
  PracticeFeedback,
  QualifyingResult,
  SprintResultEntry,
  Team,
  TireCompound,
  WeatherForecastPoint,
} from '../types/f1';

export function computeWeightedCarRating(car: CarPerformance, circuit: Circuit): number {
  const w = circuit.weights;
  return (
    car.aeroLow * w.aeroLow +
    car.aeroHigh * w.aeroHigh +
    car.dragEfficiency * w.dragEfficiency +
    car.chassis * w.chassis +
    car.powerUnit * w.powerUnit
  );
}

export function evaluateSetup(
  setup: CarSetup,
  circuit: Circuit,
  team: Team,
  driver: Driver,
  sessionsCompleted: number
): PracticeFeedback {
  const ideal = circuit.idealSetup;

  const diffFW = setup.frontWing - ideal.frontWing;
  const diffRW = setup.rearWing - ideal.rearWing;
  const diffSusp = setup.suspension - ideal.suspension;
  const diffRH = setup.rideHeight - ideal.rideHeight;
  const diffBB = (setup.brakeBias - ideal.brakeBias) * 5;

  const avgErr =
    (Math.abs(diffFW) + Math.abs(diffRW) + Math.abs(diffSusp) + Math.abs(diffRH) + Math.abs(diffBB)) / 5;

  const simBonus = team.facilities.simulator * 1.4 + (driver.stats.experience - 70) * 0.12;
  const rawConfidence = Math.max(48, Math.min(100, Math.round(100 - avgErr * 1.45 + simBonus * 0.25)));

  const hint = (diff: number, tol: number): 'LOW' | 'OPTIMAL' | 'HIGH' => {
    if (Math.abs(diff) <= tol) return 'OPTIMAL';
    return diff < 0 ? 'LOW' : 'HIGH';
  };

  const stressFactor = 0.6 + circuit.tireStress * 0.22;
  const chassisProtect = 1 - (team.car.chassis - 75) * 0.006;
  const driverProtect = 1 - (driver.stats.tireManagement - 75) * 0.007;
  const mult = stressFactor * chassisProtect * driverProtect;

  const softDegPerLap = +(TIRE_SPECS.SOFT.degPerLapBase * mult).toFixed(2);
  const mediumDegPerLap = +(TIRE_SPECS.MEDIUM.degPerLapBase * mult).toFixed(2);
  const hardDegPerLap = +(TIRE_SPECS.HARD.degPerLapBase * mult).toFixed(2);

  const carScore = computeWeightedCarRating(team.car, circuit);
  const carDelta = (86 - carScore) * 0.072;
  const driverDelta = (86 - driver.stats.pace) * 0.042;
  const setupDelta = ((100 - rawConfidence) / 50) * 0.55;
  const estimatedRacePace = +(circuit.baseLapSec + carDelta + driverDelta + setupDelta + 1.6).toFixed(3);

  return {
    setupConfidence: rawConfidence,
    frontWingHint: hint(diffFW, 6),
    rearWingHint: hint(diffRW, 6),
    suspensionHint: hint(diffSusp, 7),
    rideHeightHint: hint(diffRH, 7),
    brakeBiasHint: hint(setup.brakeBias - ideal.brakeBias, 1.5),
    softDegPerLap,
    mediumDegPerLap,
    hardDegPerLap,
    estimatedRacePace,
    sessionsCompleted,
  };
}

function randNorm(): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function simulateSingleQualiLap(
  circuit: Circuit,
  team: Team,
  driver: Driver,
  sessionBonus: number,
  setupConfidence: number,
  isWet: boolean
): { total: number; s1: number; s2: number; s3: number; compound: TireCompound } {
  const carScore = computeWeightedCarRating(team.car, circuit);
  const carDelta = (88 - carScore) * 0.088;
  const effSkill = isWet
    ? driver.stats.qualiPace * 0.45 + driver.stats.wetSkill * 0.55
    : driver.stats.qualiPace * 0.8 + driver.stats.pace * 0.2;
  const driverDelta = (88 - effSkill) * 0.048;

  // PU wear penalty on qualifying pace
  const puWear = driver.puPool?.iceWear ?? 0;
  const puWearPenalty = puWear > 60 ? ((puWear - 60) / 40) * 0.45 : 0;

  const setupDelta = ((85 - setupConfidence) / 50) * 0.48;
  const sigma = Math.max(0.05, (100 - driver.stats.consistency) * 0.0085);
  const noise = randNorm() * sigma;

  const wetPenalty = isWet ? 5.6 + Math.random() * 0.8 : 0;
  const qualiSpeedup = -2.25;

  const total = Math.max(
    55,
    circuit.baseLapSec + qualiSpeedup + carDelta + driverDelta + puWearPenalty + setupDelta + sessionBonus + wetPenalty + noise
  );

  const [sp1, sp2] = circuit.sectorSplits;
  const r1 = sp1 + (Math.random() - 0.5) * 0.008;
  const r2 = sp2 - sp1 + (Math.random() - 0.5) * 0.008;
  const s1 = +(total * r1).toFixed(3);
  const s2 = +(total * r2).toFixed(3);
  const s3 = +(total - s1 - s2).toFixed(3);

  return {
    total: +total.toFixed(3),
    s1,
    s2,
    s3,
    compound: isWet ? 'INTER' : 'SOFT',
  };
}

export function simulateQualifyingSession(
  circuit: Circuit,
  teams: Team[],
  drivers: Driver[],
  playerTeamId: string,
  playerSetupConfidence: number,
  isWetQuali: boolean,
  brokeParcFerme = false,
  playerDriverId: string | null = null,
  playerTimingBonusSec = 0,
  aiDifficulty: AiDifficulty = 'PRO'
): QualifyingResult[] {
  const activeDrivers = drivers.filter((d) => d.teamId !== null);
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const totalCars = activeDrivers.length;

  // Cutoffs scale cleanly for 16 (F2/F3), 22 (Official 2026 F1), or 24 (My Team 12 teams!)
  const q2Cutoff = totalCars >= 22 ? 16 : totalCars >= 20 ? 15 : Math.min(12, totalCars - 4);
  const q3Cutoff = totalCars >= 20 ? 10 : Math.min(8, q2Cutoff - 4);

  const aiSetupBase = aiDifficulty === 'LEGEND' ? 88 : aiDifficulty === 'PRO' ? 82 : 74;
  const aiSetupSpan = aiDifficulty === 'LEGEND' ? 9 : aiDifficulty === 'PRO' ? 12 : 16;
  const aiPaceShift = aiDifficulty === 'LEGEND' ? -0.28 : aiDifficulty === 'PRO' ? -0.06 : 0.22;

  const getSetup = (teamId: string) =>
    teamId === playerTeamId ? playerSetupConfidence : aiSetupBase + Math.random() * aiSetupSpan;
  const getTimingBonus = (d: Driver) => {
    const isMine = playerDriverId !== null ? d.id === playerDriverId : d.teamId === playerTeamId;
    return isMine ? playerTimingBonusSec : aiPaceShift;
  };

  const q1Entries = activeDrivers.map((d) => {
    const team = teamMap.get(d.teamId!)!;
    const conf = getSetup(team.id);
    const tb = getTimingBonus(d);
    const lapA = simulateSingleQualiLap(circuit, team, d, 0.35 + tb, conf, isWetQuali);
    const lapB = simulateSingleQualiLap(circuit, team, d, 0.05 + tb, conf, isWetQuali);
    const best = lapA.total <= lapB.total ? lapA : lapB;
    return {
      driver: d,
      team,
      conf,
      tb,
      q1: best,
      q2: null as typeof best | null,
      q3: null as typeof best | null,
    };
  });

  q1Entries.sort((a, b) => a.q1.total - b.q1.total);
  const q1Eliminated = q1Entries.slice(q2Cutoff);
  const q2Contenders = q1Entries.slice(0, q2Cutoff);

  for (const entry of q2Contenders) {
    const lapA = simulateSingleQualiLap(circuit, entry.team, entry.driver, -0.18 + entry.tb, entry.conf, isWetQuali);
    const lapB = simulateSingleQualiLap(circuit, entry.team, entry.driver, -0.32 + entry.tb, entry.conf, isWetQuali);
    entry.q2 = lapA.total <= lapB.total ? lapA : lapB;
  }
  q2Contenders.sort((a, b) => a.q2!.total - b.q2!.total);
  const q2Eliminated = q2Contenders.slice(q3Cutoff);
  const q3Contenders = q2Contenders.slice(0, q3Cutoff);

  for (const entry of q3Contenders) {
    const lapA = simulateSingleQualiLap(circuit, entry.team, entry.driver, -0.38 + entry.tb, entry.conf, isWetQuali);
    const lapB = simulateSingleQualiLap(circuit, entry.team, entry.driver, -0.52 + entry.tb, entry.conf, isWetQuali);
    entry.q3 = lapA.total <= lapB.total ? lapA : lapB;
  }
  q3Contenders.sort((a, b) => a.q3!.total - b.q3!.total);

  const ordered = [...q3Contenders, ...q2Eliminated, ...q1Eliminated];

  // Build raw results + FIA grid penalties (PU over-quota / Parc Fermé breach)
  const withRaw = ordered.map((entry, idx) => {
    const bestLap = entry.q3 ?? entry.q2 ?? entry.q1;
    const eliminatedIn: 'Q1' | 'Q2' | undefined =
      idx >= q2Cutoff ? 'Q1' : idx >= q3Cutoff ? 'Q2' : undefined;

    const isPlayerCar =
      playerDriverId !== null ? entry.driver.id === playerDriverId : entry.team.id === playerTeamId;
    const parcPenalty = brokeParcFerme && isPlayerCar ? 25 : 0;
    const puPenalty = entry.driver.puPool?.pendingGridPenalty ?? 0;
    const totalPenalty = parcPenalty + puPenalty;

    return {
      driverId: entry.driver.id,
      teamId: entry.team.id,
      q1Time: entry.q1.total,
      q2Time: entry.q2 ? entry.q2.total : null,
      q3Time: entry.q3 ? entry.q3.total : null,
      bestTime: bestLap.total,
      rawPosition: idx + 1,
      gridPenalty: totalPenalty,
      targetSlot: idx + 1 + totalPenalty + idx * 0.001, // stable tie-break
      eliminatedIn,
      sector1: bestLap.s1,
      sector2: bestLap.s2,
      sector3: bestLap.s3,
      compound: bestLap.compound,
    };
  });

  // Sort by penalized grid slot
  withRaw.sort((a, b) => a.targetSlot - b.targetSlot);

  return withRaw.map((item, finalIdx) => ({
    driverId: item.driverId,
    teamId: item.teamId,
    q1Time: item.q1Time,
    q2Time: item.q2Time,
    q3Time: item.q3Time,
    bestTime: item.bestTime,
    rawPosition: item.rawPosition,
    gridPenalty: item.gridPenalty,
    gridPosition: finalIdx + 1,
    eliminatedIn: item.eliminatedIn,
    sector1: item.sector1,
    sector2: item.sector2,
    sector3: item.sector3,
    compound: item.compound,
  }));
}

export function simulateSprintSession(
  circuit: Circuit,
  teams: Team[],
  drivers: Driver[],
  playerTeamId: string,
  playerSetupConfidence: number,
  isWet: boolean
): SprintResultEntry[] {
  // Sprint shootout grid + ~100km Sprint race (1/3 laps, no mandatory pit stop)
  const shootout = simulateQualifyingSession(circuit, teams, drivers, playerTeamId, playerSetupConfidence, isWet);
  const sprintLaps = Math.max(14, Math.round(circuit.laps / 3));
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const driverMap = new Map(drivers.map((d) => [d.id, d]));

  const entries = shootout.map((q) => {
    const team = teamMap.get(q.teamId)!;
    const drv = driverMap.get(q.driverId)!;
    const carScore = computeWeightedCarRating(team.car, circuit);
    const carDelta = (88 - carScore) * 0.068;
    const skill = isWet ? drv.stats.wetSkill * 0.55 + drv.stats.pace * 0.45 : drv.stats.pace * 0.7 + drv.stats.racecraft * 0.3;
    const drvDelta = (88 - skill) * 0.044;
    const gridCost = (q.gridPosition - 1) * (0.18 + circuit.overtakingDifficulty * 0.08);
    const sigma = Math.max(0.8, (100 - drv.stats.consistency) * 0.08);
    const totalSec = sprintLaps * (circuit.baseLapSec + carDelta + drvDelta + (isWet ? 4.8 : 0)) + gridCost + randNorm() * sigma;

    const dnfChance = Math.max(0.008, (96 - team.car.reliability) * 0.0018);
    const dnf = Math.random() < dnfChance;

    return {
      driverId: q.driverId,
      teamId: q.teamId,
      gridPosition: q.gridPosition,
      totalSec: dnf ? 999999 : totalSec,
      compound: (isWet ? 'INTER' : 'MEDIUM') as TireCompound,
      dnf,
    };
  });

  entries.sort((a, b) => a.totalSec - b.totalSec);
  const winnerSec = entries[0]?.totalSec ?? 0;

  return entries.map((e, idx) => ({
    driverId: e.driverId,
    teamId: e.teamId,
    position: idx + 1,
    gridPosition: e.gridPosition,
    gapToLeader: e.dnf ? 9999 : +(e.totalSec - winnerSec).toFixed(3),
    points: !e.dnf && idx < SPRINT_POINTS.length ? SPRINT_POINTS[idx] : 0,
    compound: e.compound,
    dnf: e.dnf,
  }));
}

export interface StrategyProjection {
  id: string;
  name: string;
  tag: string;
  stops: { lap: number; compound: TireCompound }[];
  startCompound: TireCompound;
  estimatedTotalSec: number;
  riskLabel: 'Faible' | 'Moyen' | 'Élevé';
  description: string;
}

export function buildStrategyProjections(
  circuit: Circuit,
  team: Team,
  driver: Driver,
  forecast: WeatherForecastPoint[]
): StrategyProjection[] {
  const laps = circuit.laps;
  const startsWet = (forecast[0]?.waterLevel ?? 0) >= 20;
  const heavyStart = (forecast[0]?.waterLevel ?? 0) >= 60;

  if (startsWet) {
    const dryLap = forecast.find((f) => f.lap > 5 && f.waterLevel < 15)?.lap ?? Math.round(laps * 0.55);
    const startComp: TireCompound = heavyStart ? 'WET' : 'INTER';
    return [
      {
        id: 'wet-reactive',
        name: `Pluie → Slick (${startComp === 'WET' ? 'W' : 'I'} → M)`,
        tag: 'Recommandé Météo',
        startCompound: startComp,
        stops: [{ lap: dryLap, compound: 'MEDIUM' }],
        estimatedTotalSec: laps * (circuit.baseLapSec + 3.2) + circuit.pitLossSec,
        riskLabel: 'Moyen',
        description: `Départ sécurisé en ${startComp === 'WET' ? 'Full Wet' : 'Intermédiaires'}, bascule slicks autour du tour ${dryLap}.`,
      },
      {
        id: 'wet-inter-agg',
        name: 'Pari Intermédiaire (I → S → M)',
        tag: 'Agressif',
        startCompound: 'INTER',
        stops: [
          { lap: Math.max(8, dryLap - 3), compound: 'SOFT' },
          { lap: Math.round((dryLap + laps) / 2), compound: 'MEDIUM' },
        ],
        estimatedTotalSec: laps * (circuit.baseLapSec + 2.9) + circuit.pitLossSec * 2,
        riskLabel: 'Élevé',
        description: 'Vise l’undercut au séchage de la piste pour gagner des places.',
      },
      {
        id: 'wet-safe',
        name: 'Sécurité Max (W → I → H)',
        tag: 'Prudent',
        startCompound: 'WET',
        stops: [
          { lap: Math.round(laps * 0.3), compound: 'INTER' },
          { lap: Math.min(laps - 10, dryLap + 2), compound: 'HARD' },
        ],
        estimatedTotalSec: laps * (circuit.baseLapSec + 3.8) + circuit.pitLossSec * 2,
        riskLabel: 'Faible',
        description: 'Évite tout risque d’aquaplaning sur piste détrempée.',
      },
    ];
  }

  const degFactor =
    (0.6 + circuit.tireStress * 0.22) *
    (1 - (team.car.chassis - 75) * 0.006) *
    (1 - (driver.stats.tireManagement - 75) * 0.007);

  const estStintTime = (comp: TireCompound, nLaps: number) => {
    const spec = TIRE_SPECS[comp];
    let t = 0;
    let life = 100;
    for (let i = 0; i < nLaps; i++) {
      const wearLoss = (100 - life) * 0.017;
      const cliffLoss = life < spec.cliffThreshold ? (spec.cliffThreshold - life) * 0.095 : 0;
      t += circuit.baseLapSec + spec.baseDeltaSec + wearLoss + cliffLoss;
      life = Math.max(0, life - spec.degPerLapBase * degFactor);
    }
    return t;
  };

  const s1Stop = Math.round(laps * 0.42);
  const t1Stop =
    estStintTime('MEDIUM', s1Stop) + estStintTime('HARD', laps - s1Stop) + circuit.pitLossSec;

  const s2a = Math.round(laps * 0.28);
  const s2b = Math.round(laps * 0.64);
  const t2StopMed =
    estStintTime('SOFT', s2a) +
    estStintTime('MEDIUM', s2b - s2a) +
    estStintTime('MEDIUM', laps - s2b) +
    circuit.pitLossSec * 2;

  const s3a = Math.round(laps * 0.34);
  const s3b = Math.round(laps * 0.72);
  const t2StopHard =
    estStintTime('MEDIUM', s3a) +
    estStintTime('HARD', s3b - s3a) +
    estStintTime('SOFT', laps - s3b) +
    circuit.pitLossSec * 2;

  const options: StrategyProjection[] = [
    {
      id: 'one-stop-mh',
      name: '1 Arrêt — Medium → Hard',
      tag: circuit.tireStress <= 3 ? 'Optimal Data' : 'Gestion Pneus',
      startCompound: 'MEDIUM',
      stops: [{ lap: s1Stop, compound: 'HARD' }],
      estimatedTotalSec: +t1Stop.toFixed(1),
      riskLabel: circuit.tireStress >= 4 ? 'Élevé' : 'Faible',
      description: `Économise ${circuit.pitLossSec.toFixed(1)}s de passage aux stands. Demande de la discipline en fin de relais.`,
    },
    {
      id: 'two-stop-smm',
      name: '2 Arrêts — Soft → Medium → Medium',
      tag: circuit.tireStress >= 4 ? 'Optimal Data' : 'Attaque',
      startCompound: 'SOFT',
      stops: [
        { lap: s2a, compound: 'MEDIUM' },
        { lap: s2b, compound: 'MEDIUM' },
      ],
      estimatedTotalSec: +t2StopMed.toFixed(1),
      riskLabel: 'Moyen',
      description: 'Départ canon en tendres + forte fenêtre d’undercut sur le peloton.',
    },
    {
      id: 'two-stop-mhs',
      name: '2 Arrêts — Medium → Hard → Soft',
      tag: 'Sprint Final',
      startCompound: 'MEDIUM',
      stops: [
        { lap: s3a, compound: 'HARD' },
        { lap: s3b, compound: 'SOFT' },
      ],
      estimatedTotalSec: +t2StopHard.toFixed(1),
      riskLabel: 'Faible',
      description: 'Flexibilité maximale face à une Safety Car tardive et attaque finale en Soft neufs.',
    },
  ];

  return options.sort((a, b) => a.estimatedTotalSec - b.estimatedTotalSec);
}
