import { F1_POINTS, FASTEST_LAP_BONUS, TIRE_SPECS } from '../data/constants';
import {
  AiDifficulty,
  Circuit,
  CircuitRecord,
  CompletedRaceSummary,
  Driver,
  DriverTraitId,
  LapTelemetry,
  QualifyingResult,
  RaceCarState,
  RaceChaosMode,
  RaceFlag,
  RaceResultEntry,
  RadioMessage,
  SeriesCategory,
  SprintResultEntry,
  Team,
  TireAllocation,
  TireCompound,
  WeatherCondition,
  WeatherForecastPoint,
} from '../types/f1';
import { computeWeightedCarRating } from './practiceQualiEngine';
import { isProgressInDrsZone } from './trackGeometry';

export interface TrackIncidentMarker {
  id: string;
  progress: number;
  sector: 1 | 2 | 3;
  code: string;
  type: 'YELLOW' | 'CRASH';
  expiresAtLap: number;
}

export interface RaceAlertBanner {
  id: string;
  flag: RaceFlag;
  title: string;
  subtitle: string;
  sector?: 1 | 2 | 3;
  lap: number;
}

export interface LiveFlashDuel {
  id: string;
  lap: number;
  targetDriverId: string;
  targetCode: string;
  targetName: string;
  targetPos: number;
  contextText: string;
}

export interface LiveTeamOrderPrompt {
  id: string;
  lap: number;
  teammateId: string;
  teammateCode: string;
  teammateName: string;
  engineerName: string;
  message: string;
}

export interface LiveRaceState {
  circuit: Circuit;
  season: number;
  category: SeriesCategory;
  elapsedSimSec: number;
  leaderLap: number;
  flag: RaceFlag;
  flagLapsRemaining: number;
  yellowSector: 1 | 2 | 3 | null;
  safetyCarCount: number;
  redFlagCount: number;
  incidentMarkers: TrackIncidentMarker[];
  activeBanner: RaceAlertBanner | null;
  weatherForecast: WeatherForecastPoint[];
  currentWeather: WeatherForecastPoint;
  cars: RaceCarState[];
  lapHistory: LapTelemetry[];
  radioLog: RadioMessage[];
  fastestLapDriverId: string | null;
  fastestLapTime: number | null;
  bestS1: number;
  bestS2: number;
  bestS3: number;
  finished: boolean;
  qualifying: QualifyingResult[];
  sprintResults?: SprintResultEntry[];
  playerTeamId: string;
  playerDriverId: string | null;
  playerPaceModifierSec: number; // Combined Energy fatigue + Weekend Form Buff
  trackGripPct: number;          // Dynamic Track Evolution 75% -> 100%
  playerTraits: DriverTraitId[];
  activeFlashDuel: LiveFlashDuel | null;
  flashDuelsTriggered: number;
  activeTeamOrderPrompt: LiveTeamOrderPrompt | null;
  teamOrderTriggered: boolean;
  lastDriverRadioLap: number;
  aiDifficulty: AiDifficulty;
  chaosMode: RaceChaosMode;
}

export function generateWeatherForecast(circuit: Circuit): WeatherForecastPoint[] {
  const laps = circuit.laps;
  const willRain = Math.random() < circuit.rainChance;
  const points: WeatherForecastPoint[] = [];

  if (!willRain) {
    const baseTemp = 27 + Math.round(Math.random() * 14);
    for (let lap = 1; lap <= laps; lap++) {
      points.push({
        lap,
        condition: Math.random() < 0.18 ? 'CLOUDY' : 'DRY',
        waterLevel: 0,
        trackTemp: baseTemp + Math.round(Math.sin(lap / 10) * 2),
        rainIntensity: 0,
      });
    }
    return points;
  }

  // Dynamic rain scenario: early rain, mid-race shower, or late storm
  const scenario = Math.random();
  const rainStart =
    scenario < 0.3 ? 1 : scenario < 0.7 ? Math.round(laps * (0.28 + Math.random() * 0.22)) : Math.round(laps * 0.62);
  const rainDuration = Math.round(laps * (0.24 + Math.random() * 0.35));
  const rainEnd = Math.min(laps + 2, rainStart + rainDuration);
  const peakIntensity = 42 + Math.random() * 48; // 42..90

  let water = rainStart === 1 ? 35 + Math.random() * 25 : 0;

  for (let lap = 1; lap <= laps; lap++) {
    let rainIntensity = 0;
    if (lap >= rainStart && lap <= rainEnd) {
      const mid = (rainStart + rainEnd) / 2;
      const half = Math.max(2, (rainEnd - rainStart) / 2);
      const bell = Math.max(0.2, 1 - Math.abs(lap - mid) / (half * 1.15));
      rainIntensity = Math.round(peakIntensity * bell);
      water = Math.min(95, water + rainIntensity * 0.18);
    } else {
      water = Math.max(0, water - 4.8);
    }

    let condition: WeatherCondition = 'DRY';
    if (rainIntensity >= 55) condition = 'HEAVY_RAIN';
    else if (rainIntensity >= 15) condition = 'LIGHT_RAIN';
    else if (Math.abs(lap - rainStart) <= 6 || water > 10) condition = 'CLOUDY';

    const trackTemp = Math.round(24 - water * 0.08 + (condition === 'DRY' ? 7 : 0));
    points.push({
      lap,
      condition,
      waterLevel: Math.round(water),
      trackTemp,
      rainIntensity,
    });
  }

  return points;
}

function buildAiPlan(circuit: Circuit, gridPos: number, startsWet: boolean): { start: TireCompound; stops: { lap: number; compound: TireCompound }[] } {
  const laps = circuit.laps;
  if (startsWet) {
    return {
      start: 'INTER',
      stops: [{ lap: Math.round(laps * 0.5), compound: 'MEDIUM' }],
    };
  }
  const twoStop = circuit.tireStress >= 4 || (circuit.tireStress === 3 && Math.random() < 0.45);
  if (!twoStop) {
    const start: TireCompound = gridPos <= 12 ? 'MEDIUM' : Math.random() < 0.4 ? 'HARD' : 'MEDIUM';
    const next: TireCompound = start === 'HARD' ? 'MEDIUM' : 'HARD';
    const stopLap = Math.round(laps * (start === 'HARD' ? 0.56 : 0.41) + (Math.random() * 5 - 2.5));
    return { start, stops: [{ lap: Math.max(8, Math.min(laps - 8, stopLap)), compound: next }] };
  }
  const s1 = Math.round(laps * (0.26 + Math.random() * 0.07));
  const s2 = Math.round(laps * (0.60 + Math.random() * 0.08));
  const start: TireCompound = Math.random() < 0.55 ? 'SOFT' : 'MEDIUM';
  return {
    start,
    stops: [
      { lap: s1, compound: start === 'SOFT' ? 'MEDIUM' : 'HARD' },
      { lap: s2, compound: 'MEDIUM' },
    ],
  };
}

