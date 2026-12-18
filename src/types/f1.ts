export type CareerMode = 'driver' | 'manager';
export type SeriesCategory = 'F3' | 'F2' | 'F1';

export type TireCompound = 'SOFT' | 'MEDIUM' | 'HARD' | 'INTER' | 'WET';
export type PushMode = 'CONSERVE' | 'BALANCED' | 'PUSH' | 'ATTACK';
export type ErsMode = 'HARVEST' | 'BALANCED' | 'OVERTAKE' | 'HOTLAP';
export type FuelMode = 'LEAN' | 'STANDARD' | 'RICH';
export type TeamOrder = 'FREE' | 'HOLD' | 'SWAP' | 'DEFEND' | 'UNDERCUT' | 'SAVE_TIRES';
export type WeatherCondition = 'DRY' | 'CLOUDY' | 'LIGHT_RAIN' | 'HEAVY_RAIN';
export type RaceFlag = 'GREEN' | 'YELLOW' | 'VSC' | 'SC' | 'RED' | 'CHEQUERED';

export type DriverArchetype =
  | 'QUALI_SPEC'
  | 'TIRE_WHISPERER'
  | 'RAIN_MASTER'
  | 'OVERTAKER'
  | 'BALANCED';

export interface DriverStats {
  pace: number;           // Rythme pur en course (40-99)
  qualiPace: number;      // Tour lancé / Qualifications (40-99)
  racecraft: number;      // Dépassements & défense roue contre roue (40-99)
  tireManagement: number; // Préservation thermique & usure pneus (40-99)
  consistency: number;    // Régularité & résistance aux erreurs (40-99)
  wetSkill: number;       // Maîtrise sous la pluie (40-99)
  awareness: number;      // Départs, trafic, gestion drapeaux (40-99)
  experience: number;     // Feedback setup & gestion pression (40-99)
}

export interface DriverCareerStats {
  races: number;
  wins: number;
  podiums: number;
  poles: number;
  fastestLaps: number;
  points: number;
  dnfs: number;
  bestFinish: number;
  sprintWins?: number;
  titles?: number;
}

export interface PowerUnitPool {
  iceWear: number;      // 0-100% wear (100 = dead)
  ersWear: number;      // 0-100% wear
  gearboxWear: number;  // 0-100% wear
  iceUsed: number;      // Quota FIA: 4 / saison
  ersUsed: number;      // Quota FIA: 2 / saison
  gearboxUsed: number;  // Quota FIA: 4 / saison
  pendingGridPenalty: number; // Places de pénalité pour le prochain GP
}

export interface Driver {
  id: string;
  firstName: string;
  lastName: string;
  code: string;
  number: number;
  nationality: string;
  flag: string;
  age: number;
  teamId: string | null;
  seat: 1 | 2 | null;
  stats: DriverStats;
  potential: number;
  salary: number; // $M / saison
  contractYears: number;
  morale: number; // 0-100
  reputation: number; // 0-100
  isPlayer?: boolean;
  archetype?: DriverArchetype;
  xp?: number;
  skillPoints?: number;
  careerStats: DriverCareerStats;
  puPool?: PowerUnitPool;
}

export interface CarPerformance {
  aeroLow: number;        // Appui virages lents (40-100)
  aeroHigh: number;       // Appui virages rapides (40-100)
  dragEfficiency: number; // Vitesse de pointe / traînée (40-100)
  chassis: number;        // Grip mécanique & soin pneus (40-100)
  powerUnit: number;      // Puissance moteur & ERS (40-100)
  reliability: number;    // Fiabilité mécanique (40-100)
}

export type CarDepartment = keyof CarPerformance;

export interface UpgradeProject {
  id: string;
  name: string;
  department: CarDepartment;
  cost: number; // $M
  windTunnelHours: number;
  weeksTotal: number;
  weeksRemaining: number;
  expectedGain: number;
  actualGain?: number;
  riskLevel: 'SAFE' | 'BALANCED' | 'AGGRESSIVE';
  status: 'DESIGN' | 'COMPLETED';
  startedRound: number;
}