export function initLiveRaceState(params: {
  circuit: Circuit;
  season: number;
  category: SeriesCategory;
  teams: Team[];
  drivers: Driver[];
  qualifying: QualifyingResult[];
  sprintResults?: SprintResultEntry[];
  weatherForecast: WeatherForecastPoint[];
  playerTeamId: string;
  playerDriverId: string | null;
  playerSetupConfidence: number;
  playerStartCompounds: Record<string, TireCompound>;
  weekendTireAllocation?: Record<string, TireAllocation>;
  playerEnergy?: number;
  playerFormPaceDeltaSec?: number;
  playerTraits?: DriverTraitId[];
  aiDifficulty?: AiDifficulty;
  chaosMode?: RaceChaosMode;
}): LiveRaceState {
  const {
    circuit,
    season,
    category,
    qualifying,
    sprintResults,
    weatherForecast,
    playerTeamId,
    playerDriverId,
    playerSetupConfidence,
    playerStartCompounds,
    weekendTireAllocation,
    playerEnergy = 85,
    playerFormPaceDeltaSec = 0,
    playerTraits = [],
    aiDifficulty = 'PRO',
    chaosMode = 'REALISTIC',
  } = params;

  const fatiguePenaltySec = playerEnergy < 45 ? +(((45 - playerEnergy) / 45) * 0.42).toFixed(3) : 0;
  const playerPaceModifierSec = +(fatiguePenaltySec + playerFormPaceDeltaSec).toFixed(3);

  const startWeather = weatherForecast[0];
  const startsWet = startWeather.waterLevel >= 20;
  const heavyWet = startWeather.waterLevel >= 60;

  const totalFuel = +(circuit.laps * circuit.fuelConsumptionPerLap * 1.015).toFixed(1);

  const cars: RaceCarState[] = qualifying.map((q) => {
    const aiPlan = buildAiPlan(circuit, q.gridPosition, startsWet);
    const isControlled =
      playerDriverId !== null ? q.driverId === playerDriverId : q.teamId === playerTeamId;

    const chosenStart: TireCompound =
      isControlled && playerStartCompounds[q.driverId]
        ? playerStartCompounds[q.driverId]
        : heavyWet
        ? 'WET'
        : aiPlan.start;

    // Stagger grid slots slightly behind start line (0.0045 track fraction ≈ 24m/slot)
    const startOffset = (q.gridPosition - 1) * 0.0038;

    // Deduct starting tire set from car's weekend allocation if tracked
    const alloc = weekendTireAllocation?.[q.driverId]
      ? { ...weekendTireAllocation[q.driverId] }
      : undefined;
    let startLife = 100;
    if (alloc) {
      if (alloc[chosenStart] > 0) {
        alloc[chosenStart] -= 1;
      } else {
        startLife = 88; // Scrubbed set
      }
    }

    return {
      driverId: q.driverId,
      teamId: q.teamId,
      position: q.gridPosition,
      gridPosition: q.gridPosition,
      lap: 1,
      trackProgress: ((1 - startOffset) % 1 + 1) % 1,
      totalDistance: -startOffset,
      totalTimeSec: 0,
      lastLapTime: 0,
      bestLapTime: null,
      lastS1: 0,
      lastS2: 0,
      lastS3: 0,
      gapToLeader: (q.gridPosition - 1) * 0.28,
      gapToAhead: q.gridPosition === 1 ? 0 : 0.28,
      compound: chosenStart,
      tireLife: startLife,
      tireTemp: TIRE_SPECS[chosenStart].optimalTempMin,
      tireAge: 0,
      fuelKg: totalFuel,
      ersPct: 85,
      pushMode: 'BALANCED',
      ersMode: 'BALANCED',
      fuelMode: 'STANDARD',
      teamOrder: 'FREE',
      pitPending: false,
      nextCompound: chosenStart === 'MEDIUM' ? 'HARD' : 'MEDIUM',
      inPit: false,
      pitTimerSec: 0,
      pitStops: 0,
      stints: [{ compound: chosenStart, startLap: 1, endLap: 1, lapsCount: 0 }],
      drsActive: false,
      dnf: false,
      finished: false,
      setupConfidence: q.teamId === playerTeamId ? playerSetupConfidence : 78 + Math.random() * 15,
      aiPlannedStops: aiPlan.stops,
      overtakesMade: 0,
      usedDryCompounds: TIRE_SPECS[chosenStart].isWet ? [] : [chosenStart],
      tireSetsRemaining: alloc,
      timePenaltySec: 0,
      underInvestigation: false,
      trackLimitsWarnings: 0,
      frontWingDamage: 0,
      grainingPct: 0,
      brakeTemp: 540,
    };
  });

  const rainStartPoint = weatherForecast.find((w) => w.rainIntensity >= 15);
  const initialMessages: RadioMessage[] = [
    {
      id: 'init-1',
      lap: 1,
      sender: 'DIRECTION DE COURSE',
      text: `Feux éteints à ${circuit.city} ! ${circuit.laps} tours — Piste ${startWeather.trackTemp}°C.`,
      type: 'INFO',
    },
  ];
  if (rainStartPoint) {
    initialMessages.push({
      id: 'init-weather',
      lap: 1,
      sender: 'RADAR MÉTÉO',
      text:
        rainStartPoint.lap === 1
          ? `Piste humide au départ (${startWeather.waterLevel}% eau). Prudence au virage 1 !`
          : `Cellule pluvieuse détectée sur le radar — précipitations probables vers le tour ${rainStartPoint.lap}.`,
      type: 'WEATHER',
    });
  }

  return {
    circuit,
    season,
    category,
    elapsedSimSec: 0,
    leaderLap: 1,
    flag: 'GREEN',
    flagLapsRemaining: 0,
    yellowSector: null,
    safetyCarCount: 0,
    redFlagCount: 0,
    incidentMarkers: [],
    activeBanner: null,
    weatherForecast,
    currentWeather: startWeather,
    cars,
    lapHistory: [],
    radioLog: initialMessages,
    fastestLapDriverId: null,
    fastestLapTime: null,
    bestS1: Infinity,
    bestS2: Infinity,
    bestS3: Infinity,
    finished: false,
    qualifying,
    sprintResults,
    playerTeamId,
    playerDriverId,
    playerPaceModifierSec,
    trackGripPct: startsWet ? 62 : 78,
    playerTraits,
    activeFlashDuel: null,
    flashDuelsTriggered: 0,
    activeTeamOrderPrompt: null,
    teamOrderTriggered: false,
    lastDriverRadioLap: 0,
    aiDifficulty,
    chaosMode,
  };
}

function getEffectiveLapTimeSec(
  car: RaceCarState,
  circuit: Circuit,
  team: Team,
  driver: Driver,
  weather: WeatherForecastPoint,
  flag: RaceFlag
): number {
  const spec = TIRE_SPECS[car.compound];
  const carScore = computeWeightedCarRating(team.car, circuit);
  const carDelta = (88 - carScore) * 0.068;

  const isWetTrack = weather.waterLevel >= 18;
  const driverSkill = isWetTrack
    ? driver.stats.pace * 0.48 + driver.stats.wetSkill * 0.52
    : driver.stats.pace * 0.85 + driver.stats.consistency * 0.15;
  const driverDelta = (88 - driverSkill) * 0.044;

  const setupDelta = ((88 - car.setupConfidence) / 50) * 0.45;
  const fuelDelta = car.fuelKg * 0.031;
  const iceWear = driver.puPool?.iceWear ?? 0;
  const puWearDelta = iceWear > 60 ? ((iceWear - 60) / 40) * 0.48 : 0;

  // Tire wear & cliff
  const wearDelta = (100 - car.tireLife) * 0.017;
  const cliffDelta =
    car.tireLife < spec.cliffThreshold ? Math.pow(spec.cliffThreshold - car.tireLife, 1.28) * 0.095 : 0;

  // Thermal mismatch
  let tempDelta = 0;
  if (car.tireTemp > spec.optimalTempMax) {
    tempDelta = (car.tireTemp - spec.optimalTempMax) * 0.045;
  } else if (car.tireTemp < spec.optimalTempMin) {
    tempDelta = (spec.optimalTempMin - car.tireTemp) * 0.03;
  }

  // Water vs compound compatibility
  let weatherMismatch = 0;
  const water = weather.waterLevel;
  if (!spec.isWet) {
    if (water > 14) {
      weatherMismatch = Math.pow(water - 12, 1.32) * 0.19;
    }
  } else if (car.compound === 'INTER') {
    if (water < 12) weatherMismatch = (12 - water) * 0.25;
    else if (water > 68) weatherMismatch = (water - 68) * 0.18;
  } else if (car.compound === 'WET') {
    if (water < 45) weatherMismatch = (45 - water) * 0.14;
  }

  // Push / ERS / Fuel modes
  const pushDelta =
    car.pushMode === 'CONSERVE'
      ? 0.48
      : car.pushMode === 'PUSH'
      ? -0.32
      : car.pushMode === 'ATTACK'
      ? -0.62
      : 0;

  let ersDelta = 0;
  if (car.ersMode === 'HARVEST') ersDelta = 0.36;
  else if (car.ersMode === 'OVERTAKE' && car.ersPct > 4) ersDelta = -0.44;
  else if (car.ersMode === 'HOTLAP' && car.ersPct > 4) ersDelta = -0.68;

  let fuelModeDelta = 0;
  if (car.fuelMode === 'LEAN') fuelModeDelta = 0.34;
  else if (car.fuelMode === 'RICH' && car.fuelKg > 1.2) fuelModeDelta = -0.28;
  else if (car.fuelKg <= 0.3) fuelModeDelta = 4.2; // Lift & coast emergency

  // Dirty air & DRS
  let aeroInteraction = 0;
  if (car.drsActive) {
    aeroInteraction = -0.42;
  } else if (car.position > 1 && car.gapToAhead < 1.15 && car.gapToAhead > 0.1) {
    aeroInteraction = 0.22;
  }

  // Track evolution rubber-in
  const rubberBonus = Math.min(0.85, (car.lap - 1) * 0.018);

  // Front wing damage cost (~1.8s/lap if broken!)
  const wingPenalty = car.frontWingDamage >= 35 ? (car.frontWingDamage / 100) * 2.6 : 0;

  let lapTime =
    circuit.baseLapSec +
    spec.baseDeltaSec +
    carDelta +
    driverDelta +
    puWearDelta +
    wingPenalty +
    setupDelta +
    fuelDelta +
    wearDelta +
    cliffDelta +
    tempDelta +
    weatherMismatch +
    pushDelta +
    ersDelta +
    fuelModeDelta +
    aeroInteraction -
    rubberBonus;

  // Team order tactical modifiers (per-driver independent orders!)
  if (car.teamOrder === 'DEFEND') lapTime += 0.22;
  else if (car.teamOrder === 'UNDERCUT') lapTime -= 0.24;
  else if (car.teamOrder === 'SAVE_TIRES') lapTime += 0.18;

  // Tire graining & overheated brakes penalty
  if (car.grainingPct > 15) lapTime += (car.grainingPct / 100) * 0.85;
  if (car.brakeTemp > 865) lapTime += ((car.brakeTemp - 865) / 100) * 0.48;

  if (flag === 'VSC') lapTime *= 1.36;
  else if (flag === 'SC') lapTime *= 1.48;
  else if (flag === 'YELLOW') lapTime *= 1.07;

  return Math.max(58, lapTime);
}

export function stepLiveRace(
  prevState: LiveRaceState,
  dtSimSec: number,
  teamsMap: Map<string, Team>,
  driversMap: Map<string, Driver>,
  autoManagePlayer = false
): LiveRaceState {
  if (prevState.finished || prevState.flag === 'RED') return prevState;

  const circuit = prevState.circuit;
  const elapsedSimSec = prevState.elapsedSimSec + dtSimSec;

  const cars = prevState.cars.map((c) => ({
    ...c,
    stints: c.stints.map((s) => ({ ...s })),
    usedDryCompounds: [...c.usedDryCompounds],
    aiPlannedStops: [...c.aiPlannedStops],
    tireSetsRemaining: c.tireSetsRemaining ? { ...c.tireSetsRemaining } : undefined,
  }));

  const lapHistory = [...prevState.lapHistory];
  const radioLog = [...prevState.radioLog];
  let flag: RaceFlag = prevState.flag;
  let flagLapsRemaining = prevState.flagLapsRemaining;
  let yellowSector = prevState.yellowSector;
  let safetyCarCount = prevState.safetyCarCount;
  let redFlagCount = prevState.redFlagCount;
  let incidentMarkers = prevState.incidentMarkers.filter((m) => m.expiresAtLap >= prevState.leaderLap);
  let activeBanner = prevState.activeBanner;
  let fastestLapDriverId = prevState.fastestLapDriverId;
  let fastestLapTime = prevState.fastestLapTime;
  let bestS1 = prevState.bestS1;
  let bestS2 = prevState.bestS2;
  let bestS3 = prevState.bestS3;
  let leaderLap = prevState.leaderLap;
  let activeFlashDuel = prevState.activeFlashDuel;
  let flashDuelsTriggered = prevState.flashDuelsTriggered;
  let activeTeamOrderPrompt = prevState.activeTeamOrderPrompt;
  let teamOrderTriggered = prevState.teamOrderTriggered;

  const currentWeather =
    prevState.weatherForecast[Math.min(prevState.weatherForecast.length - 1, Math.max(0, leaderLap - 1))] ??
    prevState.currentWeather;

  const addRadio = (msg: Omit<RadioMessage, 'id'>) => {
    radioLog.unshift({
      ...msg,
      id: `rad-${elapsedSimSec.toFixed(1)}-${Math.random().toString(36).slice(2, 6)}`,
    });
    if (radioLog.length > 45) radioLog.pop();
  };

  const isPlayerControlled = (car: RaceCarState) =>
    prevState.playerDriverId !== null
      ? car.driverId === prevState.playerDriverId
      : car.teamId === prevState.playerTeamId;

  // Sort by current race order before stepping
  cars.sort((a, b) => {
    if (a.dnf && !b.dnf) return 1;
    if (!a.dnf && b.dnf) return -1;
    if (a.finished && b.finished) return a.totalTimeSec - b.totalTimeSec;
    return b.totalDistance - a.totalDistance;
  });

  // Update each car
  for (let i = 0; i < cars.length; i++) {
    const car = cars[i];
    if (car.dnf || car.finished) continue;

    const team = teamsMap.get(car.teamId)!;
    const driver = driversMap.get(car.driverId)!;

    // Handle pit lane stop timer
    if (car.inPit) {
      car.pitTimerSec -= dtSimSec;
      car.totalTimeSec += dtSimSec;
      car.drsActive = false;
      if (car.pitTimerSec <= 0) {
        car.inPit = false;
        car.pitPending = false;
        const oldCompound = car.compound;
        car.compound = car.nextCompound;
        let fittedLife = 100;
        let usedScrubbed = false;
        if (car.tireSetsRemaining) {
          if (car.tireSetsRemaining[car.compound] > 0) {
            car.tireSetsRemaining[car.compound] -= 1;
          } else {
            fittedLife = 86;
            usedScrubbed = true;
          }
        }
        car.tireLife = fittedLife;
        car.tireAge = 0;
        car.grainingPct = 0;
        car.tireTemp = TIRE_SPECS[car.compound].optimalTempMin - 4;
        car.pitStops += 1;
        if (!TIRE_SPECS[car.compound].isWet && !car.usedDryCompounds.includes(car.compound)) {
          car.usedDryCompounds.push(car.compound);
        }
        const curStint = car.stints[car.stints.length - 1];
        if (curStint) curStint.endLap = car.lap;
        car.stints.push({
          compound: car.compound,
          startLap: car.lap,
          endLap: car.lap,
          lapsCount: 0,
        });

        if (isPlayerControlled(car)) {
          addRadio({
            lap: car.lap,
            sender: `STANDS ${driver.code}`,
            driverCode: driver.code,
            teamColor: team.color,
            text: `Arrêt terminé ! Passage ${TIRE_SPECS[oldCompound].short} → ${TIRE_SPECS[car.compound].label}${usedScrubbed ? ' (train rodé 86%)' : ' (neufs)'}. Piste claire !`,
            type: 'STRATEGY',
          });
        }
      }
      continue;
    }

    // Check DRS activation
    const inDrsZone = isProgressInDrsZone(circuit, car.trackProgress);
    car.drsActive =
      flag === 'GREEN' &&
      car.lap >= 3 &&
      currentWeather.waterLevel < 24 &&
      inDrsZone &&
      car.position > 1 &&
      car.gapToAhead > 0.05 &&
      car.gapToAhead < 1.05;

    // Compute instantaneous lap pace & distance increment
    const aiPaceShift =
      prevState.aiDifficulty === 'STANDARD'
        ? 0.34
        : prevState.aiDifficulty === 'LEGEND'
        ? -0.44
        : -0.08;

    let effLapSec = getEffectiveLapTimeSec(car, circuit, team, driver, currentWeather, flag);
    if (isPlayerControlled(car)) {
      effLapSec += prevState.playerPaceModifierSec;
      if (prevState.playerTraits.includes('RAIN_MASTER') && currentWeather.waterLevel >= 20) {
        effLapSec -= 0.28;
      }
    } else {
      // Coherent AI Difficulty scaling (applied consistently to lap pace & overtaking duels)
      effLapSec += aiPaceShift;
    }

    // Subtle per-tick consistency micro-jitter
    const jitter = ((100 - driver.stats.consistency) * 0.0068) * (Math.random() - 0.5);
    effLapSec += jitter;

    const deltaDist = dtSimSec / effLapSec;
    const prevTotalDist = car.totalDistance;
    let nextTotalDist = prevTotalDist + deltaDist;

    // Safety car bunching: cars behind cannot overtake and close smoothly to ~0.009 lap gap
    if (i > 0 && (flag === 'SC' || flag === 'VSC')) {
      const ahead = cars[i - 1];
      if (!ahead.dnf && !ahead.inPit && !ahead.finished) {
        const minGapDist = flag === 'SC' ? 0.0075 : 0.011;
        if (nextTotalDist > ahead.totalDistance - minGapDist) {
          nextTotalDist = ahead.totalDistance - minGapDist;
        } else if (flag === 'SC' && ahead.totalDistance - nextTotalDist > 0.025) {
          // Catch up safely to the SC queue
          nextTotalDist += deltaDist * 0.35;
        }
      }
    }

    // Green flag wheel-to-wheel overtaking duel if catching car ahead
    if (i > 0 && flag === 'GREEN') {
      const ahead = cars[i - 1];
      if (!ahead.dnf && !ahead.inPit && !ahead.finished && nextTotalDist >= ahead.totalDistance - 0.002) {
        const aheadDriver = driversMap.get(ahead.driverId)!;
        const aheadTeam = teamsMap.get(ahead.teamId)!;
        let aheadLapSec = getEffectiveLapTimeSec(ahead, circuit, aheadTeam, aheadDriver, currentWeather, flag);
        if (isPlayerControlled(ahead)) {
          aheadLapSec += prevState.playerPaceModifierSec;
          if (prevState.playerTraits.includes('RAIN_MASTER') && currentWeather.waterLevel >= 20) {
            aheadLapSec -= 0.28;
          }
        } else {
          aheadLapSec += aiPaceShift;
        }
        const paceAdvantage = aheadLapSec - effLapSec;

        const sameTeam = ahead.teamId === car.teamId;
        let passAllowed = true;
        let passBonus = 0;

        if (sameTeam) {
          if (car.teamOrder === 'HOLD') passAllowed = false;
          if (ahead.teamOrder === 'SWAP') passBonus += 2.5;
        }
        if (ahead.teamOrder === 'DEFEND') passBonus -= 0.45;

        const drsBoost = car.drsActive ? 0.48 : 0;
        const ersBoost = car.ersMode === 'OVERTAKE' || car.ersMode === 'HOTLAP' ? 0.32 : 0;
        const skillDelta = (driver.stats.racecraft - aheadDriver.stats.awareness) * 0.018;
        const trackDifficulty = circuit.overtakingDifficulty * 0.24;

        const overtakeScore = paceAdvantage + drsBoost + ersBoost + skillDelta + passBonus - trackDifficulty;

        if (!passAllowed || (overtakeScore < 0.25 && Math.random() > 0.08 * dtSimSec)) {
          // Held up behind defender!
          nextTotalDist = Math.min(nextTotalDist, ahead.totalDistance - 0.0028);
        } else if (nextTotalDist > ahead.totalDistance) {
          // Overtake completed!
          car.overtakesMade += 1;
          if (isPlayerControlled(car) || isPlayerControlled(ahead)) {
            addRadio({
              lap: car.lap,
              sender: 'DUEL EN PISTE',
              driverCode: driver.code,
              teamColor: team.color,
              text: `${driver.code} dépasse ${aheadDriver.code} pour la P${ahead.position} !${car.drsActive ? ' (DRS)' : ''}`,
              type: 'INFO',
            });
          }
          // Wheel-to-wheel contact risk on aggressive dive-bomb: front wing damage + local yellow!
          if (car.pushMode === 'ATTACK' && Math.random() < 0.045) {
            car.timePenaltySec += 5;
            if (Math.random() < 0.45 && car.frontWingDamage < 40) {
              car.frontWingDamage = 55;
              const sec: 1 | 2 | 3 = car.trackProgress < circuit.sectorSplits[0] ? 1 : car.trackProgress < circuit.sectorSplits[1] ? 2 : 3;
              flag = 'YELLOW';
              yellowSector = sec;
              flagLapsRemaining = 1;
              activeBanner = {
                id: `ban-cont-${Date.now()}`,
                flag: 'YELLOW',
                sector: sec,
                lap: car.lap,
                title: `DRAPEAU JAUNE — SECTEUR ${sec} (ACCROCHAGE ${driver.code} / ${aheadDriver.code})`,
                subtitle: `Débris en piste ! Aileron avant endommagé pour ${driver.code} (+5s FIA).`,
              };
              incidentMarkers.push({
                id: `inc-${Date.now()}`,
                progress: car.trackProgress,
                sector: sec,
                code: driver.code,
                type: 'YELLOW',
                expiresAtLap: car.lap + 1,
              });
            }
            addRadio({
              lap: car.lap,
              sender: 'COMMISSAIRES FIA',
              driverCode: driver.code,
              teamColor: team.color,
              text: `⚖️ PÉNALITÉ +5s pour ${driver.code} (contact avec ${aheadDriver.code})${car.frontWingDamage >= 40 ? ' — Aileron avant cassé !' : '.'}`,
              type: 'ALERT',
            });
          }
        }
      }
    }

    const actualDeltaDist = Math.max(0, nextTotalDist - prevTotalDist);
    car.totalDistance = nextTotalDist;
    car.totalTimeSec += dtSimSec;

    // Update tire wear, temp, fuel, ERS continuously per fraction of lap
    const spec = TIRE_SPECS[car.compound];
    const stressFactor = 0.6 + circuit.tireStress * 0.22;
    const chassisProtect = 1 - (team.car.chassis - 75) * 0.006;
    const driverProtect = 1 - (driver.stats.tireManagement - 75) * 0.007;
    const pushWearMult =
      car.pushMode === 'CONSERVE'
        ? 0.68
        : car.pushMode === 'PUSH'
        ? 1.28
        : car.pushMode === 'ATTACK'
        ? 1.62
        : 1.0;
    const scWearMult = flag === 'SC' || flag === 'VSC' ? 0.35 : 1.0;
    // Wet tires degrade faster on dry track
    const wrongSurfaceWear = spec.isWet && currentWeather.waterLevel < 15 ? 2.1 : 1.0;

    const orderWearMult =
      car.teamOrder === 'UNDERCUT' ? 1.22 : car.teamOrder === 'SAVE_TIRES' ? 0.76 : 1.0;

    const degThisTick =
      spec.degPerLapBase *
      stressFactor *
      chassisProtect *
      driverProtect *
      pushWearMult *
      orderWearMult *
      scWearMult *
      wrongSurfaceWear *
      (isPlayerControlled(car) && prevState.playerTraits.includes('TIRE_WHISPERER') ? 0.9 : 1) *
      actualDeltaDist;

    car.tireLife = Math.max(0, car.tireLife - degThisTick);

    // Tire temperature dynamics
    const targetTemp =
      (spec.optimalTempMin + spec.optimalTempMax) / 2 +
      (car.pushMode === 'ATTACK' ? 11 : car.pushMode === 'PUSH' ? 5 : car.pushMode === 'CONSERVE' ? -7 : 0) +
      (car.teamOrder === 'UNDERCUT' ? 5 : car.teamOrder === 'SAVE_TIRES' ? -5 : 0) +
      (flag === 'SC' ? -14 : 0) -
      currentWeather.waterLevel * 0.12;
    car.tireTemp += (targetTemp - car.tireTemp) * Math.min(1, actualDeltaDist * 2.2);

    // Tire graining / blistering & brake temperature physics
    const coldImmunity = isPlayerControlled(car) && prevState.playerTraits.includes('SC_ICE');
    const pushingCold =
      !coldImmunity &&
      (car.pushMode === 'ATTACK' || car.pushMode === 'PUSH') &&
      car.tireTemp < spec.optimalTempMin - 3;
    const pushingHot = car.pushMode === 'ATTACK' && car.tireTemp > spec.optimalTempMax + 2;
    if (pushingCold || pushingHot) {
      car.grainingPct = Math.min(100, +(car.grainingPct + (pushingHot ? 18 : 14) * actualDeltaDist).toFixed(1));
    } else if (car.grainingPct > 0) {
      const healRate = car.pushMode === 'CONSERVE' ? 16 : car.pushMode === 'BALANCED' ? 9 : 2;
      car.grainingPct = Math.max(0, +(car.grainingPct - healRate * actualDeltaDist).toFixed(1));
    }

    const targetBrakeTemp =
      520 +
      (car.pushMode === 'ATTACK' ? 375 : car.pushMode === 'PUSH' ? 230 : car.pushMode === 'CONSERVE' ? 40 : 125) -
      (flag === 'SC' || flag === 'VSC' ? 170 : 0) -
      currentWeather.waterLevel * 1.1;
    car.brakeTemp = Math.round(
      Math.max(320, Math.min(960, car.brakeTemp + (targetBrakeTemp - car.brakeTemp) * Math.min(1, actualDeltaDist * 2.6)))
    );

    // Fuel consumption
    const fuelMult =
      car.fuelMode === 'LEAN' ? 0.86 : car.fuelMode === 'RICH' ? 1.15 : 1.0;
    const scFuelMult = flag === 'SC' || flag === 'VSC' ? 0.55 : 1.0;
    car.fuelKg = Math.max(0, car.fuelKg - circuit.fuelConsumptionPerLap * fuelMult * scFuelMult * actualDeltaDist);

    // ERS battery dynamics
    const ersRatePerLap =
      car.ersMode === 'HARVEST'
        ? 22
        : car.ersMode === 'BALANCED'
        ? 1.5
        : car.ersMode === 'OVERTAKE'
        ? -24
        : -40;
    car.ersPct = Math.max(0, Math.min(100, car.ersPct + ersRatePerLap * actualDeltaDist));
    if (car.ersPct <= 2 && (car.ersMode === 'OVERTAKE' || car.ersMode === 'HOTLAP')) {
      car.ersMode = 'BALANCED';
    }

    // Track progress & Pit entry check
    const prevLapIdx = Math.floor(Math.max(0, prevTotalDist));
    const newLapIdx = Math.floor(Math.max(0, car.totalDistance));
    car.trackProgress = ((car.totalDistance % 1) + 1) % 1;

    // Trigger Pit Stop when crossing pit entry (~0.94 of lap)
    if (car.pitPending && !car.inPit && car.totalDistance > 0.5 && car.trackProgress >= 0.94 && car.lap < circuit.laps) {
      car.inPit = true;
      const crewSpeedFactor = (90 - team.staff.pitCrewRating) * 0.045;
      const slowStopChance = Math.max(0.015, (100 - team.staff.pitCrewRating) * 0.0022);
      const slowStopExtra = Math.random() < slowStopChance ? 2.2 + Math.random() * 3.5 : 0;
      const penaltyToServe = car.timePenaltySec;
      const wingRepairExtra = car.frontWingDamage >= 35 ? 6.5 : 0;
      car.timePenaltySec = 0;
      car.frontWingDamage = 0;
      car.pitTimerSec = Math.max(15.5, circuit.pitLossSec + crewSpeedFactor + slowStopExtra + penaltyToServe + wingRepairExtra);

      if (wingRepairExtra > 0 && isPlayerControlled(car)) {
        addRadio({
          lap: car.lap,
          sender: `STANDS ${driver.code}`,
          driverCode: driver.code,
          teamColor: team.color,
          text: `🔧 Changement d’aileron avant effectué (+6.5s) ! Monoplace à 100%.`,
          type: 'STRATEGY',
        });
      }

      if (penaltyToServe > 0 && isPlayerControlled(car)) {
        addRadio({
          lap: car.lap,
          sender: `STANDS ${driver.code}`,
          driverCode: driver.code,
          teamColor: team.color,
          text: `⚖️ Pénalité FIA de +${penaltyToServe}s purgée avant le changement de pneus.`,
          type: 'ALERT',
        });
      }

      if (slowStopExtra > 1.5 && isPlayerControlled(car)) {
        addRadio({
          lap: car.lap,
          sender: `ALERTE STANDS ${driver.code}`,
          driverCode: driver.code,
          teamColor: team.color,
          text: `Écrou bloqué à l'avant-gauche ! Arrêt lent (+${slowStopExtra.toFixed(1)}s).`,
          type: 'ALERT',
        });
      }
    }

    // Completed a lap!
    if (newLapIdx > prevLapIdx && car.totalDistance >= 1) {
      const completedLap = prevLapIdx + 1;
      const prevLapTelemetry = lapHistory
        .filter((h) => h.driverId === car.driverId)
        .slice(-1)[0];
      const lapTime = prevLapTelemetry
        ? Math.max(58, car.totalTimeSec - (prevLapTelemetry.lap * 0 + (car.totalTimeSec - effLapSec)))
        : effLapSec;

      // More exact lap time = delta since last lap completion; store effLapSec + pit penalty if pitted
      const recordedLapTime = +(effLapSec + (car.pitStops > (prevLapTelemetry ? 0 : 0) ? 0 : 0)).toFixed(3);
      const finalLapTime = +(
        car.pitStops > 0 && car.tireAge === 0 ? effLapSec + circuit.pitLossSec * 0.85 : effLapSec
      ).toFixed(3);

      const [sp1, sp2] = circuit.sectorSplits;
      const s1 = +(finalLapTime * (sp1 + (Math.random() - 0.5) * 0.006)).toFixed(3);
      const s2 = +(finalLapTime * (sp2 - sp1 + (Math.random() - 0.5) * 0.006)).toFixed(3);
      const s3 = +(finalLapTime - s1 - s2).toFixed(3);

      car.lastLapTime = finalLapTime;
      car.lastS1 = s1;
      car.lastS2 = s2;
      car.lastS3 = s3;
      car.tireAge += 1;

      const curStint = car.stints[car.stints.length - 1];
      if (curStint) {
        curStint.endLap = completedLap;
        curStint.lapsCount += 1;
      }

      if (s1 < bestS1) bestS1 = s1;
      if (s2 < bestS2) bestS2 = s2;
      if (s3 < bestS3) bestS3 = s3;

      if (flag === 'GREEN' && (car.bestLapTime === null || finalLapTime < car.bestLapTime)) {
        car.bestLapTime = finalLapTime;
      }
      if (flag === 'GREEN' && (fastestLapTime === null || finalLapTime < fastestLapTime)) {
        fastestLapTime = finalLapTime;
        fastestLapDriverId = car.driverId;
      }

      lapHistory.push({
        lap: completedLap,
        driverId: car.driverId,
        lapTime: finalLapTime,
        s1,
        s2,
        s3,
        position: car.position,
        gapToLeader: car.gapToLeader,
        tireCompound: car.compound,
        tireLife: Math.round(car.tireLife),
        fuelKg: +car.fuelKg.toFixed(1),
        ersPct: Math.round(car.ersPct),
        pitStop: car.tireAge === 1 && car.pitStops > 0,
        flag,
        trackWater: currentWeather.waterLevel,
      });

      // Increment lap or finish race
      if (completedLap >= circuit.laps) {
        car.finished = true;
        car.lap = circuit.laps;
        car.trackProgress = 0;
      } else {
        car.lap = completedLap + 1;

        // Check realistic F1 incidents: Mechanical DNF, Crash DNF, Spin / Local Yellow Flag!
        const puMaxWear = Math.max(
          driver.puPool?.iceWear ?? 0,
          driver.puPool?.ersWear ?? 0,
          driver.puPool?.gearboxWear ?? 0
        );
        const chaosMult = prevState.chaosMode === 'CHAOS' ? 2.25 : 1.0;
        const wearRiskMult = puMaxWear > 75 ? 3.2 : puMaxWear > 55 ? 1.7 : 1.0;
        const mechRisk =
          Math.max(0.00075, (97 - team.car.reliability) * 0.00028) *
          (car.fuelMode === 'RICH' ? 1.5 : 1) *
          wearRiskMult *
          chaosMult;
        const crashRisk =
          Math.max(0.00065, (95 - driver.stats.consistency) * 0.00022) *
          (car.pushMode === 'ATTACK' ? 1.85 : 1) *
          (currentWeather.waterLevel > 35 ? 2.1 : 1) *
          (car.tireLife < 12 ? 4.0 : 1) *
          chaosMult;
        const spinYellowRisk =
          Math.max(0.0022, (95 - driver.stats.consistency) * 0.0004) *
          (currentWeather.waterLevel > 20 ? 2.0 : 1) *
          chaosMult;

        if (flag === 'GREEN' && Math.random() < mechRisk) {
          car.dnf = true;
          car.dnfReason = Math.random() < 0.5 ? 'Panne Unité de Puissance' : 'Défaillance Hydraulique';
          const sec: 1 | 2 | 3 = car.trackProgress < circuit.sectorSplits[0] ? 1 : car.trackProgress < circuit.sectorSplits[1] ? 2 : 3;
          incidentMarkers.push({
            id: `dnf-${Date.now()}-${car.driverId}`,
            progress: car.trackProgress,
            sector: sec,
            code: driver.code,
            type: 'CRASH',
            expiresAtLap: car.lap + 3,
          });
          addRadio({
            lap: car.lap,
            sender: 'INCIDENT PISTE',
            driverCode: driver.code,
            teamColor: team.color,
            text: `💥 ABANDON pour ${driver.firstName} ${driver.lastName} (${car.dnfReason}) — voiture arrêtée Secteur ${sec} !`,
            type: 'INCIDENT',
          });
          if (Math.random() < 0.65 && car.lap < circuit.laps - 3) {
            flag = Math.random() < 0.5 ? 'VSC' : 'SC';
            yellowSector = null;
            flagLapsRemaining = flag === 'SC' ? 3 : 2;
            if (flag === 'SC') safetyCarCount += 1;
            activeBanner = {
              id: `ban-sc-${Date.now()}`,
              flag,
              lap: car.lap,
              title: flag === 'SC' ? '🚨 SAFETY CAR DÉPLOYÉE EN PISTE !' : '⚠️ VIRTUAL SAFETY CAR (VSC) ACTIVE !',
              subtitle: `Abandon de ${driver.code} (${car.dnfReason}) • Fenêtre idéale pour un arrêt pas cher (-9s) !`,
            };
            addRadio({
              lap: car.lap,
              sender: 'DIRECTION DE COURSE',
              text: `${flag === 'SC' ? 'VOITURE DE SÉCURITÉ (SC)' : 'VIRTUAL SAFETY CAR (VSC)'} déployée ! Fenêtre idéale pour un arrêt pas cher.`,
              type: 'ALERT',
            });
          } else {
            flag = 'YELLOW';
            yellowSector = sec;
            flagLapsRemaining = 1;
            activeBanner = {
              id: `ban-yel-${Date.now()}`,
              flag: 'YELLOW',
              sector: sec,
              lap: car.lap,
              title: `⚠️ DRAPEAU JAUNE — SECTEUR ${sec} (VOITURE ARRÊTÉE)`,
              subtitle: `${driver.firstName} ${driver.lastName} (${car.dnfReason}) évacué par les commissaires.`,
            };
          }
        } else if (flag === 'GREEN' && Math.random() < crashRisk) {
          car.dnf = true;
          car.dnfReason = currentWeather.waterLevel > 25 ? 'Aquaplaning / Mur' : 'Crash dans le mur';
          const sec: 1 | 2 | 3 = car.trackProgress < circuit.sectorSplits[0] ? 1 : car.trackProgress < circuit.sectorSplits[1] ? 2 : 3;
          incidentMarkers.push({
            id: `crash-${Date.now()}-${car.driverId}`,
            progress: car.trackProgress,
            sector: sec,
            code: driver.code,
            type: 'CRASH',
            expiresAtLap: car.lap + 4,
          });
          addRadio({
            lap: car.lap,
            sender: 'CRASH EN PISTE',
            driverCode: driver.code,
            teamColor: team.color,
            text: `💥 GROS CRASH de ${driver.code} Secteur ${sec} ! (${car.dnfReason})`,
            type: 'INCIDENT',
          });
          if (car.lap < circuit.laps - 2) {
            if (redFlagCount === 0 && car.lap > 3 && car.lap < circuit.laps - 4 && Math.random() < 0.28) {
              flag = 'RED';
              yellowSector = null;
              redFlagCount += 1;
              activeBanner = {
                id: `ban-red-${Date.now()}`,
                flag: 'RED',
                lap: car.lap,
                title: '🚩 DRAPEAU ROUGE — COURSE INTERROMPUE !',
                subtitle: `Gros accident de ${driver.code} Secteur ${sec} • Changement de pneus GRATUIT autorisé avant la relance arrêtée !`,
              };
              addRadio({
                lap: car.lap,
                sender: 'DIRECTION DE COURSE',
                text: `🚩 DRAPEAU ROUGE ! Course interrompue — changement de pneus GRATUIT autorisé avant la relance arrêtée !`,
                type: 'ALERT',
              });
            } else {
              flag = 'SC';
              yellowSector = null;
              flagLapsRemaining = 3;
              safetyCarCount += 1;
              activeBanner = {
                id: `ban-sc-c-${Date.now()}`,
                flag: 'SC',
                lap: car.lap,
                title: '🚨 SAFETY CAR EN PISTE — ACCIDENT !',
                subtitle: `Crash de ${driver.code} Secteur ${sec} • Le peloton se regroupe — Arrêt aux stands à prix réduit !`,
              };
              addRadio({
                lap: car.lap,
                sender: 'DIRECTION DE COURSE',
                text: `SAFETY CAR EN PISTE ! Le peloton se regroupe.`,
                type: 'ALERT',
              });
            }
          }
        } else if (flag === 'GREEN' && Math.random() < spinYellowRisk) {
          // Non-fatal spin / gravel excursion -> Local Sector Yellow Flag!
          const sec: 1 | 2 | 3 = car.trackProgress < circuit.sectorSplits[0] ? 1 : car.trackProgress < circuit.sectorSplits[1] ? 2 : 3;
          car.totalDistance = Math.max(0, car.totalDistance - 0.045); // Lost ~4s in spin
          const brokeWing = Math.random() < 0.35;
          if (brokeWing) car.frontWingDamage = 60;
          flag = 'YELLOW';
          yellowSector = sec;
          flagLapsRemaining = 1;
          incidentMarkers.push({
            id: `spin-${Date.now()}-${car.driverId}`,
            progress: car.trackProgress,
            sector: sec,
            code: driver.code,
            type: 'YELLOW',
            expiresAtLap: car.lap + 1,
          });
          activeBanner = {
            id: `ban-spin-${Date.now()}`,
            flag: 'YELLOW',
            sector: sec,
            lap: car.lap,
            title: `⚠️ DRAPEAU JAUNE — SECTEUR ${sec} (TÊTE-À-QUEUE ${driver.code})`,
            subtitle: `${driver.firstName} ${driver.lastName} est passé par les graviers${brokeWing ? ' et a endommagé son aileron avant !' : ' (-4s perdus).'}`,
          };
          addRadio({
            lap: car.lap,
            sender: 'DRAPEAU JAUNE',
            driverCode: driver.code,
            teamColor: team.color,
            text: `⚠️ Drapeau jaune Secteur ${sec} : tête-à-queue de ${driver.code}${brokeWing ? ' (aileron avant endommagé !)' : ' — il repart.'}`,
            type: brokeWing && isPlayerControlled(car) ? 'ALERT' : 'INFO',
          });
        }

        // Occasional FIA Track Limits warning -> +5s penalty on 3rd strike
        if (
          !car.dnf &&
          flag === 'GREEN' &&
          (car.pushMode === 'ATTACK' || car.pushMode === 'PUSH') &&
          Math.random() < (car.pushMode === 'ATTACK' ? 0.016 : 0.006)
        ) {
          car.trackLimitsWarnings = (car.trackLimitsWarnings ?? 0) + 1;
          if (car.trackLimitsWarnings === 3) {
            car.timePenaltySec += 5;
            car.trackLimitsWarnings = 0;
            addRadio({
              lap: car.lap,
              sender: 'COMMISSAIRES FIA',
              driverCode: driver.code,
              teamColor: team.color,
              text: `⚖️ DRAPEAU NOIR & BLANC DÉPASSÉ : +5s de pénalité pour ${driver.code} (limites de piste).`,
              type: 'ALERT',
            });
          } else if (car.trackLimitsWarnings === 2 && isPlayerControlled(car)) {
            addRadio({
              lap: car.lap,
              sender: `INGÉNIEUR ${driver.code}`,
              driverCode: driver.code,
              teamColor: team.color,
              text: `Attention limites de piste (2/3 avertissements) ! Encore une sortie et c'est +5s.`,
              type: 'STRATEGY',
            });
          }
        }

        // AI strategy decisions per lap (for non-player cars, or player cars when autoManagePlayer is enabled)
        if (!car.dnf && (autoManagePlayer || !isPlayerControlled(car))) {
          const water = currentWeather.waterLevel;
          const needsWet = water >= 58 && car.compound !== 'WET';
          const needsInter = water >= 20 && water < 58 && car.compound !== 'INTER';
          const needsDry = water < 14 && TIRE_SPECS[car.compound].isWet;

          if (needsWet) {
            car.pitPending = true;
            car.nextCompound = 'WET';
          } else if (needsInter) {
            car.pitPending = true;
            car.nextCompound = 'INTER';
          } else if (needsDry) {
            car.pitPending = true;
            car.nextCompound = circuit.laps - car.lap < 18 ? 'SOFT' : 'MEDIUM';
          } else if (!car.pitPending && car.lap < circuit.laps - 4) {
            const nextStop = car.aiPlannedStops[0];
            const cheapScStop = (flag === 'SC' || flag === 'VSC') && car.tireLife < 62 && car.lap > 7;
            if ((nextStop && car.lap >= nextStop.lap) || car.tireLife < 24 || cheapScStop || car.frontWingDamage >= 35) {
              car.pitPending = true;
              const remaining = circuit.laps - car.lap;
              if (nextStop) {
                car.nextCompound = nextStop.compound;
                car.aiPlannedStops.shift();
              } else {
                // Ensure 2 different dry compounds used
                const comp: TireCompound =
                  remaining < 16 && car.usedDryCompounds.includes('MEDIUM')
                    ? 'SOFT'
                    : !car.usedDryCompounds.includes('HARD') && remaining > 18
                    ? 'HARD'
                    : 'MEDIUM';
                car.nextCompound = comp;
              }
            }
          }

          // AI ERS & Push tactical management
          if (flag === 'SC' || flag === 'VSC') {
            car.pushMode = 'CONSERVE';
            car.ersMode = 'HARVEST';
            car.fuelMode = 'LEAN';
          } else {
            car.fuelMode = car.fuelKg > (circuit.laps - car.lap + 2) * circuit.fuelConsumptionPerLap ? 'RICH' : 'STANDARD';
            if (car.gapToAhead < 1.3 && car.ersPct > 35 && car.tireLife > 35) {
              car.ersMode = 'OVERTAKE';
              car.pushMode = 'PUSH';
            } else if (car.ersPct < 25) {
              car.ersMode = 'HARVEST';
              car.pushMode = 'BALANCED';
            } else if (car.tireLife < 32) {
              car.pushMode = 'CONSERVE';
              car.ersMode = 'BALANCED';
            } else {
              car.pushMode = 'BALANCED';
              car.ersMode = 'BALANCED';
            }
          }
        }

        // Proactive Engineer Radio advice for Player Car(s)
        if (!car.dnf && isPlayerControlled(car)) {
          const next3Weather = prevState.weatherForecast[Math.min(circuit.laps - 1, car.lap + 2)];
          if (currentWeather.waterLevel < 15 && next3Weather && next3Weather.waterLevel >= 22 && car.lap % 3 === 0) {
            addRadio({
              lap: car.lap,
              sender: `INGÉNIEUR ${driver.code}`,
              driverCode: driver.code,
              teamColor: team.color,
              text: `Pluie attendue dans 2-3 tours ! Prépare un arrêt pour passer en Intermédiaires.`,
              type: 'WEATHER',
            });
          }
          if (car.tireLife <= 29 && car.tireLife > 23 && !car.pitPending && car.lap < circuit.laps - 2) {
            addRadio({
              lap: car.lap,
              sender: `INGÉNIEUR ${driver.code}`,
              driverCode: driver.code,
              teamColor: team.color,
              text: `Pneus ${TIRE_SPECS[car.compound].short} à ${Math.round(car.tireLife)}% — on approche de la falaise de dégradation. Box recommandé !`,
              type: 'STRATEGY',
            });
          }
          if (currentWeather.waterLevel >= 24 && !TIRE_SPECS[car.compound].isWet && !car.pitPending) {
            addRadio({
              lap: car.lap,
              sender: `INGÉNIEUR ${driver.code}`,
              driverCode: driver.code,
              teamColor: team.color,
              text: `Piste trop humide (${currentWeather.waterLevel}%) pour les slicks ! Appelle le BOX pour Intermédiaires !`,
              type: 'ALERT',
            });
          }
        }
      }
      void lapTime;
      void recordedLapTime;
    }
  }

  // Re-rank all cars & compute live gaps
  cars.sort((a, b) => {
    if (a.dnf && !b.dnf) return 1;
    if (!a.dnf && b.dnf) return -1;
    if (a.finished && b.finished) return a.totalTimeSec - b.totalTimeSec;
    if (a.finished && !b.finished) return -1;
    if (!a.finished && b.finished) return 1;
    return b.totalDistance - a.totalDistance;
  });

  const leader = cars[0];
  const newLeaderLap = Math.min(circuit.laps, Math.max(leaderLap, leader.lap));

  // Decrement SC/VSC counter when leader starts a new lap
  if (newLeaderLap > leaderLap) {
    leaderLap = newLeaderLap;
    if (flag === 'SC' || flag === 'VSC' || flag === 'YELLOW') {
      flagLapsRemaining -= 1;
      if (flagLapsRemaining <= 0) {
        flag = 'GREEN';
        yellowSector = null;
        activeBanner = null;
        addRadio({
          lap: leaderLap,
          sender: 'DIRECTION DE COURSE',
          text: `🟢 DRAPEAU VERT ! La course repart à pleine vitesse !`,
          type: 'INFO',
        });
      }
    }
  }

  for (let i = 0; i < cars.length; i++) {
    cars[i].position = i + 1;
    if (i === 0) {
      cars[i].gapToLeader = 0;
      cars[i].gapToAhead = 0;
    } else if (cars[i].dnf) {
      cars[i].gapToLeader = 9999;
      cars[i].gapToAhead = 9999;
    } else if (cars[i].finished && leader.finished) {
      cars[i].gapToLeader = +(cars[i].totalTimeSec - leader.totalTimeSec).toFixed(3);
      cars[i].gapToAhead = +(cars[i].totalTimeSec - cars[i - 1].totalTimeSec).toFixed(3);
    } else {
      const distLeader = Math.max(0, leader.totalDistance - cars[i].totalDistance);
      const distAhead = Math.max(0, cars[i - 1].totalDistance - cars[i].totalDistance);
      cars[i].gapToLeader = +(distLeader * circuit.baseLapSec).toFixed(3);
      cars[i].gapToAhead = +(distAhead * circuit.baseLapSec).toFixed(3);
    }
  }

  // Check if race is finished (all non-DNF cars finished, or leader finished + everyone within 1 lap or forced finish)
  const activeRemaining = cars.filter((c) => !c.dnf && !c.finished);
  let finished = activeRemaining.length === 0;
  if (!finished && leader.finished) {
    // Auto-classify lapped cars once leader crosses the line and next lap wraps
    const allPastLineOrLapped = activeRemaining.every((c) => leader.totalDistance - c.totalDistance > 0.92);
    if (allPastLineOrLapped) {
      for (const c of activeRemaining) {
        c.finished = true;
      }
      finished = true;
    }
  }

  if (finished) {
    flag = 'CHEQUERED';
  }

  const nextWeather =
    prevState.weatherForecast[Math.min(prevState.weatherForecast.length - 1, Math.max(0, leaderLap - 1))] ??
    currentWeather;
  const nextTrackGrip =
    nextWeather.waterLevel >= 25
      ? Math.max(48, Math.round(78 - nextWeather.waterLevel * 0.32))
      : Math.min(100, Math.round(78 + (leaderLap / Math.max(1, circuit.laps)) * 22));

  // Trigger Driver-Mode Interactive Flash Duel or Multi-21 Team Order (only during live manual race!)
  if (
    !autoManagePlayer &&
    !finished &&
    flag === 'GREEN' &&
    prevState.playerDriverId &&
    !activeFlashDuel &&
    !activeTeamOrderPrompt &&
    leaderLap >= 4
  ) {
    const pIdx = cars.findIndex((c) => c.driverId === prevState.playerDriverId);
    const pCar = pIdx >= 0 ? cars[pIdx] : null;
    if (pCar && !pCar.dnf && !pCar.inPit && !pCar.finished) {
      // Flash Duel when right behind a rival in Top 12
      if (pIdx > 0 && flashDuelsTriggered < 2 && pCar.gapToAhead > 0.05 && pCar.gapToAhead < 0.65 && Math.random() < 0.025) {
        const target = cars[pIdx - 1];
        const tDrv = driversMap.get(target.driverId);
        if (target && !target.dnf && !target.inPit && target.teamId !== pCar.teamId && tDrv) {
          activeFlashDuel = {
            id: `duel-${Date.now()}`,
            lap: pCar.lap,
            targetDriverId: target.driverId,
            targetCode: tDrv.code,
            targetName: `${tDrv.firstName} ${tDrv.lastName}`,
            targetPos: target.position,
            contextText: `Tu es dans les échappements de ${tDrv.firstName} ${tDrv.lastName} (${pCar.gapToAhead.toFixed(2)}s) pour la P${target.position} ! Quelle manœuvre tentes-tu au freinage ?`,
          };
          flashDuelsTriggered += 1;
        }
      } else if (!teamOrderTriggered && pIdx < cars.length - 1 && Math.random() < 0.018) {
        const behind = cars[pIdx + 1];
        const bDrv = behind ? driversMap.get(behind.driverId) : null;
        const pTeam = teamsMap.get(pCar.teamId);
        if (behind && !behind.dnf && behind.teamId === pCar.teamId && behind.gapToAhead < 0.7 && bDrv) {
          activeTeamOrderPrompt = {
            id: `to-${Date.now()}`,
            lap: pCar.lap,
            teammateId: behind.driverId,
            teammateCode: bDrv.code,
            teammateName: `${bDrv.firstName} ${bDrv.lastName}`,
            engineerName: pTeam?.staff.raceEngineer?.name ?? 'Ingénieur de Course',
            message: `« ${bDrv.firstName} est sur des pneus plus frais juste derrière toi (+${behind.gapToAhead.toFixed(2)}s). Consigne du mur : laisse-le passer dans la ligne droite ! »`,
          };
          teamOrderTriggered = true;
        }
      }
    }
  }

  return {
    ...prevState,
    elapsedSimSec,
    leaderLap,
    flag,
    flagLapsRemaining,
    yellowSector,
    safetyCarCount,
    redFlagCount,
    incidentMarkers,
    activeBanner,
    currentWeather: nextWeather,
    cars,
    lapHistory,
    radioLog,
    fastestLapDriverId,
    fastestLapTime,
    bestS1,
    bestS2,
    bestS3,
    finished,
    trackGripPct: nextTrackGrip,
    activeFlashDuel,
    flashDuelsTriggered,
    activeTeamOrderPrompt,
    teamOrderTriggered,
  };
}