export interface SponsorDeal {
  id: string;
  name: string;
  tier: 'TITLE' | 'MAJOR' | 'TECH';
  perRacePayout: number; // $M
  bonusCondition: string;
  bonusTargetType: 'WIN' | 'PODIUM' | 'TOP5' | 'POINTS' | 'BOTH_POINTS' | 'Q3';
  bonusPayout: number; // $M
  racesRemaining: number;
}

export interface TeamStaff {
  technicalDirector: { name: string; rating: number; salary: number };
  headOfAero: { name: string; rating: number; salary: number };
  chiefStrategist: { name: string; rating: number; salary: number };
  raceEngineer?: { name: string; nickname: string; rating: number };
  pitCrewRating: number; // 60-99
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  color: string;
  secondaryColor: string;
  engineSupplier: string;
  country: string;
  flag: string;
  isCustomMyTeam?: boolean;
  car: CarPerformance;
  budget: number; // $M trésorerie
  costCapUsed: number; // $M utilisés cette saison
  costCapLimit: number; // $M plafond budgétaire (135M)
  windTunnelHours: number; // Heures soufflerie/CFD restantes
  facilities: {
    factory: number;    // 1-5
    windTunnel: number; // 1-5
    simulator: number;  // 1-5
  };
  staff: TeamStaff;
  sponsors: SponsorDeal[];
  activeUpgrades: UpgradeProject[];
  completedUpgrades: UpgradeProject[];
  objective: {
    label: string;
    targetConstructorPos: number;
  };
  boardConfidence: number; // 0-100
}

export interface CarSetup {
  frontWing: number;  // 0-100
  rearWing: number;   // 0-100
  suspension: number; // 0-100
  rideHeight: number; // 0-100
  brakeBias: number;  // 50-65 (%)
}

export interface Circuit {
  id: string;
  round: number;
  name: string;
  gpName: string;
  country: string;
  city: string;
  flag: string;
  laps: number;
  lengthKm: number;
  baseLapSec: number;
  pitLossSec: number;
  hasSprint?: boolean;
  weights: {
    aeroLow: number;
    aeroHigh: number;
    dragEfficiency: number;
    chassis: number;
    powerUnit: number;
  };
  tireStress: number; // 1-5
  overtakingDifficulty: number; // 1-5 (5 = très dur, ex Monaco)
  fuelConsumptionPerLap: number; // kg/tour
  rainChance: number; // 0-1
  drsZones: [number, number][];
  sectorSplits: [number, number];
  idealSetup: CarSetup;
  svgPoints: [number, number][];
}

export interface TireAllocation {
  SOFT: number;   // 8 trains neufs / weekend
  MEDIUM: number; // 3 trains neufs
  HARD: number;   // 2 trains neufs
  INTER: number;  // 4 trains
  WET: number;    // 3 trains
}

export interface QualifyingResult {
  driverId: string;
  teamId: string;
  q1Time: number;
  q2Time: number | null;
  q3Time: number | null;
  bestTime: number;
  rawPosition: number;
  gridPenalty: number;
  gridPosition: number;
  eliminatedIn?: 'Q1' | 'Q2';
  sector1: number;
  sector2: number;
  sector3: number;
  compound: TireCompound;
}

export interface SprintResultEntry {
  driverId: string;
  teamId: string;
  position: number;
  gridPosition: number;
  gapToLeader: number;
  points: number;
  compound: TireCompound;
  dnf: boolean;
}

export interface StintRecord {
  compound: TireCompound;
  startLap: number;
  endLap: number;
  lapsCount: number;
}

export interface LapTelemetry {
  lap: number;
  driverId: string;
  lapTime: number;
  s1: number;
  s2: number;
  s3: number;
  position: number;
  gapToLeader: number;
  tireCompound: TireCompound;
  tireLife: number;
  fuelKg: number;
  ersPct: number;
  pitStop: boolean;
  pitDuration?: number;
  flag: RaceFlag;
  trackWater: number;
}