export interface PitRejoinPrediction {
  projectedPosition: number;
  rejoinProgress: number;
  carAheadCode: string | null;
  gapToAheadSec: number | null;
  inTraffic: boolean;
  estimatedPitLossSec: number;
}

export function predictPitRejoin(
  state: LiveRaceState,
  driverId: string,
  driversMap: Map<string, Driver>
): PitRejoinPrediction | null {
  const car = state.cars.find((c) => c.driverId === driverId);
  if (!car || car.dnf || car.finished) return null;

  // Under SC/VSC, effective pit loss in track distance is ~42% lower!
  const speedScale = state.flag === 'SC' ? 0.54 : state.flag === 'VSC' ? 0.66 : 1.0;
  const effPitLossSec = state.circuit.pitLossSec * speedScale + car.timePenaltySec;
  const lostLaps = effPitLossSec / state.circuit.baseLapSec;
  const projectedDist = car.totalDistance - lostLaps;
  const rejoinProgress = ((projectedDist % 1) + 1) % 1;

  const others = state.cars.filter((c) => !c.dnf && c.driverId !== driverId);
  const aheadCars = others
    .filter((c) => c.totalDistance > projectedDist)
    .sort((a, b) => a.totalDistance - b.totalDistance); // closest ahead first

  const projectedPosition = aheadCars.length + 1;
  const closestAhead = aheadCars[0];
  const gapToAheadSec = closestAhead
    ? +((closestAhead.totalDistance - projectedDist) * state.circuit.baseLapSec).toFixed(1)
    : null;

  return {
    projectedPosition,
    rejoinProgress,
    carAheadCode: closestAhead ? driversMap.get(closestAhead.driverId)?.code ?? null : null,
    gapToAheadSec,
    inTraffic: gapToAheadSec !== null && gapToAheadSec < 2.2,
    estimatedPitLossSec: +effPitLossSec.toFixed(1),
  };
}