export interface RaceCarState {
  driverId: string;
  teamId: string;
  position: number;
  gridPosition: number;
  lap: number;
  trackProgress: number; // 0..1
  totalDistance: number;
  totalTimeSec: number;
  lastLapTime: number;
  bestLapTime: number | null;
  lastS1: number;
  lastS2: number;
  lastS3: number;
  gapToLeader: number;
  gapToAhead: number;
  compound: TireCompound;
  tireLife: number; // 100 -> 0
  tireTemp: number; // °C
  tireAge: number;
  fuelKg: number;
  ersPct: number; // 0-100
  pushMode: PushMode;
  ersMode: ErsMode;
  fuelMode: FuelMode;
  teamOrder: TeamOrder;
  pitPending: boolean;
  nextCompound: TireCompound;
  inPit: boolean;
  pitTimerSec: number;
  pitStops: number;
  stints: StintRecord[];
  drsActive: boolean;
  dnf: boolean;
  dnfReason?: string;
  finished: boolean;
  setupConfidence: number; // 50-100
  aiPlannedStops: { lap: number; compound: TireCompound }[];
  overtakesMade: number;
  usedDryCompounds: TireCompound[];
  tireSetsRemaining?: TireAllocation;
  timePenaltySec: number; // +5s / +10s FIA Stewards penalty
  underInvestigation?: boolean;
  trackLimitsWarnings?: number;
  frontWingDamage: number; // 0-100% (above 35% costs lap time & needs nose cone replacement at pit)
  grainingPct: number;     // 0-100% tire graining/blistering from overheating or cold push
  brakeTemp: number;       // °C (350-950°C, >860°C overheats braking performance)
}

export interface RadioMessage {
  id: string;
  lap: number;
  sender: string;
  driverCode?: string;
  teamColor?: string;
  text: string;
  type: 'INFO' | 'STRATEGY' | 'ALERT' | 'WEATHER' | 'INCIDENT' | 'RADIO';
}

export interface WeatherForecastPoint {
  lap: number;
  condition: WeatherCondition;
  waterLevel: number; // 0-100
  trackTemp: number; // °C
  rainIntensity: number; // 0-100
}

export interface RaceResultEntry {
  driverId: string;
  teamId: string;
  position: number;
  gridPosition: number;
  positionsGained: number;
  totalTimeSec: number;
  gapToLeader: number;
  bestLapTime: number | null;
  pitStops: number;
  stints: StintRecord[];
  points: number;
  fastestLapBonus: boolean;
  dnf: boolean;
  dnfReason?: string;
  avgLapTime: number;
  overtakesMade: number;
  timePenaltySec?: number;
}

export interface CompletedRaceSummary {
  round: number;
  circuitId: string;
  gpName: string;
  season: number;
  category: SeriesCategory;
  weatherSummary: string;
  fastestLapDriverId: string | null;
  fastestLapTime: number | null;
  results: RaceResultEntry[];
  lapHistory: LapTelemetry[];
  qualifying: QualifyingResult[];
  sprintResults?: SprintResultEntry[];
  safetyCarCount: number;
  brokenRecord?: boolean;
}

export interface ContractOffer {
  id: string;
  teamId: string;
  teamName?: string;
  targetCategory: SeriesCategory;
  salary: number;
  years: number;
  role: 'NUMBER_1' | 'EQUAL' | 'NUMBER_2';
  minExpectation: string;
  expiresRound: number;
}

export interface FinancialTransaction {
  id: string;
  round: number;
  label: string;
  amount: number; // + ou - $M
  category: 'SPONSOR' | 'PRIZE' | 'RD' | 'SALARY' | 'FACILITY' | 'MEDIA';
}

export interface PracticeFeedback {
  setupConfidence: number; // 0-100
  frontWingHint: 'LOW' | 'OPTIMAL' | 'HIGH';
  rearWingHint: 'LOW' | 'OPTIMAL' | 'HIGH';
  suspensionHint: 'LOW' | 'OPTIMAL' | 'HIGH';
  rideHeightHint: 'LOW' | 'OPTIMAL' | 'HIGH';
  brakeBiasHint: 'LOW' | 'OPTIMAL' | 'HIGH';
  softDegPerLap: number;
  mediumDegPerLap: number;
  hardDegPerLap: number;
  estimatedRacePace: number;
  sessionsCompleted: number;
}

// === MEDIA, INTERVIEWS & PADDOCK RELATIONS ===
export interface MediaOption {
  id: string;
  tone: 'TEAM' | 'CONFIDENT' | 'TECHNICAL' | 'SPONSOR' | 'HUMOR';
  toneLabel: string;
  text: string;
  effectsSummary: string;
  effects: {
    fanHype?: number;
    teamTrust?: number;
    engineerRelation?: number;
    teammateRelation?: number;
    sponsorRating?: number;
    reputation?: number;
    budgetDelta?: number;       // $M (Manager team budget)
    personalCashDelta?: number; // $M (Personal bank account)
    xpDelta?: number;           // XP (Driver)
  };
  headlineQuote: string;
}

export interface MediaInterview {
  id: string;
  outlet: string;
  journalist: string;
  round: number;
  contextBadge: string;
  question: string;
  options: MediaOption[];
  followUp?: {
    contextBadge: string;
    question: string;
    options: MediaOption[];
  };
  answeredOptionId?: string;
}

export interface PaddockRumor {
  id: string;
  round: number;
  source: string;
  severity: 'HOT' | 'TRANSFER' | 'TECH' | 'DRAMA' | 'LIFESTYLE';
  headline: string;
  details: string;
  responded?: boolean;
  responseOptions: {
    id: string;
    label: string;
    quote: string;
    effectsSummary: string;
    effects: {
      fanHype?: number;
      teamTrust?: number;
      engineerRelation?: number;
      teammateRelation?: number;
      sponsorRating?: number;
      reputation?: number;
      budgetDelta?: number;
      personalCashDelta?: number;
      xpDelta?: number;
    };
  }[];
}

export interface SponsorMarketOffer {
  id: string;
  name: string;
  sector: string;
  tier: 'TITLE' | 'MAJOR' | 'TECH';
  minFanHype: number;
  perRacePayout: number;
  bonusCondition: string;
  bonusTargetType: 'WIN' | 'PODIUM' | 'TOP5' | 'POINTS' | 'BOTH_POINTS' | 'Q3';
  bonusPayout: number;
  durationRaces: number;
}

export interface PersonalSponsor {
  id: string;
  brand: string;
  sector: string;
  minReputation: number;
  minFanHype: number;
  xpBonusPerRace: number;
  reputationPerRace: number;
  signingBonusLabel: string;
  active?: boolean;
}

export interface PressArticle {
  id: string;
  round: number;
  season: number;
  outlet: string;
  tag: 'UNE' | 'ANALYSE' | 'MERCATO' | 'INTERVIEW' | 'TECHNIQUE' | 'SPRINT' | 'LIFESTYLE';
  headline: string;
  lead: string;
  quote?: string;
}

export interface PaddockRelations {
  fanHype: number;           // 0-100 (Popularité / Médias)
  teamTrust: number;         // 0-100 (Confiance Direction / Ingénieurs)
  engineerRelation: number;  // 0-100 (Complicité avec ton Ingénieur de Course)
  teammateRelation: number;  // 0-100 (Harmonie vs Rivalité interne)
  sponsorRating: number;     // 0-100 (Satisfaction Partenaires)
  rivalDriverId?: string;    // Rival principal en piste
  rivalTension: number;      // 0-100 (Intensité de la rivalité)
}

export interface CircuitRecord {
  circuitId: string;
  lapTime: number;
  driverName: string;
  teamName: string;
  season: number;
  category: SeriesCategory;
}

export interface SeasonArchive {
  season: number;
  category: SeriesCategory;
  wdcChampion: { name: string; team: string; points: number };
  wccChampion: { name: string; color: string; points: number };
  playerSummary: string;
  playerRank: number;
  playerPoints: number;
}

export interface RetiredLegendRecord {
  id: string;
  name: string;
  flag: string;
  lastTeam: string;
  retiredSeason: number;
  age: number;
  wins: number;
  podiums: number;
  titles: number;
}