export function resumeFromRedFlag(
  state: LiveRaceState,
  freeTireChoices: Record<string, TireCompound>
): LiveRaceState {
  if (state.flag !== 'RED') return state;
  const water = state.currentWeather.waterLevel;
  const remaining = Math.max(1, state.circuit.laps - state.leaderLap);
  const restartBaseLap = Math.max(1, state.leaderLap);

  const sorted = [...state.cars].sort((a, b) => {
    if (a.dnf && !b.dnf) return 1;
    if (!a.dnf && b.dnf) return -1;
    return a.position - b.position;
  });

  const cars = sorted.map((c, idx) => {
    if (c.dnf) return c;
    const isControlled =
      state.playerDriverId !== null
        ? c.driverId === state.playerDriverId
        : c.teamId === state.playerTeamId;

    const autoComp: TireCompound =
      water >= 58 ? 'WET' : water >= 18 ? 'INTER' : remaining <= 16 ? 'SOFT' : 'MEDIUM';
    const newComp = isControlled && freeTireChoices[c.driverId] ? freeTireChoices[c.driverId] : autoComp;

    const gridOffset = idx * 0.0038;
    const newTotalDist = restartBaseLap - 1 - gridOffset;
    const stints = c.stints.map((s) => ({ ...s }));
    if (stints.length > 0) stints[stints.length - 1].endLap = restartBaseLap;
    stints.push({ compound: newComp, startLap: restartBaseLap, endLap: restartBaseLap, lapsCount: 0 });
    const usedDry = [...c.usedDryCompounds];
    if (!TIRE_SPECS[newComp].isWet && !usedDry.includes(newComp)) usedDry.push(newComp);

    return {
      ...c,
      position: idx + 1,
      lap: restartBaseLap,
      totalDistance: newTotalDist,
      trackProgress: ((newTotalDist % 1) + 1) % 1,
      inPit: false,
      pitPending: false,
      compound: newComp,
      tireLife: 100,
      tireAge: 0,
      tireTemp: TIRE_SPECS[newComp].optimalTempMin,
      ersPct: Math.min(100, c.ersPct + 35),
      frontWingDamage: 0,
      stints,
      usedDryCompounds: usedDry,
    };
  });

  const restartMsg: RadioMessage = {
    id: `red-restart-${Date.now()}`,
    lap: restartBaseLap,
    sender: 'DIRECTION DE COURSE',
    text: `🟢 RELANCE ARRÊTÉE ! Feux éteints pour les ${remaining} derniers tours — pneus neufs montés sous Drapeau Rouge !`,
    type: 'INFO',
  };

  return {
    ...state,
    flag: 'GREEN',
    flagLapsRemaining: 0,
    yellowSector: null,
    activeBanner: null,
    cars,
    radioLog: [restartMsg, ...state.radioLog].slice(0, 45),
  };
}