export type FormStreakStatus = 'ON_FIRE' | 'NEUTRAL' | 'COLD';

export interface PreSeasonTestState {
  season: number;
  day: number; // 1..3 (4 = completed)
  completed: boolean;
  aeroGain: number;
  reliabilityGain: number;
  chassisGain: number;
  log: string[];
}

export interface RoundPointsSnapshot {
  round: number;
  gpShort: string;
  driverPoints: Record<string, number>;
  constructorPoints: Record<string, number>;
}

export interface PaddockEventOption {
  id: string;
  label: string;
  description: string;
  effectsSummary: string;
  effects: {
    budgetDelta?: number;
    personalCashDelta?: number;
    xpDelta?: number;
    fanHype?: number;
    teamTrust?: number;
    engineerRelation?: number;
    teammateRelation?: number;
    sponsorRating?: number;
    carDept?: CarDepartment;
    carDelta?: number;
    driverStat?: keyof DriverStats;
    driverStatDelta?: number;
    pitCrewDelta?: number;
    headAeroDelta?: number;
    reputationDelta?: number;
  };
}

export interface PaddockEvent {
  id: string;
  round: number;
  category: 'FIA' | 'SPONSOR' | 'TECH' | 'DRIVER' | 'DRAMA' | 'LIFESTYLE';
  title: string;
  body: string;
  options: PaddockEventOption[];
}

// === PERSONAL WEALTH, LIFESTYLE & INVESTMENTS ===
export type LifestyleCategory = 'PERFORMANCE' | 'LUXURY';

export interface LifestyleItem {
  id: string;
  name: string;
  category: LifestyleCategory;
  icon: string;
  cost: number;           // $M
  upkeepPerRace: number;  // $M per GP (0 for one-off or self-sustaining)
  prestige: number;       // Adds to Lifestyle Prestige score
  description: string;
  perksSummary: string;
  immediateEffects: {
    fanHype?: number;
    sponsorRating?: number;
    engineerRelation?: number;
    teamTrust?: number;
    teammateRelation?: number;
    reputation?: number;
    driverStat?: keyof DriverStats;
    driverStatDelta?: number;
  };
  perRaceEffects?: {
    xpBonus?: number;
    fanHype?: number;
    sponsorRating?: number;
    engineerRelation?: number;
  };
}

export interface InvestmentAsset {
  id: string;
  name: string;
  sector: string;
  icon: string;
  basePrice: number;        // $M per stake / share
  baseDividendPerRace: number; // $M passive return per GP per stake
  volatility: number;       // 0.03 (stable) .. 0.22 (high risk/reward)
  scalesWithHype?: boolean; // Extra dividend if fanHype >= 70
  scalesWithPodium?: boolean; // Bonus payout on race podium
  prestige: number;
  maxStakes: number;
  riskLabel: 'Faible' | 'Modéré' | 'Dynamique';
  description: string;
}

export interface OwnedInvestment {
  assetId: string;
  stakes: number;
  avgPurchasePrice: number; // $M per stake
  currentPrice: number;     // $M per stake (fluctuates every GP)
  lastChangePct: number;    // e.g. +6.4 or -3.2
  totalDividendsEarned: number;
}

export interface PersonalTransaction {
  id: string;
  round: number;
  season: number;
  label: string;
  amount: number; // + or - $M
  category: 'SALARY' | 'BONUS' | 'INVESTMENT' | 'DIVIDEND' | 'LIFESTYLE' | 'PERK';
}

export type DriverRelationshipStatus =
  | 'SINGLE_FOCUS'
  | 'PADDOCK_STAR'
  | 'ENGINEER_PARTNER'
  | 'ENTREPRENEUR';

export type DriverResidenceCity =
  | 'MONACO'
  | 'DUBAI'
  | 'LONDON'
  | 'COMO'
  | 'GENEVA'
  | 'TOKYO';

export type DriverHobbyId =
  | 'PADEL'
  | 'SIMRACING'
  | 'FASHION'
  | 'TRIATHLON'
  | 'CHARITY';