export function buildRaceSummary(
  state: LiveRaceState,
  existingRecord?: CircuitRecord
): CompletedRaceSummary {
  // Apply any unserved FIA time penalties at checkered flag and re-sort!
  const adjustedCars = state.cars
    .map((car) => ({
      car,
      finalTimeSec: car.dnf ? 999999 : +(car.totalTimeSec + (car.timePenaltySec ?? 0)).toFixed(3),
    }))
    .sort((a, b) => {
      if (a.car.dnf && !b.car.dnf) return 1;
      if (!a.car.dnf && b.car.dnf) return -1;
      return a.finalTimeSec - b.finalTimeSec;
    });

  const winnerTime = adjustedCars[0]?.finalTimeSec ?? 0;

  const results: RaceResultEntry[] = adjustedCars.map(({ car, finalTimeSec }, idx) => {
    const finalPos = idx + 1;
    const basePts = !car.dnf && idx < F1_POINTS.length ? F1_POINTS[idx] : 0;
    const hasFl = !car.dnf && state.fastestLapDriverId === car.driverId && finalPos <= 10;
    const points = basePts + (hasFl ? FASTEST_LAP_BONUS : 0);

    const driverLaps = state.lapHistory.filter((h) => h.driverId === car.driverId && !h.pitStop);
    const avgLapTime =
      driverLaps.length > 0
        ? +(driverLaps.reduce((acc, l) => acc + l.lapTime, 0) / driverLaps.length).toFixed(3)
        : state.circuit.baseLapSec;

    return {
      driverId: car.driverId,
      teamId: car.teamId,
      position: finalPos,
      gridPosition: car.gridPosition,
      positionsGained: car.gridPosition - finalPos,
      totalTimeSec: finalTimeSec,
      gapToLeader: car.dnf ? 9999 : +(finalTimeSec - winnerTime).toFixed(3),
      bestLapTime: car.bestLapTime,
      pitStops: car.pitStops,
      stints: car.stints,
      points,
      fastestLapBonus: hasFl,
      dnf: car.dnf,
      dnfReason: car.dnfReason,
      avgLapTime,
      overtakesMade: car.overtakesMade,
      timePenaltySec: car.timePenaltySec,
    };
  });

  const maxWater = Math.max(...state.weatherForecast.map((w) => w.waterLevel));
  const weatherSummary =
    maxWater >= 55 ? 'Pluie battante / Mixte' : maxWater >= 18 ? 'Averses passagères' : 'Sec';

  const brokenRecord =
    state.category === 'F1' &&
    state.fastestLapTime !== null &&
    existingRecord !== undefined &&
    state.fastestLapTime < existingRecord.lapTime;

  return {
    round: state.circuit.round,
    circuitId: state.circuit.id,
    gpName: state.circuit.gpName,
    season: state.season,
    category: state.category,
    weatherSummary,
    fastestLapDriverId: state.fastestLapDriverId,
    fastestLapTime: state.fastestLapTime,
    results,
    lapHistory: state.lapHistory,
    qualifying: state.qualifying,
    sprintResults: state.sprintResults,
    safetyCarCount: state.safetyCarCount,
    brokenRecord,
  };
}