export type DriverPetId =
  | 'NONE'
  | 'BULLDOG'
  | 'SHIBA'
  | 'GOLDEN'
  | 'HORSE';

export type DriverStyleId =
  | 'MINIMAL'
  | 'LUXURY_WATCH'
  | 'STREETWEAR'
  | 'VINTAGE_ICON';

export interface DriverPersonalLife {
  relationship: DriverRelationshipStatus;
  partnerName?: string;
  residence: DriverResidenceCity;
  hobby: DriverHobbyId;
  pet?: DriverPetId;
  petName?: string;
  style?: DriverStyleId;
  lastSocialActivityRound: number;
}

export interface PersonalFinances {
  cash: number;                      // $M available personal bank account
  annualPersonalSalary: number;      // $M / season (Manager salary or synced with Driver salary)
  ownedLifestyleIds: string[];       // Bought Performance & Luxury items
  investments: OwnedInvestment[];    // Active business & financial holdings
  prestige: number;                  // Cumulative lifestyle prestige
  totalEarned: number;               // Lifetime career personal earnings ($M)
  lastPerkActionRound: number;       // Limits repeatable Paddock Gift action to 1x/GP
  personalLife?: DriverPersonalLife; // Driver's personal life choices (couple, city, hobby)
  transactions: PersonalTransaction[];
}

export interface WeekendFormBuff {
  setupBonusPct: number;   // Bonus setup confidence % for next GP
  paceBonusSec: number;    // Negative seconds = faster (e.g. -0.08s/lap)
  startBonus: number;      // Better launch / opening lap
  label: string;
}

export type HelmetPattern = 'STRIPES' | 'CHEVRON' | 'HALO' | 'FLAME' | 'CARBON_WING' | 'APEX_STAR';

export interface HelmetConfig {
  primary: string;
  secondary: string;
  accent: string;
  pattern: HelmetPattern;
}

export type LiveryPattern = 'MODERN' | 'RACING_STRIPE' | 'CARBON_STEALTH' | 'RETRO_CHEVRON';

export interface CarLiveryConfig {
  primary: string;
  secondary: string;
  accent: string;
  pattern: LiveryPattern;
  specialEditionName?: string | null;
  specialEditionRound?: number | null;
}

export type AiDifficulty = 'STANDARD' | 'PRO' | 'LEGEND';
export type RaceChaosMode = 'REALISTIC' | 'CHAOS';
export type SaveSlotId = 'slot-1' | 'slot-2' | 'slot-3';

export interface TrophyRecord {
  id: string;
  season: number;
  round: number;
  gpName: string;
  category: SeriesCategory;
  type: 'WIN' | 'PODIUM' | 'POLE' | 'RECORD' | 'TITLE';
  detail: string;
}

export interface JuniorTeamDriver {
  id: string;
  name: string;
  flag: string;
  age: number;
  rating: number;
  points: number;
}

export interface JuniorTeamState {
  name: string;
  color: string;
  category: 'F3' | 'F2';
  level: number; // 1..5
  drivers: JuniorTeamDriver[];
  teamPoints: number;
  standingsPos: number;
  totalProfit: number; // $M cumulative personal profit earned
  lastRaceSummary: string;
}

export interface ContractClause {
  winBonus: number;          // $M personal bonus on GP win
  podiumBonus: number;       // $M personal bonus on podium
  exitMinTeamRank: number;   // Free exit if team finishes below this WCC rank
  midSeasonTargetPts: number;// Board expects >= these points by mid-season
  midSeasonChecked?: boolean;
}

export interface RivalPressConference {
  id: string;
  round: number;
  gpName: string;
  outlet: string;
  rivalDriverId: string;
  rivalName: string;
  rivalTeam: string;
  rivalColor: string;
  rivalQuote: string;
  options: MediaOption[];
}

export type RaceTacticalPlan = 'UNDERCUT' | 'OVERCUT' | 'ONE_STOP_ECO';