export type FlashDuelChoice = 'DIVE_INSIDE' | 'SWITCHBACK' | 'WAIT_DRS';

export function resolveFlashDuel(
  race: LiveRaceState,
  choice: FlashDuelChoice,
  driversMap: Map<string, Driver>
): LiveRaceState {
  const duel = race.activeFlashDuel;
  if (!duel || !race.playerDriverId) return race;

  const pDrv = driversMap.get(race.playerDriverId);
  const tDrv = driversMap.get(duel.targetDriverId);
  const hasLateBraker = race.playerTraits.includes('LATE_BRAKER');
  const skillEdge = ((pDrv?.stats.racecraft ?? 80) - (tDrv?.stats.awareness ?? 80)) * 0.012;

  const cars = race.cars.map((c) => ({ ...c }));
  const pCar = cars.find((c) => c.driverId === race.playerDriverId);
  const tCar = cars.find((c) => c.driverId === duel.targetDriverId);
  let msg = '';
  let msgType: RadioMessage['type'] = 'INFO';

  if (pCar && tCar) {
    if (choice === 'DIVE_INSIDE') {
      const successChance = Math.min(0.92, 0.56 + skillEdge + (hasLateBraker ? 0.2 : 0));
      if (Math.random() < successChance) {
        pCar.totalDistance = Math.max(pCar.totalDistance, tCar.totalDistance + 0.011);
        pCar.trackProgress = ((pCar.totalDistance % 1) + 1) % 1;
        pCar.overtakesMade += 1;
        msg = `🔥 FREINAGE DE FOLIE ! Tu plonges à l’intérieur sur ${duel.targetCode} et prends la P${duel.targetPos} !`;
        msgType = 'STRATEGY';
      } else {
        pCar.frontWingDamage = Math.min(100, pCar.frontWingDamage + 40);
        pCar.totalDistance = Math.max(0, pCar.totalDistance - 0.008);
        msg = `💥 Contact léger au point de corde avec ${duel.targetCode} ! Aileron avant endommagé.`;
        msgType = 'ALERT';
      }
    } else if (choice === 'SWITCHBACK') {
      const successChance = Math.min(0.88, 0.62 + skillEdge + (hasLateBraker ? 0.1 : 0));
      if (Math.random() < successChance) {
        pCar.totalDistance = Math.max(pCar.totalDistance, tCar.totalDistance + 0.008);
        pCar.trackProgress = ((pCar.totalDistance % 1) + 1) % 1;
        pCar.overtakesMade += 1;
        msg = `✨ Magnifique croisement en sortie de virage devant ${duel.targetCode} ! Dépassement chirurgical !`;
        msgType = 'STRATEGY';
      } else {
        msg = `${duel.targetCode} couvre bien la sortie, tu restes collé dans ses échappements !`;
      }
    } else {
      pCar.ersPct = Math.min(100, pCar.ersPct + 14);
      msg = `⚡ Patience payante : +14% batterie ERS rechargée pour attaquer ${duel.targetCode} en zone DRS !`;
    }
  }

  return {
    ...race,
    cars,
    activeFlashDuel: null,
    radioLog: [
      {
        id: `rad-duel-${Date.now()}`,
        lap: duel.lap,
        sender: 'DUEL FLASH',
        text: msg,
        type: msgType,
      },
      ...race.radioLog,
    ].slice(0, 45),
  };
}