// === DRIVER DEEP-MODE TYPES (v10) ===
export type DriverTraitId =
  | 'RAIN_MASTER'
  | 'TIRE_WHISPERER'
  | 'MR_SATURDAY'
  | 'LATE_BRAKER'
  | 'SC_ICE';

export interface DriverAgentOption {
  id: string;
  name: string;
  tier: 'ROOKIE' | 'PRO' | 'SUPER';
  signCost: number; // $M personal cash
  description: string;
  perks: string;
  probeSuccessBonus: number;
}

// === MANAGER DEEP-MODE TYPES (v10) ===
export type SparePartType = 'frontWings' | 'floors' | 'suspensions';

export interface SparePartsInventory {
  frontWings: number;
  floors: number;
  suspensions: number;
  pendingPrototype: {
    id: string;
    dept: CarDepartment;
    label: string;
    gain: number;
  } | null;
  priorityDriverId: string | null;
}

export type FiaRuleKey =
  | 'POINTS_TOP12'
  | 'FL_2PTS'
  | 'COST_CAP_PLUS'
  | 'ENGINE_FREEZE'
  | 'SPRINT_EXPANSION';

export interface FiaCommissionVote {
  id: string;
  round: number;
  season: number;
  title: string;
  description: string;
  options: {
    id: string;
    label: string;
    ruleKey: FiaRuleKey | 'STATUS_QUO';
    summary: string;
  }[];
}

export type StaffRoleKey = 'technicalDirector' | 'headOfAero' | 'chiefStrategist' | 'raceEngineer';

export interface StaffMarketCandidate {
  id: string;
  name: string;
  role: StaffRoleKey;
  roleLabel: string;
  rating: number;
  salary: number; // $M/yr
  buyoutFee: number; // $M
  gardeningRounds: number; // GPs before arrival
  originTeam: string;
}

export interface PendingStaffArrival {
  candidate: StaffMarketCandidate;
  arrivesAtRound: number;
  arrivesAtSeason: number;
}

export interface ScoutedProspect {
  id: string;
  name: string;
  flag: string;
  age: number;
  series: 'F3' | 'F2';
  currentOvr: number;
  truePotential: number;
  scoutedLevel: 0 | 1 | 2; // 0 = ??, 1 = range, 2 = exact!
  signingCost: number; // $M
  signed?: boolean;
}

export interface EngineSupplierOption {
  id: 'Ferrari' | 'Mercedes' | 'Honda' | 'RBPT Ford' | 'Audi';
  label: string;
  powerUnit: number;
  reliability: number;
  annualFee: number; // $M
  description: string;
}

export type TeamPriorityPolicy = 'EQUAL' | 'SEAT1' | 'SEAT2';
export type DriverTrainingFocus = 'pace' | 'qualiPace' | 'tireManagement' | 'racecraft' | 'consistency';

export interface RivalryState {
  rivalDriverId: string;
  playerWins: number;
  rivalWins: number;
  tension: number; // 0-100
  objectiveText: string;
}

export interface RegulationChange {
  seasonTarget: number;
  title: string;
  description: string;
  affectedDepts: CarDepartment[];
  severity: 'MINOR' | 'MAJOR';
}

export interface SocialPost {
  id: string;
  round: number;
  authorName: string;
  handle: string;
  verified: boolean;
  avatarColor: string;
  tag: 'PILOTE' | 'FAN' | 'MEME' | 'MEDIA' | 'VOUS';
  content: string;
  likes: number;
  reposts: number;
  reply?: { handle: string; text: string };
}

export interface CareerState {
  id: string;
  mode: CareerMode;
  category: SeriesCategory;
  season: number;
  currentRound: number; // 1..calendar.length
  calendarCircuitIds: string[]; // 16 in F1, 8 in F2, 6 in F3
  playerDriverId: string | null;
  playerTeamId: string;
  managerName: string;
  teams: Team[];
  drivers: Driver[];
  academyDriverIds: string[]; // Manager youth academy (up to 2 prospects)
  completedRaces: CompletedRaceSummary[];
  driverStandings: Record<string, number>;
  constructorStandings: Record<string, number>;
  pointsProgression: RoundPointsSnapshot[];
  circuitRecords: Record<string, CircuitRecord>;
  seasonHistory: SeasonArchive[];
  transactions: FinancialTransaction[];
  contractOffers: ContractOffer[];
  newsFeed: { id: string; round: number; title: string; body: string; tag: string }[];
  pressArticles: PressArticle[];
  socialPosts: SocialPost[];
  lastSocialPostRound?: number;
  rumors: PaddockRumor[];
  sponsorMarket: SponsorMarketOffer[];
  personalSponsors: PersonalSponsor[];
  pendingInterview: MediaInterview | null;
  pendingEvent: PaddockEvent | null;
  rivalry: RivalryState | null;
  upcomingRegulation: RegulationChange | null;
  nextSeasonRegPrep: number; // 0-100 preparation invested by Manager
  lastTrainingRound?: number; // Legacy field
  trainedDrillsThisRound: string[]; // Tracks each drill rewarded this GP (up to 3/GP!)
  recentMediaPromptIds: string[]; // Anti-repeat history for interviews, rumors & events
  personalFinances: PersonalFinances;
  // v9 Balancing, Energy, Agenda, Helmet, Trophies, Junior Team, Clauses & Rival Face-Off
  energy: number; // 0-100% mental & physical form (<40% gives fatigue penalty!)
  weeklyActionsRemaining: number; // 2 inter-GP agenda slots per week
  weeklyActionsDone: string[];
  weekendFormBuff: WeekendFormBuff | null;
  helmetConfig: HelmetConfig;
  trophies: TrophyRecord[];
  juniorTeam: JuniorTeamState | null;
  contractClause: ContractClause | null;
  rivalPressConference: RivalPressConference | null;
  selectedTacticalPlan: RaceTacticalPlan;
  lastDecaySummary: string[];
  // v10 Driver Deep-Mode fields
  unlockedTraits: DriverTraitId[];
  activeAgentId: string | null;
  lastAgentActionRound: number;
  driverRdPreference: CarDepartment | null;
  // v10 Manager Deep-Mode fields
  spareParts: SparePartsInventory;
  activeFiaRules: FiaRuleKey[];
  pendingFiaVote: FiaCommissionVote | null;
  lastFiaProtestRound: number;
  staffMarket: StaffMarketCandidate[];
  pendingStaffArrivals: PendingStaffArrival[];
  scoutedProspects: ScoutedProspect[];
  engineContractRacesLeft: number;
  // v14.2 Manager Boardroom Expansion
  teamPriorityPolicy?: TeamPriorityPolicy;
  driverTrainingFocus?: Record<string, DriverTrainingFocus>;
  lastMoraleBonusRound?: number;
  emergencyLoanTakenSeason?: number;
  rookieFp1DoneThisSeason?: number;
  lastRookieFp1Round?: number;
  // v12 Momentum, Pre-Season Testing, Retirements & All-Time Dynasty
  recentFinishes: number[];
  formStreak: FormStreakStatus;
  preSeasonTest: PreSeasonTestState;
  retiredLegends: RetiredLegendRecord[];
  formerDriverName?: string;
  // v13 Livery Studio, Save Slots, AI Difficulty & Chaos Mode
  saveSlotId: SaveSlotId;
  aiDifficulty: AiDifficulty;
  chaosMode: RaceChaosMode;
  liveryConfig: CarLiveryConfig;
  relations: PaddockRelations;
  seasonFinished: boolean;
  // Weekend state persisted across steps
  weekendPhase: 'HUB' | 'PRACTICE' | 'SPRINT' | 'QUALIFYING' | 'RACE' | 'POST_RACE';
  parcFermeLocked: boolean;
  brokeParcFerme: boolean;
  weekendTireAllocation: Record<string, TireAllocation>;
  currentSetup: CarSetup;
  currentPractice: PracticeFeedback | null;
  currentSprintResults: SprintResultEntry[] | null;
  currentQualifying: QualifyingResult[] | null;
  lastCompletedRace: CompletedRaceSummary | null;
}