export function resolveTeamOrderPrompt(
  race: LiveRaceState,
  obey: boolean
): LiveRaceState {
  const prompt = race.activeTeamOrderPrompt;
  if (!prompt || !race.playerDriverId) return race;

  const cars = race.cars.map((c) => ({ ...c }));
  const pCar = cars.find((c) => c.driverId === race.playerDriverId);
  const tmCar = cars.find((c) => c.driverId === prompt.teammateId);

  let text = '';
  if (pCar && tmCar) {
    if (obey) {
      const swapDist = pCar.totalDistance;
      pCar.totalDistance = tmCar.totalDistance - 0.004;
      tmCar.totalDistance = swapDist + 0.004;
      text = `« Bien reçu, je laisse passer ${prompt.teammateCode} ! » — ${prompt.engineerName} : « Merci, très pro pour l’écurie ! »`;
    } else {
      pCar.pushMode = 'PUSH';
      pCar.ersPct = Math.min(100, pCar.ersPct + 8);
      text = `🔥 MULTI-21 ! Tu refuses la consigne et gardes la place devant ${prompt.teammateCode} ! Radio tendue sur le mur des stands !`;
    }
  }

  return {
    ...race,
    cars,
    activeTeamOrderPrompt: null,
    radioLog: [
      {
        id: `rad-to-${Date.now()}`,
        lap: prompt.lap,
        sender: obey ? 'CONSIGNE RESPECTÉE' : 'CLASH RADIO (MULTI-21)',
        text,
        type: (obey ? 'INFO' : 'ALERT') as RadioMessage['type'],
      },
      ...race.radioLog,
    ].slice(0, 45),
  };
}

export type DriverRadioMessageKind = 'SWAP_REQUEST' | 'TIRES_DEAD' | 'RAIN_ALERT' | 'PUSH_WALL';

export function sendDriverLiveRadio(
  race: LiveRaceState,
  kind: DriverRadioMessageKind,
  driversMap: Map<string, Driver>,
  teamsMap: Map<string, Team>
): LiveRaceState {
  if (!race.playerDriverId || race.lastDriverRadioLap === race.leaderLap) return race;
  const pDrv = driversMap.get(race.playerDriverId);
  const pTeam = teamsMap.get(race.playerTeamId);
  const eng = pTeam?.staff.raceEngineer?.name ?? 'Ingénieur';
  const cars = race.cars.map((c) => ({ ...c }));
  const pCar = cars.find((c) => c.driverId === race.playerDriverId);
  if (!pCar || pCar.dnf) return race;

  let reply = '';
  if (kind === 'SWAP_REQUEST') {
    const tmCar = cars.find((c) => c.teamId === pCar.teamId && c.driverId !== pCar.driverId && !c.dnf);
    if (tmCar && tmCar.position < pCar.position && pCar.gapToAhead < 1.5) {
      if (pDrv?.seat === 1 || Math.random() < 0.65) {
        tmCar.teamOrder = 'SWAP';
        reply = `« Copié ! On demande à ton coéquipier de t’ouvrir la porte dès le prochain secteur. »`;
      } else {
        reply = `« Négatif pour l’instant, vous êtes libres de vous battre proprement en piste. »`;
      }
    } else {
      reply = `« Ton coéquipier n’est pas directement devant toi en piste — concentre-toi sur ton rythme ! »`;
    }
  } else if (kind === 'TIRES_DEAD') {
    pCar.pitPending = true;
    reply = `« Box, Box ! Les mécanos sortent les pneus ${TIRE_SPECS[pCar.nextCompound].label}, rentre à la fin de ce tour ! »`;
  } else if (kind === 'RAIN_ALERT') {
    if (race.currentWeather.waterLevel >= 16) {
      pCar.nextCompound = race.currentWeather.waterLevel >= 58 ? 'WET' : 'INTER';
      reply = `« Bien vu ! On prépare les ${TIRE_SPECS[pCar.nextCompound].label} aux stands, appelle le Box quand tu es prêt. »`;
    } else {
      reply = `« Radar sec pour l’instant (${race.currentWeather.waterLevel}% eau), garde tes slicks en température ! »`;
    }
  } else {
    pCar.ersPct = Math.min(100, pCar.ersPct + 5);
    reply = `« Super mentalité ${pDrv?.code ?? ''} ! On optimise le déploiement batterie (+5% ERS), continue comme ça ! »`;
  }

  return {
    ...race,
    cars,
    lastDriverRadioLap: race.leaderLap,
    radioLog: [
      {
        id: `rad-drv-${Date.now()}`,
        lap: race.leaderLap,
        sender: `RADIO ${eng.toUpperCase()}`,
        text: reply,
        type: 'STRATEGY' as const,
      },
      ...race.radioLog,
    ].slice(0, 45),
  };
}
