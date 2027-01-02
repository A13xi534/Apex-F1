import { CIRCUITS } from '../data/circuits';
import { getMythicCircuitBonus } from '../data/achievementsCatalog';
import { ARCHETYPE_PRESETS, DEPARTMENT_INFO, getCarOverall, getDriverOverall } from '../data/constants';
import { simulateQualifyingSession, simulateSprintSession } from './practiceQualiEngine';
import {
  buildRaceSummary,
  generateWeatherForecast,
  initLiveRaceState,
  resumeFromRedFlag,
  stepLiveRace,
} from './raceEngine';
import {
  CATEGORY_CALENDARS,
  CATEGORY_META,
  createFeederTeamsAndDrivers,
  createFreshPuPool,
  createInitialCircuitRecords,
  createWeekendTireAllocation,
  F1_SEASON_PRESETS,
  MY_TEAM_ENGINE_SUPPLIERS,
  PU_QUOTAS,
} from '../data/feederSeries';
import {
  createFiaCommissionVote,
  createInitialScoutedProspects,
  createInitialStaffMarket,
  DRIVER_TRAITS,
  ENGINE_SUPPLIER_OPTIONS,
  PERSONAL_AGENTS,
} from '../data/careerDeepData';
import {
  INVESTMENT_ASSETS,
  LIFESTYLE_ITEMS,
  PERSONAL_PERK_ACTIONS,
  PET_OPTIONS,
  RELATIONSHIP_OPTIONS,
  RESIDENCE_OPTIONS,
  STYLE_OPTIONS,
} from '../data/lifestyleCatalog';
import { createInitialDrivers, createInitialTeams } from '../data/teamsAndDrivers';
import {
  AiDifficulty,
  CarDepartment,
  CarLiveryConfig,
  CareerMode,
  CareerState,
  Circuit,
  CompletedRaceSummary,
  ContractClause,
  ContractOffer,
  Driver,
  DriverArchetype,
  DriverHobbyId,
  DriverPersonalLife,
  DriverPetId,
  DriverRelationshipStatus,
  DriverResidenceCity,
  DriverStats,
  DriverStyleId,
  DriverTrainingFocus,
  DriverTraitId,
  EngineSupplierOption,
  FiaRuleKey,
  FinancialTransaction,
  FormStreakStatus,
  TeamPriorityPolicy,
  HelmetConfig,
  JuniorTeamState,
  PersonalFinances,
  PersonalTransaction,
  PreSeasonTestState,
  PressArticle,
  RaceChaosMode,
  RaceTacticalPlan,
  RetiredLegendRecord,
  SaveSlotId,
  SeasonArchive,
  SeriesCategory,
  SparePartType,
  SprintResultEntry,
  Team,
  TireAllocation,
  TrophyRecord,
  UpgradeProject,
  WeekendFormBuff,
} from '../types/f1';
import { createInitialRivalry, generatePaddockEvent, generateUpcomingRegulation } from './eventsEngine';
import {
  createInitialSocialPosts,
  createPersonalSponsorCatalog,
  createSponsorMarketOffers,
  generatePaddockRumor,
  generatePostRaceInterview,
  generatePostRacePressArticles,
  generatePostRaceSocialPosts,
  generateRivalFaceOffConference,
} from './mediaEngine';

const STORAGE_KEY = 'apex_f1_career_save_v1';
const SLOT_KEYS: Record<SaveSlotId, string> = {
  'slot-1': 'apex_f1_career_slot_1',
  'slot-2': 'apex_f1_career_slot_2',
  'slot-3': 'apex_f1_career_slot_3',
};

export function createDefaultLivery(primary = '#E10600', secondary = '#0F172A'): CarLiveryConfig {
  return {
    primary,
    secondary,
    accent: '#FACC15',
    pattern: 'MODERN',
    specialEditionName: null,
    specialEditionRound: null,
  };
}

export function getSkillPointCost(currentStatValue: number): number {
  if (currentStatValue >= 92) return 3;
  if (currentStatValue >= 85) return 2;
  return 1;
}

export function createDefaultContractClause(
  category: SeriesCategory,
  carRating: number
): ContractClause {
  const scale = category === 'F1' ? 1 : category === 'F2' ? 0.35 : 0.15;
  const isTopCar = carRating >= 88;
  return {
    winBonus: +(0.45 * scale).toFixed(2),
    podiumBonus: +(0.22 * scale).toFixed(2),
    exitMinTeamRank: isTopCar ? 4 : 7,
    midSeasonTargetPts: isTopCar ? (category === 'F1' ? 55 : 30) : category === 'F1' ? 14 : 12,
  };
}

export function createDefaultHelmet(teamColor = '#E10600'): HelmetConfig {
  return {
    primary: teamColor,
    secondary: '#0F172A',
    accent: '#FACC15',
    pattern: 'STRIPES',
  };
}

export function createInitialPreSeasonTest(season: number): PreSeasonTestState {
  return {
    season,
    day: 1,
    completed: false,
    aeroGain: 0,
    reliabilityGain: 0,
    chassisGain: 0,
    log: [],
  };
}

export function createInitialPersonalFinances(
  mode: CareerMode,
  category: SeriesCategory,
  annualSalary: number
): PersonalFinances {
  const startingCash =
    mode === 'manager'
      ? 4.2
      : category === 'F3'
      ? 0.55
      : category === 'F2'
      ? 1.35
      : 3.4;

  return {
    cash: startingCash,
    annualPersonalSalary: annualSalary,
    ownedLifestyleIds: [],
    investments: [],
    prestige: mode === 'manager' ? 12 : category === 'F1' ? 10 : 4,
    totalEarned: startingCash,
    lastPerkActionRound: 0,
    personalLife: {
      relationship: 'SINGLE_FOCUS',
      residence: 'LONDON',
      hobby: 'SIMRACING',
      pet: 'NONE',
      style: 'MINIMAL',
      lastSocialActivityRound: 0,
    },
    transactions: [
      {
        id: 'ptx-init',
        round: 1,
        season: 2026,
        label: 'Épargne personnelle initiale & prime à la signature',
        amount: startingCash,
        category: 'SALARY',
      },
    ],
  };
}

export function saveCareer(state: CareerState): void {
  try {
    const slotKey = SLOT_KEYS[state.saveSlotId ?? 'slot-1'] ?? SLOT_KEYS['slot-1'];
    const json = JSON.stringify(state);
    localStorage.setItem(slotKey, json);
    if ((state.saveSlotId ?? 'slot-1') === 'slot-1') {
      localStorage.setItem(STORAGE_KEY, json);
    }
  } catch (e) {
    console.warn('Could not save career to localStorage', e);
  }
}

export function deleteSaveSlot(slotId: SaveSlotId): void {
  try {
    localStorage.removeItem(SLOT_KEYS[slotId]);
    if (slotId === 'slot-1') localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function hydrateCareer(parsed: Partial<CareerState>, slotId: SaveSlotId): CareerState {
  const category: SeriesCategory = parsed.category ?? 'F1';
  const myTeamObj = (parsed.teams ?? []).find((t) => t.id === parsed.playerTeamId);
  return {
    ...(parsed as CareerState),
    saveSlotId: parsed.saveSlotId ?? slotId,
    aiDifficulty: parsed.aiDifficulty ?? 'PRO',
    chaosMode: parsed.chaosMode ?? 'REALISTIC',
    liveryConfig:
      parsed.liveryConfig ??
      createDefaultLivery(myTeamObj?.color ?? '#E10600', myTeamObj?.secondaryColor ?? '#0F172A'),
    category,
    calendarCircuitIds: parsed.calendarCircuitIds ?? CATEGORY_CALENDARS[category],
    pointsProgression: parsed.pointsProgression ?? [],
    circuitRecords: parsed.circuitRecords ?? createInitialCircuitRecords(),
    seasonHistory: parsed.seasonHistory ?? [],
    pressArticles: parsed.pressArticles ?? [],
    socialPosts: parsed.socialPosts ?? createInitialSocialPosts('F1', parsed.managerName ?? 'Pilote', parsed.season ?? 2026),
    rumors: parsed.rumors ?? [],
    sponsorMarket: parsed.sponsorMarket ?? createSponsorMarketOffers(),
    personalSponsors: parsed.personalSponsors ?? createPersonalSponsorCatalog(),
    pendingInterview: parsed.pendingInterview ?? null,
    pendingEvent: parsed.pendingEvent ?? null,
    academyDriverIds: parsed.academyDriverIds ?? [],
    rivalry:
      parsed.rivalry ??
      createInitialRivalry({
        mode: parsed.mode ?? 'driver',
        drivers: parsed.drivers ?? [],
        teams: parsed.teams ?? [],
        playerTeamId: parsed.playerTeamId ?? '',
        playerDriverId: parsed.playerDriverId ?? null,
      }),
    upcomingRegulation: parsed.upcomingRegulation ?? generateUpcomingRegulation((parsed.season ?? 2026) + 1),
    nextSeasonRegPrep: parsed.nextSeasonRegPrep ?? 0,
    trainedDrillsThisRound: parsed.trainedDrillsThisRound ?? [],
    recentMediaPromptIds: parsed.recentMediaPromptIds ?? [],
    personalFinances: {
      ...(parsed.personalFinances ??
        createInitialPersonalFinances(
          parsed.mode ?? 'driver',
          category,
          parsed.mode === 'manager' ? 4.8 : category === 'F1' ? 3.5 : category === 'F2' ? 0.6 : 0.15
        )),
      personalLife: parsed.personalFinances?.personalLife ?? {
        relationship: 'SINGLE_FOCUS',
        residence: 'LONDON',
        hobby: 'SIMRACING',
        lastSocialActivityRound: 0,
      },
    },
    energy: parsed.energy ?? 84,
    weeklyActionsRemaining: parsed.weeklyActionsRemaining ?? 2,
    weeklyActionsDone: parsed.weeklyActionsDone ?? [],
    weekendFormBuff: parsed.weekendFormBuff ?? null,
    helmetConfig: parsed.helmetConfig ?? createDefaultHelmet(myTeamObj?.color ?? '#E10600'),
    trophies: parsed.trophies ?? [],
    juniorTeam: parsed.juniorTeam ?? null,
    contractClause: parsed.contractClause ?? createDefaultContractClause(category, 84),
    rivalPressConference: parsed.rivalPressConference ?? null,
    selectedTacticalPlan: parsed.selectedTacticalPlan ?? 'UNDERCUT',
    lastDecaySummary: parsed.lastDecaySummary ?? [],
    unlockedTraits: parsed.unlockedTraits ?? [],
    activeAgentId: parsed.activeAgentId ?? null,
    lastAgentActionRound: parsed.lastAgentActionRound ?? 0,
    driverRdPreference: parsed.driverRdPreference ?? null,
    spareParts: parsed.spareParts ?? {
      frontWings: 3,
      floors: 2,
      suspensions: 2,
      pendingPrototype: null,
      priorityDriverId: null,
    },
    activeFiaRules: parsed.activeFiaRules ?? [],
    pendingFiaVote:
      parsed.pendingFiaVote !== undefined
        ? parsed.pendingFiaVote
        : parsed.mode === 'manager'
        ? createFiaCommissionVote(parsed.season ?? 2026, parsed.currentRound ?? 1)
        : null,
    lastFiaProtestRound: parsed.lastFiaProtestRound ?? 0,
    staffMarket: parsed.staffMarket ?? createInitialStaffMarket(),
    pendingStaffArrivals: parsed.pendingStaffArrivals ?? [],
    scoutedProspects: parsed.scoutedProspects ?? createInitialScoutedProspects(),
    engineContractRacesLeft: parsed.engineContractRacesLeft ?? 12,
    recentFinishes: parsed.recentFinishes ?? [],
    formStreak: parsed.formStreak ?? 'NEUTRAL',
    preSeasonTest: parsed.preSeasonTest ?? createInitialPreSeasonTest(parsed.season ?? 2026),
    retiredLegends: parsed.retiredLegends ?? [],
    relations: {
      fanHype: parsed.relations?.fanHype ?? 62,
      teamTrust: parsed.relations?.teamTrust ?? 75,
      engineerRelation: parsed.relations?.engineerRelation ?? 72,
      teammateRelation: parsed.relations?.teammateRelation ?? 72,
      sponsorRating: parsed.relations?.sponsorRating ?? 70,
      rivalTension: parsed.relations?.rivalTension ?? 35,
    },
    parcFermeLocked: parsed.parcFermeLocked ?? false,
    brokeParcFerme: parsed.brokeParcFerme ?? false,
    weekendTireAllocation: parsed.weekendTireAllocation ?? {},
    currentSprintResults: parsed.currentSprintResults ?? null,
    drivers: (parsed.drivers ?? []).map((d) => ({
      ...d,
      puPool: d.puPool ?? createFreshPuPool(),
    })),
  };
}

export function loadCareerFromSlot(slotId: SaveSlotId): CareerState | null {
  try {
    let raw = localStorage.getItem(SLOT_KEYS[slotId]);
    if (!raw && slotId === 'slot-1') {
      raw = localStorage.getItem(STORAGE_KEY);
    }
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CareerState>;
    return hydrateCareer(parsed, slotId);
  } catch {
    return null;
  }
}

export function loadAllSaveSlots(): Record<SaveSlotId, CareerState | null> {
  return {
    'slot-1': loadCareerFromSlot('slot-1'),
    'slot-2': loadCareerFromSlot('slot-2'),
    'slot-3': loadCareerFromSlot('slot-3'),
  };
}

export function loadCareer(): CareerState | null {
  return loadCareerFromSlot('slot-1') ?? loadCareerFromSlot('slot-2') ?? loadCareerFromSlot('slot-3');
}

export function clearCareerSave(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function getCalendarCircuits(state: CareerState): Circuit[] {
  return state.calendarCircuitIds.map((id, idx) => {
    const base = CIRCUITS.find((c) => c.id === id) ?? CIRCUITS[0];
    const meta = CATEGORY_META[state.category];
    if (state.category === 'F1') return { ...base, round: idx + 1 };
    return {
      ...base,
      round: idx + 1,
      laps: Math.max(18, Math.round(base.laps * meta.lapCountScale)),
      baseLapSec: +(base.baseLapSec + meta.lapPaceOffsetSec).toFixed(2),
      hasSprint: false,
    };
  });
}

export function buildWeekendTireMap(drivers: Driver[], isSprint: boolean): Record<string, TireAllocation> {
  const map: Record<string, TireAllocation> = {};
  drivers
    .filter((d) => d.teamId !== null)
    .forEach((d) => {
      map[d.id] = createWeekendTireAllocation(isSprint);
    });
  return map;
}

export function createNewDriverCareer(params: {
  firstName: string;
  lastName: string;
  code: string;
  number: number;
  nationality: string;
  flag: string;
  archetype: DriverArchetype;
  category: SeriesCategory;
  teamId: string;
  teammateDriverId?: string;
  seasonLength?: 10 | 16 | 24;
  saveSlotId?: SaveSlotId;
  aiDifficulty?: AiDifficulty;
  chaosMode?: RaceChaosMode;
}): CareerState {
  const category = params.category;
  let teams: Team[];
  let drivers: Driver[];

  if (category === 'F1') {
    teams = createInitialTeams();
    drivers = createInitialDrivers();
  } else {
    const feeder = createFeederTeamsAndDrivers(category);
    teams = feeder.teams;
    drivers = feeder.drivers;
  }

  const preset = ARCHETYPE_PRESETS[params.archetype];
  const statOffset = category === 'F3' ? -7 : category === 'F2' ? -3 : 0;
  const scaledStats: DriverStats = {
    pace: Math.max(55, preset.stats.pace + statOffset),
    qualiPace: Math.max(55, preset.stats.qualiPace + statOffset),
    racecraft: Math.max(55, preset.stats.racecraft + statOffset),
    tireManagement: Math.max(55, preset.stats.tireManagement + statOffset),
    consistency: Math.max(55, preset.stats.consistency + statOffset),
    wetSkill: Math.max(55, preset.stats.wetSkill + statOffset),
    awareness: Math.max(55, preset.stats.awareness + statOffset),
    experience: Math.max(50, preset.stats.experience + statOffset - (category === 'F3' ? 4 : 0)),
  };

  const chosenTeam = teams.find((t) => t.id === params.teamId) ?? teams[0];
  const seat1 = drivers.find((d) => d.teamId === chosenTeam.id && d.seat === 1);
  const seat2 = drivers.find((d) => d.teamId === chosenTeam.id && d.seat === 2);
  const picked = params.teammateDriverId
    ? drivers.find((d) => d.id === params.teammateDriverId)
    : undefined;

  let activeTeammate: Driver | undefined = seat1;
  if (!picked || picked.id === seat1?.id) {
    if (seat2) {
      seat2.teamId = null;
      seat2.seat = null;
    }
    activeTeammate = seat1;
  } else if (picked.id === seat2?.id) {
    if (seat1) {
      seat1.teamId = null;
      seat1.seat = null;
    }
    seat2.seat = 1;
    activeTeammate = seat2;
  } else {
    const pickedOldTeamId = picked.teamId;
    const pickedOldSeat = picked.seat;
    if (pickedOldTeamId && pickedOldTeamId !== chosenTeam.id && seat1) {
      seat1.teamId = pickedOldTeamId;
      seat1.seat = pickedOldSeat ?? 1;
    } else if (seat1) {
      seat1.teamId = null;
      seat1.seat = null;
    }
    if (seat2) {
      seat2.teamId = null;
      seat2.seat = null;
    }
    picked.teamId = chosenTeam.id;
    picked.seat = 1;
    activeTeammate = picked;
  }

  const playerDriver: Driver = {
    id: 'player-driver',
    firstName: params.firstName.trim() || 'Alex',
    lastName: params.lastName.trim() || 'Moreau',
    code: (params.code.trim().toUpperCase() || 'MOR').slice(0, 3),
    number: params.number || 21,
    nationality: params.nationality || 'France',
    flag: params.flag || '🇫🇷',
    age: category === 'F3' ? 18 : category === 'F2' ? 19 : 20,
    teamId: chosenTeam.id,
    seat: 2,
    stats: scaledStats,
    potential: preset.potential,
    salary: category === 'F3' ? 0.1 : category === 'F2' ? 0.5 : 2.5,
    contractYears: category === 'F1' ? 2 : 1,
    morale: 90,
    reputation: category === 'F3' ? 50 : category === 'F2' ? 60 : 65,
    isPlayer: true,
    archetype: params.archetype,
    xp: 0,
    skillPoints: 2,
    careerStats: { races: 0, wins: 0, podiums: 0, poles: 0, fastestLaps: 0, points: 0, dnfs: 0, bestFinish: 20, sprintWins: 0, titles: 0 },
    puPool: createFreshPuPool(),
  };

  drivers.unshift(playerDriver);

  const driverStandings: Record<string, number> = {};
  drivers.filter((d) => d.teamId).forEach((d) => (driverStandings[d.id] = 0));
  const constructorStandings: Record<string, number> = {};
  teams.forEach((t) => (constructorStandings[t.id] = 0));

  const calendarCircuitIds =
    category === 'F1'
      ? F1_SEASON_PRESETS[params.seasonLength ?? 16]
      : CATEGORY_CALENDARS[category];
  const firstCircuit = CIRCUITS.find((c) => c.id === calendarCircuitIds[0]) ?? CIRCUITS[0];

  const introArticle: PressArticle = {
    id: 'art-intro-1',
    round: 1,
    season: 2026,
    outlet: "L'Équipe Motorsport",
    tag: 'UNE',
    headline: `OFFICIEL : ${playerDriver.firstName} ${playerDriver.lastName} (#${playerDriver.number}) débute en ${category} chez ${chosenTeam.shortName} !`,
    lead: `Présenté comme un « ${preset.label} », le jeune espoir (${playerDriver.age} ans) aura pour premier défi de se mesurer à son coéquipier${activeTeammate ? ` ${activeTeammate.firstName} ${activeTeammate.lastName}` : ''} dès l'ouverture à ${firstCircuit.city}.`,
  };

  return {
    id: `career-${Date.now()}`,
    mode: 'driver',
    category,
    season: 2026,
    currentRound: 1,
    calendarCircuitIds,
    playerDriverId: playerDriver.id,
    playerTeamId: chosenTeam.id,
    managerName: `${playerDriver.firstName} ${playerDriver.lastName}`,
    teams,
    drivers,
    academyDriverIds: [],
    completedRaces: [],
    driverStandings,
    constructorStandings,
    pointsProgression: [],
    circuitRecords: createInitialCircuitRecords(),
    seasonHistory: [],
    transactions: [],
    contractOffers: [],
    newsFeed: [
      {
        id: 'news-0',
        round: 1,
        title: `Début de carrière en ${CATEGORY_META[category].shortName} chez ${chosenTeam.shortName}`,
        body: `Objectif : briller face à ton coéquipier et gravir les échelons vers le titre mondial !`,
        tag: category,
      },
    ],
    pressArticles: [introArticle],
    socialPosts: createInitialSocialPosts(chosenTeam.shortName, `${playerDriver.firstName} ${playerDriver.lastName}`, 2026),
    rumors: [
      {
        id: 'rum-init-drv',
        round: 1,
        source: 'Gazzetta dello Sport',
        severity: 'TRANSFER',
        headline: `BRUIT DE PADDOCK : Plusieurs directeurs d’écuries gardent déjà un œil sur ${playerDriver.lastName} !`,
        details: `Tes premiers essais hivernaux ont impressionné les observateurs. Les journalistes te demandent si tu vises déjà un top team.`,
        responseOptions: [
          {
            id: 'init-humble',
            label: 'Rester fidèle à mon écurie actuelle',
            quote: `« Je suis 100% dédié à ${chosenTeam.shortName}, on a de grandes choses à accomplir ensemble. »`,
            effectsSummary: '+6 Confiance Écurie • +5 Relation Coéquipier',
            effects: { teamTrust: 6, teammateRelation: 5 },
          },
          {
            id: 'init-ambitious',
            label: 'Afficher des ambitions maximales',
            quote: `« Mon objectif est d'être champion du monde. Les résultats dicteront mon avenir ! »`,
            effectsSummary: '+7 Hype Médias • +3 Réputation • -3 Confiance Écurie',
            effects: { fanHype: 7, reputation: 3, teamTrust: -3 },
          },
        ],
      },
    ],
    sponsorMarket: createSponsorMarketOffers(),
    personalSponsors: createPersonalSponsorCatalog(),
    pendingInterview: null,
    pendingEvent: null,
    rivalry: createInitialRivalry({
      mode: 'driver',
      drivers,
      teams,
      playerTeamId: chosenTeam.id,
      playerDriverId: playerDriver.id,
    }),
    upcomingRegulation: generateUpcomingRegulation(2027),
    nextSeasonRegPrep: 0,
    trainedDrillsThisRound: [],
    recentMediaPromptIds: [],
    personalFinances: createInitialPersonalFinances('driver', category, playerDriver.salary),
    energy: 86,
    weeklyActionsRemaining: 2,
    weeklyActionsDone: [],
    weekendFormBuff: null,
    helmetConfig: createDefaultHelmet(chosenTeam.color),
    trophies: [],
    juniorTeam: null,
    contractClause: createDefaultContractClause(category, getCarOverall(chosenTeam.car)),
    rivalPressConference: null,
    selectedTacticalPlan: 'UNDERCUT',
    lastDecaySummary: [],
    unlockedTraits: [],
    activeAgentId: null,
    lastAgentActionRound: 0,
    driverRdPreference: null,
    spareParts: {
      frontWings: 3,
      floors: 2,
      suspensions: 2,
      pendingPrototype: null,
      priorityDriverId: null,
    },
    activeFiaRules: [],
    pendingFiaVote: null,
    lastFiaProtestRound: 0,
    staffMarket: [],
    pendingStaffArrivals: [],
    scoutedProspects: [],
    engineContractRacesLeft: 16,
    recentFinishes: [],
    formStreak: 'NEUTRAL',
    preSeasonTest: createInitialPreSeasonTest(2026),
    retiredLegends: [],
    saveSlotId: params.saveSlotId ?? 'slot-1',
    aiDifficulty: params.aiDifficulty ?? 'PRO',
    chaosMode: params.chaosMode ?? 'REALISTIC',
    liveryConfig: createDefaultLivery(chosenTeam.color, chosenTeam.secondaryColor),
    relations: {
      fanHype: 58,
      teamTrust: 74,
      engineerRelation: 72,
      teammateRelation: 75,
      sponsorRating: 66,
      rivalTension: 25,
    },
    seasonFinished: false,
    weekendPhase: 'HUB',
    parcFermeLocked: false,
    brokeParcFerme: false,
    weekendTireAllocation: {},
    currentSetup: { ...firstCircuit.idealSetup, frontWing: 55, rearWing: 55, suspension: 55, rideHeight: 50, brakeBias: 57 },
    currentPractice: null,
    currentSprintResults: null,
    currentQualifying: null,
    lastCompletedRace: null,
  };
}

export interface MyTeamConfig {
  name: string;
  shortName: string;
  color: string;
  secondaryColor: string;
  country: string;
  flag: string;
  engineSupplierId: string;
  driver1Id: string;
  driver2Id: string;
}

export function createNewManagerCareer(params: {
  managerName: string;
  teamId: string;
  seasonLength?: 10 | 16 | 24;
  myTeam?: MyTeamConfig;
  saveSlotId?: SaveSlotId;
  aiDifficulty?: AiDifficulty;
  chaosMode?: RaceChaosMode;
}): CareerState {
  const teams = createInitialTeams();
  const drivers = createInitialDrivers();
  let playerTeamId = params.teamId;

  let initialTransactions: FinancialTransaction[] = [];

  if (params.myTeam) {
    const mt = params.myTeam;
    const eng =
      MY_TEAM_ENGINE_SUPPLIERS.find((e) => e.id === mt.engineSupplierId) ??
      MY_TEAM_ENGINE_SUPPLIERS[0];

    // Resolve the 2 signed free-agent drivers FIRST so their real salaries are deducted at founding!
    const d1 = drivers.find((d) => d.id === mt.driver1Id) ?? drivers.find((d) => d.teamId === null)!;
    const d2 =
      drivers.find((d) => d.id === mt.driver2Id && d.id !== d1.id) ??
      drivers.find((d) => d.teamId === null && d.id !== d1.id)!;

    const initialFunding = 55.0;
    const engineUpfront = +(eng.annualFee * 0.65).toFixed(2);
    const d1Upfront = +((d1?.salary ?? 2.0) * 0.65).toFixed(2);
    const d2Upfront = +((d2?.salary ?? 2.0) * 0.65).toFixed(2);
    const staffLaunchFee = 5.0;
    const netBudget = +Math.max(
      4.0,
      initialFunding - engineUpfront - d1Upfront - d2Upfront - staffLaunchFee
    ).toFixed(2);

    const customTeam: Team = {
      id: 'myteam-custom',
      name: mt.name.trim() || 'Apex Racing F1 Team',
      shortName: mt.shortName.trim() || 'Apex F1',
      color: mt.color || '#F43F5E',
      secondaryColor: mt.secondaryColor || '#0F172A',
      engineSupplier: eng.id,
      country: mt.country || 'France',
      flag: mt.flag || '🇫🇷',
      isCustomMyTeam: true,
      car: {
        aeroLow: 76,
        aeroHigh: 76,
        dragEfficiency: 77,
        chassis: 76,
        powerUnit: eng.powerUnit,
        reliability: eng.reliability,
      },
      budget: netBudget,
      costCapUsed: +(18.0 + engineUpfront * 0.5 + staffLaunchFee).toFixed(1),
      costCapLimit: 135.0,
      windTunnelHours: 116, // 12th team gets maximum ATR wind tunnel hours!
      facilities: { factory: 3, windTunnel: 3, simulator: 3 },
      staff: {
        technicalDirector: { name: 'Laurent Mekies-Lab', rating: 84, salary: 2.8 },
        headOfAero: { name: 'Claire Moreau-Aero', rating: 83, salary: 2.3 },
        chiefStrategist: { name: 'Marc-Antoine Val', rating: 84, salary: 1.8 },
        raceEngineer: { name: 'Julien Moreau', nickname: 'Julien', rating: 86 },
        pitCrewRating: 82,
      },
      sponsors: [
        {
          id: 'sp-mt-1',
          name: 'Apex Cloud Systems',
          tier: 'TITLE',
          perRacePayout: 3.1,
          bonusCondition: 'Terminer dans les points',
          bonusTargetType: 'POINTS',
          bonusPayout: 1.2,
          racesRemaining: 16,
        },
        {
          id: 'sp-mt-2',
          name: 'Tag Chronographs',
          tier: 'MAJOR',
          perRacePayout: 1.6,
          bonusCondition: 'Qualification Q3',
          bonusTargetType: 'Q3',
          bonusPayout: 0.8,
          racesRemaining: 16,
        },
      ],
      activeUpgrades: [],
      completedUpgrades: [],
      objective: { label: 'Marquer vos premiers points (Top 9)', targetConstructorPos: 9 },
      boardConfidence: 84,
    };

    teams.push(customTeam);
    playerTeamId = customTeam.id;

    if (d1) {
      d1.teamId = customTeam.id;
      d1.seat = 1;
      d1.contractYears = 2;
    }
    if (d2) {
      d2.teamId = customTeam.id;
      d2.seat = 2;
      d2.contractYears = 2;
    }

    initialTransactions = [
      {
        id: 'tx-init-staff',
        round: 1,
        label: 'Licence FIA & mise en route Staff Usine',
        amount: -staffLaunchFee,
        category: 'FACILITY',
      },
      {
        id: 'tx-init-d2',
        round: 1,
        label: `Prime & 1re tranche salaire : ${d2?.firstName ?? ''} ${d2?.lastName ?? 'Pilote #2'}`,
        amount: -d2Upfront,
        category: 'SALARY',
      },
      {
        id: 'tx-init-d1',
        round: 1,
        label: `Prime & 1re tranche salaire : ${d1?.firstName ?? ''} ${d1?.lastName ?? 'Pilote #1'}`,
        amount: -d1Upfront,
        category: 'SALARY',
      },
      {
        id: 'tx-init-eng',
        round: 1,
        label: `Acompte contrat Motoriste (${eng.name})`,
        amount: -engineUpfront,
        category: 'RD',
      },
      {
        id: 'tx-init-fund',
        round: 1,
        label: 'Dotation Investisseurs — Fondation 12e Écurie',
        amount: initialFunding,
        category: 'PRIZE',
      },
    ];
  }

  const driverStandings: Record<string, number> = {};
  drivers.filter((d) => d.teamId).forEach((d) => (driverStandings[d.id] = 0));
  const constructorStandings: Record<string, number> = {};
  teams.forEach((t) => (constructorStandings[t.id] = 0));

  const team = teams.find((t) => t.id === playerTeamId)!;
  const firstCircuit = CIRCUITS[0];

  const introArticle: PressArticle = {
    id: 'art-mgr-intro',
    round: 1,
    season: 2026,
    outlet: 'Auto Motor und Sport',
    tag: 'UNE',
    headline: team.isCustomMyTeam
      ? `HISTORIQUE : ${team.name.toUpperCase()} DEVIENT LA 12E ÉCURIE DE LA GRILLE F1 !`
      : `${params.managerName || 'Nouveau Directeur'} intronisé Team Principal chez ${team.name}`,
    lead: team.isCustomMyTeam
      ? `Propulsée par un bloc ${team.engineSupplier} et dotée de 116h de soufflerie ATR, la nouvelle structure porte la grille à 24 monoplaces aux côtés de Cadillac pour 2026.`
      : `Le conseil d'administration attend des résultats rapides : ${team.objective.label}.`,
  };

  return {
    id: `career-${Date.now()}`,
    mode: 'manager',
    category: 'F1',
    season: 2026,
    currentRound: 1,
    calendarCircuitIds: F1_SEASON_PRESETS[params.seasonLength ?? 16],
    playerDriverId: null,
    playerTeamId,
    managerName: params.managerName.trim() || 'Directeur Sportif',
    teams,
    drivers,
    academyDriverIds: [],
    completedRaces: [],
    driverStandings,
    constructorStandings,
    pointsProgression: [],
    circuitRecords: createInitialCircuitRecords(),
    seasonHistory: [],
    transactions:
      initialTransactions.length > 0
        ? initialTransactions
        : [
            {
              id: 'tx-init',
              round: 1,
              label: 'Dotation initiale début de saison',
              amount: team.budget,
              category: 'PRIZE',
            },
          ],
    contractOffers: [],
    newsFeed: [
      {
        id: 'news-0',
        round: 1,
        title: team.isCustomMyTeam
          ? `12e Écurie : ${team.name} rejoint la grille F1 (24 voitures) !`
          : `${params.managerName || 'Team Principal'} prend les rênes de ${team.name}`,
        body: `Objectif : ${team.objective.label}. Budget initial : $${team.budget.toFixed(1)}M.`,
        tag: 'DIRECTION',
      },
    ],
    pressArticles: [introArticle],
    socialPosts: createInitialSocialPosts(team.shortName, params.managerName.trim() || 'Team Principal', 2026),
    rumors: [
      {
        id: 'rum-init-mgr',
        round: 1,
        source: 'Auto Motor und Sport',
        severity: 'TECH',
        headline: `COULISSES ESSAIS HIVERNAUX : Le rythme sur longs relais de ${team.shortName} fait parler !`,
        details: `Plusieurs médias spéculent sur vos charges de carburant aux essais de Bahreïn et sur l'appétit de nouveaux sponsors.`,
        responseOptions: [
          {
            id: 'init-mgr-hype',
            label: 'Confirmer un gros potentiel (Attirer Sponsors)',
            quote: `« Nous sommes très satisfaits de nos données aérodynamiques — nos partenaires vont adorer cette saison. »`,
            effectsSummary: '+7 Hype Médias • +7 Satisfaction Sponsors',
            effects: { fanHype: 7, sponsorRating: 7 },
          },
          {
            id: 'init-mgr-sandbag',
            label: 'Minimiser les attentes (Sandbagging)',
            quote: `« Il est beaucoup trop tôt pour tirer des conclusions, attendons la Q3 à Sakhir. »`,
            effectsSummary: '+6 Confiance Conseil • +4 Harmonie Garage',
            effects: { teamTrust: 6, teammateRelation: 4 },
          },
        ],
      },
    ],
    sponsorMarket: createSponsorMarketOffers(),
    personalSponsors: createPersonalSponsorCatalog(),
    pendingInterview: null,
    pendingEvent: null,
    rivalry: createInitialRivalry({
      mode: 'manager',
      drivers,
      teams,
      playerTeamId,
      playerDriverId: null,
    }),
    upcomingRegulation: generateUpcomingRegulation(2027),
    nextSeasonRegPrep: 0,
    trainedDrillsThisRound: [],
    recentMediaPromptIds: [],
    personalFinances: createInitialPersonalFinances('manager', 'F1', team.isCustomMyTeam ? 4.0 : 5.6),
    energy: 86,
    weeklyActionsRemaining: 2,
    weeklyActionsDone: [],
    weekendFormBuff: null,
    helmetConfig: createDefaultHelmet(team.color),
    trophies: [],
    juniorTeam: null,
    contractClause: createDefaultContractClause('F1', getCarOverall(team.car)),
    rivalPressConference: null,
    selectedTacticalPlan: 'UNDERCUT',
    lastDecaySummary: [],
    unlockedTraits: [],
    activeAgentId: null,
    lastAgentActionRound: 0,
    driverRdPreference: null,
    spareParts: {
      frontWings: 3,
      floors: 2,
      suspensions: 2,
      pendingPrototype: {
        id: 'proto-init-1',
        dept: 'aeroHigh',
        label: 'Aileron Avant Évo Spec-B (1 seul exemplaire prêt !)',
        gain: 1.4,
      },
      priorityDriverId: null,
    },
    activeFiaRules: [],
    pendingFiaVote: createFiaCommissionVote(2026, 1),
    lastFiaProtestRound: 0,
    staffMarket: createInitialStaffMarket(),
    pendingStaffArrivals: [],
    scoutedProspects: createInitialScoutedProspects(),
    engineContractRacesLeft: 10,
    recentFinishes: [],
    formStreak: 'NEUTRAL',
    preSeasonTest: createInitialPreSeasonTest(2026),
    retiredLegends: [],
    saveSlotId: params.saveSlotId ?? 'slot-1',
    aiDifficulty: params.aiDifficulty ?? 'PRO',
    chaosMode: params.chaosMode ?? 'REALISTIC',
    liveryConfig: createDefaultLivery(team.color, team.secondaryColor),
    relations: {
      fanHype: team.isCustomMyTeam ? 72 : 65,
      teamTrust: team.boardConfidence,
      engineerRelation: 76,
      teammateRelation: 78,
      sponsorRating: 74,
      rivalTension: 30,
    },
    seasonFinished: false,
    weekendPhase: 'HUB',
    parcFermeLocked: false,
    brokeParcFerme: false,
    weekendTireAllocation: {},
    currentSetup: { ...firstCircuit.idealSetup, frontWing: 55, rearWing: 55, suspension: 55, rideHeight: 50, brakeBias: 57 },
    currentPractice: null,
    currentSprintResults: null,
    currentQualifying: null,
    lastCompletedRace: null,
  };
}

export function replacePowerUnitComponent(
  state: CareerState,
  driverId: string,
  part: 'ice' | 'ers' | 'gearbox'
): CareerState {
  const drivers = state.drivers.map((d) => ({
    ...d,
    puPool: d.puPool ? { ...d.puPool } : createFreshPuPool(),
  }));
  const drv = drivers.find((d) => d.id === driverId);
  if (!drv || !drv.puPool) return state;

  let addedPenalty = 0;
  let label = '';
  if (part === 'ice') {
    drv.puPool.iceUsed += 1;
    drv.puPool.iceWear = 0;
    if (drv.puPool.iceUsed === PU_QUOTAS.ice + 1) addedPenalty = 10;
    else if (drv.puPool.iceUsed > PU_QUOTAS.ice + 1) addedPenalty = 5;
    label = `Moteur Thermique ICE #${drv.puPool.iceUsed}`;
  } else if (part === 'ers') {
    drv.puPool.ersUsed += 1;
    drv.puPool.ersWear = 0;
    if (drv.puPool.ersUsed === PU_QUOTAS.ers + 1) addedPenalty = 10;
    else if (drv.puPool.ersUsed > PU_QUOTAS.ers + 1) addedPenalty = 5;
    label = `Batterie ERS #${drv.puPool.ersUsed}`;
  } else {
    drv.puPool.gearboxUsed += 1;
    drv.puPool.gearboxWear = 0;
    if (drv.puPool.gearboxUsed > PU_QUOTAS.gearbox) addedPenalty = 5;
    label = `Boîte de Vitesses #${drv.puPool.gearboxUsed}`;
  }

  drv.puPool.pendingGridPenalty += addedPenalty;

  const news = {
    id: `news-pu-${Date.now()}`,
    round: state.currentRound,
    title: `Changement PU (${drv.code}) : ${label}`,
    body:
      addedPenalty > 0
        ? `Quota FIA dépassé ! Pénalité de +${addedPenalty} places sur la prochaine grille de départ.`
        : `Composant neuf monté dans le quota FIA sans pénalité.`,
    tag: 'FIA PU',
  };

  return {
    ...state,
    drivers,
    newsFeed: [news, ...state.newsFeed].slice(0, 45),
  };
}

export function applySprintResultsToCareer(
  state: CareerState,
  sprintResults: SprintResultEntry[],
  circuit: Circuit
): CareerState {
  const driverStandings = { ...state.driverStandings };
  const constructorStandings = { ...state.constructorStandings };
  const drivers = state.drivers.map((d) => ({ ...d, careerStats: { ...d.careerStats } }));

  for (const res of sprintResults) {
    if (res.points > 0) {
      driverStandings[res.driverId] = (driverStandings[res.driverId] || 0) + res.points;
      constructorStandings[res.teamId] = (constructorStandings[res.teamId] || 0) + res.points;
    }
    if (res.position === 1 && !res.dnf) {
      const drv = drivers.find((d) => d.id === res.driverId);
      if (drv) {
        drv.careerStats.sprintWins = (drv.careerStats.sprintWins ?? 0) + 1;
      }
    }
  }

  const winner = drivers.find((d) => d.id === sprintResults[0]?.driverId);
  const sprintArticle: PressArticle = {
    id: `art-sprint-${state.season}-${circuit.round}`,
    round: circuit.round,
    season: state.season,
    outlet: 'Canal+ F1 Paddock',
    tag: 'SPRINT',
    headline: `SPRINT ${circuit.city.toUpperCase()} : ${winner ? `${winner.firstName} ${winner.lastName}` : 'Le leader'} rafle les 8 points !`,
    lead: `Course Sprint nerveuse avant les qualifications du Grand Prix — les points précieux du Top 8 rebattent les cartes au championnat.`,
  };

  return {
    ...state,
    drivers,
    driverStandings,
    constructorStandings,
    currentSprintResults: sprintResults,
    pressArticles: [sprintArticle, ...state.pressArticles].slice(0, 40),
  };
}

export function launchUpgradeProject(
  state: CareerState,
  department: CarDepartment,
  riskLevel: 'SAFE' | 'BALANCED' | 'AGGRESSIVE'
): CareerState {
  const teams = state.teams.map((t) => ({
    ...t,
    car: { ...t.car },
    activeUpgrades: [...t.activeUpgrades],
    completedUpgrades: [...t.completedUpgrades],
  }));
  const team = teams.find((t) => t.id === state.playerTeamId);
  if (!team) return state;

  const info = DEPARTMENT_INFO[department];
  const costMult = riskLevel === 'AGGRESSIVE' ? 1.35 : riskLevel === 'SAFE' ? 0.85 : 1.0;
  const gainMult = riskLevel === 'AGGRESSIVE' ? 1.45 : riskLevel === 'SAFE' ? 0.72 : 1.0;
  const cost = +(info.baseCost * costMult).toFixed(2);
  const wtHours = Math.round(info.wtHours * (riskLevel === 'AGGRESSIVE' ? 1.25 : 1));

  if (team.budget < cost || team.costCapUsed + cost > team.costCapLimit || team.windTunnelHours < wtHours) {
    return state;
  }

  const facilityBonus = (team.facilities.windTunnel + team.facilities.factory) * 0.14;
  const staffBonus = (team.staff.technicalDirector.rating + team.staff.headOfAero.rating - 160) * 0.04;
  const expectedGain = +(Math.max(1.2, (2.2 + facilityBonus + staffBonus) * gainMult)).toFixed(1);

  const project: UpgradeProject = {
    id: `upg-${Date.now()}`,
    name: `${info.short} Spec ${team.completedUpgrades.filter((u) => u.department === department).length + 2}`,
    department,
    cost,
    windTunnelHours: wtHours,
    weeksTotal: info.baseWeeks,
    weeksRemaining: info.baseWeeks,
    expectedGain,
    riskLevel,
    status: 'DESIGN',
    startedRound: state.currentRound,
  };

  team.budget = +(team.budget - cost).toFixed(2);
  team.costCapUsed = +(team.costCapUsed + cost).toFixed(2);
  team.windTunnelHours -= wtHours;
  team.activeUpgrades.push(project);

  const tx: FinancialTransaction = {
    id: `tx-rd-${Date.now()}`,
    round: state.currentRound,
    label: `R&D : ${project.name} (${riskLevel})`,
    amount: -cost,
    category: 'RD',
  };

  return {
    ...state,
    teams,
    transactions: [tx, ...state.transactions],
  };
}

export function upgradeFacilityOrPitCrew(
  state: CareerState,
  target: 'factory' | 'windTunnel' | 'simulator' | 'pitCrew'
): CareerState {
  const teams = state.teams.map((t) => ({
    ...t,
    facilities: { ...t.facilities },
    staff: { ...t.staff },
  }));
  const team = teams.find((t) => t.id === state.playerTeamId);
  if (!team) return state;

  let cost = 0;
  let label = '';

  if (target === 'pitCrew') {
    if (team.staff.pitCrewRating >= 98) return state;
    cost = 2.5;
    if (team.budget < cost) return state;
    team.staff.pitCrewRating = Math.min(99, team.staff.pitCrewRating + 2);
    label = `Formation Équipe Stands (+2 → ${team.staff.pitCrewRating})`;
  } else {
    const cur = team.facilities[target];
    if (cur >= 5) return state;
    cost = cur * 4.5;
    if (team.budget < cost) return state;
    team.facilities[target] = cur + 1;
    const names = { factory: 'Usine', windTunnel: 'Soufflerie CFD', simulator: 'Simulateur' };
    label = `Amélioration ${names[target]} Niv.${cur + 1}`;
  }

  team.budget = +(team.budget - cost).toFixed(2);
  return {
    ...state,
    teams,
    transactions: [
      { id: `tx-fac-${Date.now()}`, round: state.currentRound, label, amount: -cost, category: 'FACILITY' },
      ...state.transactions,
    ],
  };
}

export function signDriverForManager(
  state: CareerState,
  driverId: string,
  replaceSeat: 1 | 2,
  customTerms?: { salary: number; years: number; signingFee: number }
): CareerState {
  const drivers = state.drivers.map((d) => ({ ...d, stats: { ...d.stats }, careerStats: { ...d.careerStats } }));
  const teams = state.teams.map((t) => ({ ...t }));
  const team = teams.find((t) => t.id === state.playerTeamId);
  const incoming = drivers.find((d) => d.id === driverId);
  if (!team || !incoming || incoming.teamId === team.id) return state;

  const signingFee = customTerms
    ? +customTerms.signingFee.toFixed(2)
    : +(incoming.salary * 0.45 + (incoming.teamId ? 3.5 : 0.8)).toFixed(2);
  if (team.budget < signingFee) return state;

  const outgoing = drivers.find((d) => d.teamId === team.id && d.seat === replaceSeat);
  if (outgoing) {
    outgoing.teamId = null;
    outgoing.seat = null;
    outgoing.contractYears = 0;
  }

  incoming.teamId = team.id;
  incoming.seat = replaceSeat;
  incoming.salary = customTerms ? customTerms.salary : incoming.salary;
  incoming.contractYears = customTerms ? customTerms.years : 2;
  incoming.morale = 92;

  team.budget = +(team.budget - signingFee).toFixed(2);

  const article: PressArticle = {
    id: `art-sign-${Date.now()}`,
    round: state.currentRound,
    season: state.season,
    outlet: 'Motorsport.com',
    tag: 'MERCATO',
    headline: `BOMBE MERCATO : ${incoming.firstName} ${incoming.lastName} signe chez ${team.shortName} !`,
    lead: `${team.name} débourse $${signingFee}M pour aligner ${incoming.lastName} dans le baquet #${replaceSeat}.${outgoing ? ` ${outgoing.lastName} se retrouve libre sur le marché.` : ''}`,
  };

  return {
    ...state,
    teams,
    drivers,
    transactions: [
      {
        id: `tx-sign-${Date.now()}`,
        round: state.currentRound,
        label: `Signature pilote : ${incoming.lastName}`,
        amount: -signingFee,
        category: 'SALARY',
      },
      ...state.transactions,
    ],
    pressArticles: [article, ...state.pressArticles].slice(0, 40),
    newsFeed: [
      {
        id: `news-sign-${Date.now()}`,
        round: state.currentRound,
        title: `Mercato : ${incoming.firstName} ${incoming.lastName} rejoint ${team.shortName} !`,
        body: `Baquet #${replaceSeat} (prime $${signingFee}M).`,
        tag: 'MERCATO',
      },
      ...state.newsFeed,
    ],
  };
}

export function investDriverSkillPoint(state: CareerState, statKey: keyof DriverStats): CareerState {
  if (!state.playerDriverId) return state;
  const drivers = state.drivers.map((d) => ({ ...d, stats: { ...d.stats } }));
  const p = drivers.find((d) => d.id === state.playerDriverId);
  if (!p) return state;
  const cost = getSkillPointCost(p.stats[statKey]);
  if (!p.skillPoints || p.skillPoints < cost) return state;
  if (p.stats[statKey] >= p.potential) return state;

  p.stats[statKey] = Math.min(99, p.stats[statKey] + 1);
  p.skillPoints -= cost;
  return { ...state, drivers };
}

export function acceptDriverContractOffer(
  state: CareerState,
  offerId: string,
  customTerms?: { salary: number; years: number; seatOrRole: 1 | 2 }
): CareerState {
  if (!state.playerDriverId) return state;
  const rawOffer = state.contractOffers.find((o) => o.id === offerId);
  if (!rawOffer) return state;
  const offer = customTerms
    ? {
        ...rawOffer,
        salary: customTerms.salary,
        years: customTerms.years,
        role: (customTerms.seatOrRole === 1 ? 'NUMBER_1' : 'NUMBER_2') as ContractOffer['role'],
      }
    : rawOffer;

  const currentPlayer = state.drivers.find((d) => d.id === state.playerDriverId);
  if (!currentPlayer) return state;

  // === CATEGORY PROMOTION (F3 -> F2 or F2 -> F1) ===
  if (offer.targetCategory !== state.category) {
    const nextCat = offer.targetCategory;
    let nextTeams: Team[];
    let nextDrivers: Driver[];

    if (nextCat === 'F1') {
      nextTeams = createInitialTeams();
      nextDrivers = createInitialDrivers();
    } else {
      const feeder = createFeederTeamsAndDrivers(nextCat);
      nextTeams = feeder.teams;
      nextDrivers = feeder.drivers;
    }

    const targetTeam = nextTeams.find((t) => t.id === offer.teamId) ?? nextTeams[nextTeams.length - 1];
    const targetSeat: 1 | 2 = offer.role === 'NUMBER_1' ? 1 : 2;
    const displaced = nextDrivers.find((d) => d.teamId === targetTeam.id && d.seat === targetSeat);
    if (displaced) {
      displaced.teamId = null;
      displaced.seat = null;
    }

    const promotedPlayer: Driver = {
      ...currentPlayer,
      age: currentPlayer.age + 1,
      teamId: targetTeam.id,
      seat: targetSeat,
      salary: offer.salary,
      contractYears: offer.years,
      morale: 96,
      reputation: Math.min(99, currentPlayer.reputation + 8),
      puPool: createFreshPuPool(),
    };
    nextDrivers.unshift(promotedPlayer);

    const driverStandings: Record<string, number> = {};
    nextDrivers.filter((d) => d.teamId).forEach((d) => (driverStandings[d.id] = 0));
    const constructorStandings: Record<string, number> = {};
    nextTeams.forEach((t) => (constructorStandings[t.id] = 0));

    // Archive completed season before promoting
    const archive = buildSeasonArchive(state);
    const nextCalendar = CATEGORY_CALENDARS[nextCat];

    const promoArticle: PressArticle = {
      id: `art-promo-${Date.now()}`,
      round: 1,
      season: state.season + 1,
      outlet: "L'Équipe Motorsport",
      tag: 'UNE',
      headline: `PROMOTION OFFICIELLE : ${promotedPlayer.firstName} ${promotedPlayer.lastName} MONTE EN ${nextCat} CHEZ ${targetTeam.shortName.toUpperCase()} !`,
      lead: `Après sa saison remarquée en ${state.category}, le prodige signe un contrat de ${offer.years} an(s) ($${offer.salary.toFixed(1)}M) pour faire ses débuts en ${CATEGORY_META[nextCat].name}.`,
    };

    return {
      ...state,
      category: nextCat,
      season: state.season + 1,
      currentRound: 1,
      calendarCircuitIds: nextCalendar,
      playerTeamId: targetTeam.id,
      teams: nextTeams,
      drivers: nextDrivers,
      driverStandings,
      constructorStandings,
      pointsProgression: [],
      seasonHistory: [...state.seasonHistory, archive],
      contractOffers: [],
      seasonFinished: false,
      weekendPhase: 'HUB',
      lastCompletedRace: null,
      pressArticles: [promoArticle, ...state.pressArticles].slice(0, 40),
      newsFeed: [
        {
          id: `news-promo-${Date.now()}`,
          round: 1,
          title: `Promotion en ${nextCat} ! Bienvenue chez ${targetTeam.name}`,
          body: `Nouvelle saison ${state.season + 1} en ${CATEGORY_META[nextCat].name}.`,
          tag: 'PROMOTION',
        },
        ...state.newsFeed,
      ],
    };
  }

  // === SAME-CATEGORY TRANSFER ===
  const drivers = state.drivers.map((d) => ({ ...d, stats: { ...d.stats } }));
  const player = drivers.find((d) => d.id === state.playerDriverId)!;

  const oldTeamId = player.teamId;
  const oldSeat = player.seat;
  const freeAgent = drivers.find((d) => d.teamId === null && !d.isPlayer);
  if (freeAgent && oldTeamId && oldSeat) {
    freeAgent.teamId = oldTeamId;
    freeAgent.seat = oldSeat;
  }

  const targetSeat: 1 | 2 = offer.role === 'NUMBER_1' ? 1 : 2;
  const displaced = drivers.find((d) => d.teamId === offer.teamId && d.seat === targetSeat);
  if (displaced) {
    displaced.teamId = null;
    displaced.seat = null;
  }

  player.teamId = offer.teamId;
  player.seat = targetSeat;
  player.salary = offer.salary;
  player.contractYears = offer.years;
  player.morale = 95;

  const newTeam = state.teams.find((t) => t.id === offer.teamId)!;
  return {
    ...state,
    playerTeamId: offer.teamId,
    drivers,
    contractOffers: state.contractOffers.filter((o) => o.id !== offerId),
    pressArticles: [
      {
        id: `art-tr-${Date.now()}`,
        round: state.currentRound,
        season: state.season,
        outlet: 'Sky Sports F1',
        tag: 'MERCATO' as const,
        headline: `TRANSFERT CHOC : ${player.firstName} ${player.lastName} REJOINT ${newTeam.shortName.toUpperCase()} !`,
        lead: `Contrat signé pour ${offer.years} saisons à $${offer.salary.toFixed(1)}M/an.`,
      },
      ...state.pressArticles,
    ].slice(0, 40),
    newsFeed: [
      {
        id: `news-transfer-${Date.now()}`,
        round: state.currentRound,
        title: `Transfert choc : ${player.firstName} ${player.lastName} rejoint ${newTeam.shortName} !`,
        body: `Contrat de ${offer.years} ans à $${offer.salary.toFixed(1)}M/saison (${offer.role}).`,
        tag: 'CONTRAT',
      },
      ...state.newsFeed,
    ],
  };
}

function buildSeasonArchive(state: CareerState): SeasonArchive {
  const wdc = getSortedDriverStandings(state);
  const wcc = getSortedConstructorStandings(state);
  const topD = wdc[0];
  const topT = wcc[0];

  let playerRank = 1;
  let playerPoints = 0;
  let playerSummary = '';

  if (state.mode === 'driver' && state.playerDriverId) {
    playerRank = wdc.findIndex((x) => x.driver.id === state.playerDriverId) + 1;
    playerPoints = state.driverStandings[state.playerDriverId] ?? 0;
    const team = state.teams.find((t) => t.id === state.playerTeamId);
    playerSummary = `Pilote P${playerRank} (${team?.shortName ?? ''})`;
  } else {
    playerRank = wcc.findIndex((x) => x.team.id === state.playerTeamId) + 1;
    playerPoints = state.constructorStandings[state.playerTeamId] ?? 0;
    const team = state.teams.find((t) => t.id === state.playerTeamId);
    playerSummary = `${team?.shortName ?? ''} — Constructeurs P${playerRank}`;
  }

  return {
    season: state.season,
    category: state.category,
    wdcChampion: {
      name: topD ? `${topD.driver.firstName} ${topD.driver.lastName}` : '—',
      team: topD?.team?.shortName ?? '—',
      points: topD?.points ?? 0,
    },
    wccChampion: {
      name: topT?.team.shortName ?? '—',
      color: topT?.team.color ?? '#E10600',
      points: topT?.points ?? 0,
    },
    playerSummary,
    playerRank,
    playerPoints,
  };
}

export function applyCompletedRaceToCareer(
  state: CareerState,
  summary: CompletedRaceSummary
): CareerState {
  const drivers = state.drivers.map((d) => ({
    ...d,
    stats: { ...d.stats },
    careerStats: { ...d.careerStats },
    puPool: d.puPool ? { ...d.puPool } : createFreshPuPool(),
  }));
  const teams = state.teams.map((t) => ({
    ...t,
    car: { ...t.car },
    activeUpgrades: t.activeUpgrades.map((u) => ({ ...u })),
    completedUpgrades: [...t.completedUpgrades],
    sponsors: t.sponsors.map((s) => ({ ...s })),
  }));
  const driverStandings = { ...state.driverStandings };
  const constructorStandings = { ...state.constructorStandings };
  const transactions = [...state.transactions];
  const newsFeed = [...state.newsFeed];
  const circuitRecords = { ...state.circuitRecords };
  let contractOffers = state.contractOffers.filter((o) => o.expiresRound >= state.currentRound);

  // Pole position stat
  const poleDriverId = summary.qualifying[0]?.driverId;
  if (poleDriverId) {
    const poleDrv = drivers.find((d) => d.id === poleDriverId);
    if (poleDrv) poleDrv.careerStats.poles += 1;
  }

  // Update points, career stats & realistic PU wear
  for (const res of summary.results) {
    driverStandings[res.driverId] = (driverStandings[res.driverId] || 0) + res.points;
    constructorStandings[res.teamId] = (constructorStandings[res.teamId] || 0) + res.points;

    const drv = drivers.find((d) => d.id === res.driverId);
    const tm = teams.find((t) => t.id === res.teamId);
    if (drv) {
      drv.careerStats.races += 1;
      drv.careerStats.points += res.points;
      if (res.dnf) drv.careerStats.dnfs += 1;
      if (!res.dnf && res.position < drv.careerStats.bestFinish) drv.careerStats.bestFinish = res.position;
      if (!res.dnf && res.position === 1) drv.careerStats.wins += 1;
      if (!res.dnf && res.position <= 3) drv.careerStats.podiums += 1;
      if (res.fastestLapBonus) drv.careerStats.fastestLaps += 1;

      // Accumulate PU/ERS/Gearbox wear & clear served grid penalty
      if (drv.puPool) {
        const relFactor = tm ? Math.max(0.75, 1.35 - (tm.car.reliability - 75) * 0.02) : 1.0;
        const wearScale = state.category === 'F1' ? 1.0 : 0.65;
        drv.puPool.iceWear = Math.min(100, Math.round(drv.puPool.iceWear + (9 + Math.random() * 5) * relFactor * wearScale));
        drv.puPool.ersWear = Math.min(100, Math.round(drv.puPool.ersWear + (7 + Math.random() * 4) * relFactor * wearScale));
        drv.puPool.gearboxWear = Math.min(100, Math.round(drv.puPool.gearboxWear + (8 + Math.random() * 5) * relFactor * wearScale));
        drv.puPool.pendingGridPenalty = 0;

        // AI drivers automatically swap PU components above 84% wear
        const isControlled =
          state.mode === 'driver' ? drv.id === state.playerDriverId : drv.teamId === state.playerTeamId;
        if (!isControlled) {
          if (drv.puPool.iceWear >= 84) {
            drv.puPool.iceUsed += 1;
            drv.puPool.iceWear = 0;
            if (drv.puPool.iceUsed > PU_QUOTAS.ice) drv.puPool.pendingGridPenalty += 10;
          }
          if (drv.puPool.gearboxWear >= 86) {
            drv.puPool.gearboxUsed += 1;
            drv.puPool.gearboxWear = 0;
            if (drv.puPool.gearboxUsed > PU_QUOTAS.gearbox) drv.puPool.pendingGridPenalty += 5;
          }
        }
      }
    }
  }

  // Update Circuit Record if broken!
  if (summary.brokenRecord && summary.fastestLapDriverId && summary.fastestLapTime) {
    const recDrv = drivers.find((d) => d.id === summary.fastestLapDriverId);
    const recTeam = teams.find((t) => t.id === recDrv?.teamId);
    if (recDrv && recTeam) {
      circuitRecords[summary.circuitId] = {
        circuitId: summary.circuitId,
        lapTime: summary.fastestLapTime,
        driverName: `${recDrv.firstName[0]}. ${recDrv.lastName}`,
        teamName: recTeam.shortName,
        season: summary.season,
        category: summary.category,
      };
    }
  }

  // Snapshot points progression for championship line chart
  const circuitMeta = CIRCUITS.find((c) => c.id === summary.circuitId);
  const pointsProgression = [
    ...state.pointsProgression,
    {
      round: summary.round,
      gpShort: circuitMeta?.city.slice(0, 3).toUpperCase() ?? `R${summary.round}`,
      driverPoints: { ...driverStandings },
      constructorPoints: { ...constructorStandings },
    },
  ];

  const winner = summary.results[0];
  const winnerDrv = drivers.find((d) => d.id === winner.driverId);
  const winnerTeam = teams.find((t) => t.id === winner.teamId);

  if (winnerDrv && winnerTeam) {
    newsFeed.unshift({
      id: `news-gp-${summary.round}-${Date.now()}`,
      round: summary.round,
      title: `${winnerDrv.firstName} ${winnerDrv.lastName} remporte le ${summary.gpName} !`,
      body: `Victoire pour ${winnerTeam.shortName} (${summary.weatherSummary}, ${summary.safetyCarCount} Safety Car).`,
      tag: 'COURSE',
    });
  }

  const totalCalendarRounds = state.calendarCircuitIds.length;
  const isLastRound = state.currentRound >= totalCalendarRounds;

  // === DRIVER CAREER PROGRESSION & PROMOTION OFFERS ===
  if (state.mode === 'driver' && state.playerDriverId) {
    const player = drivers.find((d) => d.id === state.playerDriverId)!;
    const pRes = summary.results.find((r) => r.driverId === player.id);
    const teammate = drivers.find((d) => d.teamId === player.teamId && d.id !== player.id);
    const tmRes = teammate ? summary.results.find((r) => r.driverId === teammate.id) : undefined;
    const pQuali = summary.qualifying.find((q) => q.driverId === player.id);
    const tmQuali = teammate ? summary.qualifying.find((q) => q.driverId === teammate.id) : undefined;

    if (pRes) {
      let gainedXp = 120;
      if (!pRes.dnf) {
        gainedXp += Math.max(0, (21 - pRes.position) * 14);
        if (pRes.position === 1) gainedXp += 180;
        else if (pRes.position <= 3) gainedXp += 100;
        else if (pRes.position <= 10) gainedXp += 50;
      }
      if (tmRes && !pRes.dnf && (tmRes.dnf || pRes.position < tmRes.position)) {
        gainedXp += 75;
        player.reputation = Math.min(99, player.reputation + 2);
      } else if (tmRes && !tmRes.dnf && pRes.position > tmRes.position + 3) {
        player.reputation = Math.max(40, player.reputation - 1);
      }
      if (pQuali && tmQuali && pQuali.gridPosition < tmQuali.gridPosition) {
        gainedXp += 45;
      }
      gainedXp += pRes.overtakesMade * 15;
      if (pRes.fastestLapBonus) gainedXp += 60;

      // Active Personal Sponsors bonus XP & Reputation!
      const activePersonal = state.personalSponsors.filter((ps) => ps.active);
      activePersonal.forEach((ps) => {
        gainedXp += ps.xpBonusPerRace;
        player.reputation = Math.min(99, player.reputation + ps.reputationPerRace);
      });

      const totalXp = (player.xp || 0) + gainedXp;
      const newPoints = Math.floor(totalXp / 350);
      player.xp = totalXp % 350;
      player.skillPoints = (player.skillPoints || 0) + newPoints;

      if (!pRes.dnf && pRes.position <= 5) {
        player.reputation = Math.min(99, player.reputation + 2);
      }

      // Generate Promotion Offers at end of F3 / F2 season!
      if (isLastRound && state.category !== 'F1') {
        const sortedWdc = Object.entries(driverStandings).sort((a, b) => b[1] - a[1]);
        const finalRank = sortedWdc.findIndex(([id]) => id === player.id) + 1;

        if (state.category === 'F3' && finalRank <= 5) {
          const f2Teams = createFeederTeamsAndDrivers('F2').teams;
          const picks = finalRank <= 2 ? [f2Teams[0], f2Teams[1]] : [f2Teams[3], f2Teams[5]];
          picks.forEach((ft, idx) => {
            contractOffers.unshift({
              id: `off-promo-f2-${Date.now()}-${idx}`,
              teamId: ft.id,
              teamName: ft.name,
              targetCategory: 'F2',
              salary: +(0.5 + (3 - Math.min(2, idx)) * 0.2).toFixed(1),
              years: 1,
              role: finalRank === 1 ? 'NUMBER_1' : 'EQUAL',
              minExpectation: 'Top 5 Formule 2',
              expiresRound: totalCalendarRounds + 1,
            });
          });
          newsFeed.unshift({
            id: `news-f2-offers-${Date.now()}`,
            round: summary.round,
            title: `Offres de promotion en Formule 2 !`,
            body: `Classé P${finalRank} en F3, plusieurs écuries FIA F2 te proposent un volant pour ${state.season + 1} !`,
            tag: 'PROMOTION',
          });
        } else if (state.category === 'F2' && finalRank <= 5) {
          const f1Teams = createInitialTeams();
          const picks =
            finalRank === 1
              ? [f1Teams[5], f1Teams[6], f1Teams[7]] // Alpine, Williams, Racing Bulls
              : [f1Teams[7], f1Teams[8], f1Teams[9]]; // RB, Haas, Audi
          picks.slice(0, 2).forEach((ft, idx) => {
            contractOffers.unshift({
              id: `off-promo-f1-${Date.now()}-${idx}`,
              teamId: ft.id,
              teamName: ft.name,
              targetCategory: 'F1',
              salary: +(2.4 + (finalRank === 1 ? 1.2 : 0)).toFixed(1),
              years: 2,
              role: 'NUMBER_2',
              minExpectation: ft.objective.label,
              expiresRound: totalCalendarRounds + 1,
            });
          });
          newsFeed.unshift({
            id: `news-f1-offers-${Date.now()}`,
            round: summary.round,
            title: `LA FORMULE 1 T'OUVRE SES PORTES !`,
            body: `Classé P${finalRank} en F2, des écuries de Formule 1 t'ont envoyé des contrats officiels pour ${state.season + 1} !`,
            tag: 'PROMOTION F1',
          });
        }
      } else if (state.category === 'F1' && state.currentRound >= 4 && state.currentRound % 3 === 1 && contractOffers.length < 2) {
        const sortedTeams = [...teams]
          .filter((t) => t.id !== player.teamId)
          .sort((a, b) => getCarOverall(b.car) - getCarOverall(a.car));

        const eligible = sortedTeams.filter((t) => {
          const ov = getCarOverall(t.car);
          return ov <= player.reputation + 14 && ov >= player.reputation - 12;
        });
        const target = eligible[Math.floor(Math.random() * eligible.length)] ?? sortedTeams[sortedTeams.length - 2];
        if (target && !contractOffers.some((o) => o.teamId === target.id)) {
          const ov = getDriverOverall(player.stats);
          const role = ov >= 88 ? 'NUMBER_1' : ov >= 82 ? 'EQUAL' : 'NUMBER_2';
          const offer: ContractOffer = {
            id: `off-${Date.now()}`,
            teamId: target.id,
            teamName: target.name,
            targetCategory: 'F1',
            salary: +(Math.max(2.2, (ov - 72) * 0.9)).toFixed(1),
            years: 2,
            role,
            minExpectation: target.objective.label,
            expiresRound: state.currentRound + 3,
          };
          contractOffers = [offer, ...contractOffers];
          newsFeed.unshift({
            id: `news-off-${Date.now()}`,
            round: summary.round,
            title: `Offre de contrat : ${target.shortName} s'intéresse à ${player.lastName} !`,
            body: `Salaire proposé : $${offer.salary}M/an (${role}).`,
            tag: 'CONTRAT',
          });
        }
      }
    }
  }

  // === MANAGER FINANCES & ALL TEAMS R&D PROGRESS ===
  for (const team of teams) {
    const isPlayerTeam = team.id === state.playerTeamId;
    const teamResults = summary.results.filter((r) => r.teamId === team.id);
    const teamQualis = summary.qualifying.filter((q) => q.teamId === team.id);
    const bestPos = Math.min(...teamResults.map((r) => (r.dnf ? 20 : r.position)));
    const bothPoints = teamResults.length >= 2 && teamResults.every((r) => !r.dnf && r.position <= 10);
    const anyQ3 = teamQualis.some((q) => q.gridPosition <= 10);

    const stillActive: UpgradeProject[] = [];
    for (const upg of team.activeUpgrades) {
      upg.weeksRemaining -= 1;
      if (upg.weeksRemaining <= 0) {
        const riskFactor =
          upg.riskLevel === 'AGGRESSIVE'
            ? 0.55 + Math.random() * 0.85
            : upg.riskLevel === 'SAFE'
            ? 0.9 + Math.random() * 0.2
            : 0.78 + Math.random() * 0.44;
        const actualGain = +(upg.expectedGain * riskFactor).toFixed(1);
        upg.actualGain = actualGain;
        upg.status = 'COMPLETED';
        team.car[upg.department] = Math.min(99, +(team.car[upg.department] + actualGain).toFixed(1));
        team.completedUpgrades.push(upg);

        if (isPlayerTeam) {
          newsFeed.unshift({
            id: `news-upg-${Date.now()}-${upg.id}`,
            round: summary.round,
            title: `Évolution livrée : ${upg.name} (+${actualGain} pts)`,
            body: `Le département ${DEPARTMENT_INFO[upg.department].label} passe à ${team.car[upg.department].toFixed(1)}/100.`,
            tag: 'R&D',
          });
        }
      } else {
        stillActive.push(upg);
      }
    }
    team.activeUpgrades = stillActive;

    if (!isPlayerTeam && state.category === 'F1' && Math.random() < 0.35) {
      const depts: CarDepartment[] = ['aeroLow', 'aeroHigh', 'dragEfficiency', 'chassis', 'powerUnit', 'reliability'];
      const d = depts[Math.floor(Math.random() * depts.length)];
      const gain = +(0.6 + Math.random() * 1.1).toFixed(1);
      team.car[d] = Math.min(98, +(team.car[d] + gain).toFixed(1));
    }

    if (isPlayerTeam && state.mode === 'manager') {
      let sponsorIncome = 0;
      let bonusIncome = 0;
      const sponsorRelMult = 0.85 + (state.relations.sponsorRating / 100) * 0.3; // Media relations affect sponsor cash!
      for (const sp of team.sponsors) {
        sponsorIncome += sp.perRacePayout * sponsorRelMult;
        const hit =
          (sp.bonusTargetType === 'WIN' && bestPos === 1) ||
          (sp.bonusTargetType === 'PODIUM' && bestPos <= 3) ||
          (sp.bonusTargetType === 'TOP5' && bestPos <= 5) ||
          (sp.bonusTargetType === 'POINTS' && bestPos <= 10) ||
          (sp.bonusTargetType === 'BOTH_POINTS' && bothPoints) ||
          (sp.bonusTargetType === 'Q3' && anyQ3);
        if (hit) bonusIncome += sp.bonusPayout;
      }

      const racePoints = teamResults.reduce((s, r) => s + r.points, 0);
      const prizePayout = +(0.8 + racePoints * 0.14).toFixed(2);
      const teamDrivers = drivers.filter((d) => d.teamId === team.id);
      const staffSalariesPerRace =
        (team.staff.technicalDirector.salary +
          team.staff.headOfAero.salary +
          team.staff.chiefStrategist.salary +
          teamDrivers.reduce((s, d) => s + d.salary, 0)) /
        totalCalendarRounds;

      const netSponsor = +(sponsorIncome + bonusIncome).toFixed(2);
      const salaryCost = +staffSalariesPerRace.toFixed(2);

      team.budget = +(team.budget + netSponsor + prizePayout - salaryCost).toFixed(2);
      team.costCapUsed = +(team.costCapUsed + salaryCost * 0.45).toFixed(2);

      transactions.unshift(
        {
          id: `tx-sp-${summary.round}`,
          round: summary.round,
          label: `Sponsors GP ${summary.round}${bonusIncome > 0 ? ` (+$${bonusIncome.toFixed(1)}M bonus)` : ''}`,
          amount: netSponsor,
          category: 'SPONSOR',
        },
        {
          id: `tx-pr-${summary.round}`,
          round: summary.round,
          label: `Prime FOM (${racePoints} pts marqués)`,
          amount: prizePayout,
          category: 'PRIZE',
        },
        {
          id: `tx-sal-${summary.round}`,
          round: summary.round,
          label: `Masse salariale Pilotes & Staff (GP ${summary.round})`,
          amount: -salaryCost,
          category: 'SALARY',
        }
      );

      const sortedConstructors = Object.entries(constructorStandings).sort((a, b) => b[1] - a[1]);
      const curRank = sortedConstructors.findIndex(([tid]) => tid === team.id) + 1;
      if (curRank <= team.objective.targetConstructorPos) {
        team.boardConfidence = Math.min(100, team.boardConfidence + 3);
      } else {
        team.boardConfidence = Math.max(20, team.boardConfidence - 3);
      }
    }
  }

  // Update championship titles count on final round
  if (isLastRound) {
    const champId = Object.entries(driverStandings).sort((a, b) => b[1] - a[1])[0]?.[0];
    if (champId) {
      const champDrv = drivers.find((d) => d.id === champId);
      if (champDrv) champDrv.careerStats.titles = (champDrv.careerStats.titles ?? 0) + 1;
    }
  }

  // Update Rivalry Tracker H2H!
  let nextRivalry = state.rivalry ? { ...state.rivalry } : null;
  let nextRelations = { ...state.relations };
  if (nextRivalry) {
    const rivalRes = summary.results.find((r) => r.driverId === nextRivalry!.rivalDriverId);
    let myBestPos = 22;
    if (state.mode === 'driver' && state.playerDriverId) {
      const pr = summary.results.find((r) => r.driverId === state.playerDriverId);
      myBestPos = pr && !pr.dnf ? pr.position : 22;
    } else {
      const trs = summary.results.filter((r) => r.teamId === state.playerTeamId && !r.dnf);
      if (trs.length > 0) myBestPos = Math.min(...trs.map((r) => r.position));
    }
    const rivalPos = rivalRes && !rivalRes.dnf ? rivalRes.position : 22;

    if (myBestPos < rivalPos) {
      nextRivalry.playerWins += 1;
      nextRivalry.tension = Math.min(100, nextRivalry.tension + 5);
      nextRelations.fanHype = Math.min(100, nextRelations.fanHype + 3);
      nextRelations.teamTrust = Math.min(100, nextRelations.teamTrust + 2);
      if (state.mode === 'driver' && state.playerDriverId) {
        const p = drivers.find((d) => d.id === state.playerDriverId);
        if (p) {
          const totalXp = (p.xp ?? 0) + 65;
          p.skillPoints = (p.skillPoints ?? 0) + Math.floor(totalXp / 350);
          p.xp = totalXp % 350;
        }
      }
    } else if (rivalPos < myBestPos) {
      nextRivalry.rivalWins += 1;
      nextRivalry.tension = Math.min(100, nextRivalry.tension + 6);
    }
  }

  // === PERSONAL WEALTH, SALARY, PASSIVE INVESTMENTS & LIFESTYLE PERKS ===
  const pf = state.personalFinances;
  const personalTxs: PersonalTransaction[] = [...pf.transactions];
  let personalCash = pf.cash;
  let totalEarned = pf.totalEarned;
  const calLen = Math.max(6, state.calendarCircuitIds.length);

  // Sync driver salary from active contract
  const playerDriverObj = state.playerDriverId
    ? drivers.find((d) => d.id === state.playerDriverId)
    : null;
  const annualPersonalSalary =
    state.mode === 'driver' && playerDriverObj
      ? Math.max(0.25, playerDriverObj.salary)
      : pf.annualPersonalSalary;

  const gpSalary = +(annualPersonalSalary / calLen).toFixed(2);
  personalCash = +(personalCash + gpSalary).toFixed(2);
  totalEarned = +(totalEarned + gpSalary).toFixed(2);
  personalTxs.unshift({
    id: `ptx-sal-${summary.season}-${summary.round}`,
    round: summary.round,
    season: summary.season,
    label: `Salaire personnel GP (${summary.gpName})`,
    amount: gpSalary,
    category: 'SALARY',
  });

  // Result bonus & Personal Sponsor cash payout
  let playerGotPodium = false;
  let personalBonus = 0;
  const catScale = state.category === 'F1' ? 1 : state.category === 'F2' ? 0.35 : 0.15;
  if (state.mode === 'driver' && state.playerDriverId) {
    const pr = summary.results.find((r) => r.driverId === state.playerDriverId);
    if (pr && !pr.dnf) {
      if (pr.position === 1) {
        personalBonus += +(0.55 * catScale).toFixed(2);
        playerGotPodium = true;
      } else if (pr.position <= 3) {
        personalBonus += +(0.28 * catScale).toFixed(2);
        playerGotPodium = true;
      } else if (pr.position <= 10) {
        personalBonus += +(0.1 * catScale).toFixed(2);
      }
    }
    const activeSponsorCash = +(
      state.personalSponsors.filter((s) => s.active).length *
      0.14 *
      catScale
    ).toFixed(2);
    personalBonus = +(personalBonus + activeSponsorCash).toFixed(2);
  } else {
    const trs = summary.results.filter((r) => r.teamId === state.playerTeamId && !r.dnf);
    const bestP = trs.length > 0 ? Math.min(...trs.map((r) => r.position)) : 20;
    if (bestP === 1) {
      personalBonus += 0.6;
      playerGotPodium = true;
    } else if (bestP <= 3) {
      personalBonus += 0.3;
      playerGotPodium = true;
    } else if (bestP <= 10) {
      personalBonus += 0.12;
    }
  }

  if (personalBonus > 0) {
    personalCash = +(personalCash + personalBonus).toFixed(2);
    totalEarned = +(totalEarned + personalBonus).toFixed(2);
    personalTxs.unshift({
      id: `ptx-bon-${summary.season}-${summary.round}`,
      round: summary.round,
      season: summary.season,
      label: playerGotPodium
        ? `Prime Podium / Sponsors perso (${summary.gpName})`
        : `Prime Points / Sponsors perso (${summary.gpName})`,
      amount: personalBonus,
      category: 'BONUS',
    });
  }

  // Update Investments (dividends + dynamic market price movement + occasional Market Shock / Boom!)
  let totalDividends = 0;
  const extraArticles: PressArticle[] = [];
  const decayNotes: string[] = [];

  const nextInvestments = pf.investments.map((holding) => {
    const asset = INVESTMENT_ASSETS.find((a) => a.id === holding.assetId);
    if (!asset) return holding;
    const hypeBoost = asset.scalesWithHype && nextRelations.fanHype >= 70 ? 1.35 : 1;
    const podiumBoost = asset.scalesWithPodium && playerGotPodium ? 1.5 : 1;
    const dividend = +(
      asset.baseDividendPerRace *
      holding.stakes *
      hypeBoost *
      podiumBoost
    ).toFixed(2);
    totalDividends = +(totalDividends + dividend).toFixed(2);

    // Market price swing + realistic volatility shock/boom chance (22% on volatile assets)
    let shockPct = 0;
    if (asset.volatility >= 0.08 && Math.random() < 0.22) {
      const isBoom = Math.random() < 0.48;
      shockPct = isBoom ? 0.16 + Math.random() * 0.08 : -(0.14 + Math.random() * 0.08);
      decayNotes.push(
        isBoom
          ? `📈 Boom marché : ${asset.name} bondit (${Math.round(shockPct * 100)}%) !`
          : `📉 Correction marché : ${asset.name} recule (${Math.round(shockPct * 100)}%) !`
      );
      extraArticles.push({
        id: `art-mkt-${asset.id}-${Date.now()}`,
        round: summary.round,
        season: summary.season,
        outlet: 'F1 Business & Paddock',
        tag: 'LIFESTYLE',
        headline: isBoom
          ? `JACKPOT BUSINESS : « ${asset.name} » de ${state.managerName} s'envole en bourse !`
          : `TURBULENCES MARCHÉ : « ${asset.name} » subit une correction de ${Math.abs(Math.round(shockPct * 100))}%`,
        lead: isBoom
          ? `La forte visibilité de ${state.managerName} dope la valorisation de son portefeuille personnel.`
          : `Un coup de froid sectoriel pèse temporairement sur la valorisation — occasion d'acheter bas ou de sécuriser ?`,
      });
    }

    const drift = 0.008 + (asset.scalesWithPodium && playerGotPodium ? 0.03 : 0);
    const rawPct = drift + shockPct + (Math.random() * 2 - 1) * asset.volatility;
    const nextPrice = Math.max(
      +(asset.basePrice * 0.5).toFixed(2),
      Math.min(+(asset.basePrice * 2.5).toFixed(2), +(holding.currentPrice * (1 + rawPct)).toFixed(2))
    );
    const changePct = +(((nextPrice - holding.currentPrice) / holding.currentPrice) * 100).toFixed(1);

    return {
      ...holding,
      currentPrice: nextPrice,
      lastChangePct: changePct,
      totalDividendsEarned: +(holding.totalDividendsEarned + dividend).toFixed(2),
    };
  });

  // === CONTRACT CLAUSE WIN / PODIUM BONUS + MID-SEASON BOARD REVIEW ===
  let nextClause = state.contractClause ? { ...state.contractClause } : null;
  const myMainRes =
    state.mode === 'driver' && state.playerDriverId
      ? summary.results.find((r) => r.driverId === state.playerDriverId)
      : summary.results
          .filter((r) => r.teamId === state.playerTeamId)
          .sort((a, b) => (a.dnf ? 99 : a.position) - (b.dnf ? 99 : b.position))[0];

  if (nextClause && myMainRes && !myMainRes.dnf) {
    if (myMainRes.position === 1 && nextClause.winBonus > 0) {
      personalCash = +(personalCash + nextClause.winBonus).toFixed(2);
      totalEarned = +(totalEarned + nextClause.winBonus).toFixed(2);
      personalTxs.unshift({
        id: `ptx-clw-${summary.round}`,
        round: summary.round,
        season: summary.season,
        label: `Clause Contrat : Prime Victoire (${summary.gpName})`,
        amount: nextClause.winBonus,
        category: 'BONUS',
      });
    } else if (myMainRes.position <= 3 && nextClause.podiumBonus > 0) {
      personalCash = +(personalCash + nextClause.podiumBonus).toFixed(2);
      totalEarned = +(totalEarned + nextClause.podiumBonus).toFixed(2);
      personalTxs.unshift({
        id: `ptx-clp-${summary.round}`,
        round: summary.round,
        season: summary.season,
        label: `Clause Contrat : Prime Podium (${summary.gpName})`,
        amount: nextClause.podiumBonus,
        category: 'BONUS',
      });
    }
  }

  // Mid-season board checkpoint
  if (nextClause && !nextClause.midSeasonChecked && summary.round >= Math.floor(calLen / 2)) {
    nextClause.midSeasonChecked = true;
    const mySeasonPts =
      state.mode === 'driver' && state.playerDriverId
        ? driverStandings[state.playerDriverId] ?? 0
        : constructorStandings[state.playerTeamId] ?? 0;
    if (mySeasonPts >= nextClause.midSeasonTargetPts) {
      nextRelations.teamTrust = Math.min(100, nextRelations.teamTrust + 6);
      decayNotes.push(
        `✅ Bilan mi-saison validé (${mySeasonPts}/${nextClause.midSeasonTargetPts} pts) : +6 Confiance Direction.`
      );
    } else {
      nextRelations.teamTrust = Math.max(15, nextRelations.teamTrust - 9);
      decayNotes.push(
        `⚠️ Bilan mi-saison sous l'objectif (${mySeasonPts}/${nextClause.midSeasonTargetPts} pts) : -9 Confiance Direction !`
      );
      extraArticles.push({
        id: `art-mid-${Date.now()}`,
        round: summary.round,
        season: summary.season,
        outlet: 'Sky Sports F1',
        tag: 'UNE',
        headline: `PRESSION SUR ${state.managerName.toUpperCase()} À LA MI-SAISON !`,
        lead: `Avec ${mySeasonPts} pts pour un objectif de ${nextClause.midSeasonTargetPts} pts, la direction attend un sursaut rapide sur la seconde moitié de saison.`,
      });
    }
  }

  // === ENGINEER TACTICAL PLAN EVALUATION ===
  if (myMainRes && !myMainRes.dnf) {
    const beatGrid = myMainRes.positionsGained >= 1 || myMainRes.position <= 8;
    if (beatGrid) {
      nextRelations.engineerRelation = Math.min(100, nextRelations.engineerRelation + 4);
      decayNotes.push(
        `🎧 Plan tactique (${state.selectedTacticalPlan}) réussi avec ton ingénieur (+4 Complicité).`
      );
    }
  }

  // === NATURAL WEEKLY DECAY (ANTI-100/100 BALANCING!) ===
  const decayMetric = (val: number): number => {
    if (val >= 90) return Math.max(0, val - 4);
    if (val >= 78) return Math.max(0, val - 3);
    if (val >= 66) return Math.max(0, val - 2);
    return val;
  };
  nextRelations.fanHype = decayMetric(nextRelations.fanHype);
  nextRelations.teamTrust = decayMetric(nextRelations.teamTrust);
  nextRelations.engineerRelation = decayMetric(nextRelations.engineerRelation);
  nextRelations.teammateRelation = decayMetric(nextRelations.teammateRelation);
  nextRelations.sponsorRating = decayMetric(nextRelations.sponsorRating);
  decayNotes.push(`⏳ Érosion naturelle entre GP : les jauges >65 reculent de -2 à -4 pts si tu ne les entretiens pas.`);

  // Poor result / Luxury Backlash realism!
  const ownsHighLuxury =
    pf.ownedLifestyleIds.includes('lux-yacht') ||
    pf.ownedLifestyleIds.includes('lux-jet') ||
    pf.ownedLifestyleIds.includes('lux-monaco-apt');
  const poorFinish = Boolean(myMainRes && (myMainRes.dnf || myMainRes.position >= 12));
  if (poorFinish) {
    nextRelations.fanHype = Math.max(10, nextRelations.fanHype - 3);
    nextRelations.teamTrust = Math.max(10, nextRelations.teamTrust - 3);
    if (ownsHighLuxury) {
      nextRelations.teamTrust = Math.max(10, nextRelations.teamTrust - 4);
      nextRelations.engineerRelation = Math.max(15, nextRelations.engineerRelation - 3);
      decayNotes.push(
        `🛥️ Critiques Paddock : résultat décevant malgré ton train de vie luxueux (-4 Confiance, -3 Ingénieur).`
      );
      extraArticles.push({
        id: `art-backlash-${Date.now()}`,
        round: summary.round,
        season: summary.season,
        outlet: 'Auto Motor und Sport',
        tag: 'LIFESTYLE',
        headline: `POLÉMIQUE : ${state.managerName.toUpperCase()} TROP DISTRAIT PAR SON TRAIN DE VIE ?`,
        lead: `Après un dimanche compliqué au ${summary.gpName}, plusieurs anciens pilotes pointent du doigt les apparitions VIP à Monaco.`,
      });
    }
  }

  // === ENERGY / MENTAL FORM DRAIN AFTER RACING A GP ===
  const hasJetOrCryo =
    pf.ownedLifestyleIds.includes('lux-jet') || pf.ownedLifestyleIds.includes('perf-cryo');
  const isWetRace = /(pluie|humide|orage|inter|wet)/i.test(summary.weatherSummary);
  const energyDrain = (isWetRace ? 18 : 14) - (hasJetOrCryo ? 4 : 0);
  let nextEnergy = Math.max(18, Math.min(100, (state.energy ?? 84) - energyDrain));
  decayNotes.push(
    `🔋 Fatigue GP : -${energyDrain}% Énergie (reste ${nextEnergy}%${nextEnergy < 45 ? ' — Pense au repos !' : ''}).`
  );

  // === RECORD TROPHIES (WIN / PODIUM / POLE / TRACK RECORD / TITLE) ===
  const nextTrophies: TrophyRecord[] = [...(state.trophies ?? [])];
  if (myMainRes && !myMainRes.dnf) {
    if (myMainRes.position === 1) {
      nextTrophies.unshift({
        id: `tr-win-${summary.season}-${summary.round}`,
        season: summary.season,
        round: summary.round,
        gpName: summary.gpName,
        category: summary.category,
        type: 'WIN',
        detail: `Victoire en ${summary.category} (Grille P${myMainRes.gridPosition})`,
      });
    } else if (myMainRes.position <= 3) {
      nextTrophies.unshift({
        id: `tr-pod-${summary.season}-${summary.round}`,
        season: summary.season,
        round: summary.round,
        gpName: summary.gpName,
        category: summary.category,
        type: 'PODIUM',
        detail: `Podium P${myMainRes.position} au ${summary.gpName}`,
      });
    }
  }
  const poleEntry = summary.qualifying.find((q) => q.rawPosition === 1);
  if (
    poleEntry &&
    ((state.mode === 'driver' && poleEntry.driverId === state.playerDriverId) ||
      (state.mode === 'manager' && poleEntry.teamId === state.playerTeamId))
  ) {
    nextTrophies.unshift({
      id: `tr-pole-${summary.season}-${summary.round}`,
      season: summary.season,
      round: summary.round,
      gpName: summary.gpName,
      category: summary.category,
      type: 'POLE',
      detail: `Pole Position Q3 au ${summary.gpName}`,
    });
  }
  if (
    summary.brokenRecord &&
    summary.fastestLapDriverId &&
    ((state.mode === 'driver' && summary.fastestLapDriverId === state.playerDriverId) ||
      (state.mode === 'manager' &&
        summary.results.find((r) => r.driverId === summary.fastestLapDriverId)?.teamId ===
          state.playerTeamId))
  ) {
    nextTrophies.unshift({
      id: `tr-rec-${summary.season}-${summary.round}`,
      season: summary.season,
      round: summary.round,
      gpName: summary.gpName,
      category: summary.category,
      type: 'RECORD',
      detail: `Nouveau record absolu du circuit !`,
    });
  }
  if (isLastRound) {
    const wdcTop = Object.entries(driverStandings).sort((a, b) => b[1] - a[1])[0]?.[0];
    const wccTop = Object.entries(constructorStandings).sort((a, b) => b[1] - a[1])[0]?.[0];
    if (
      (state.mode === 'driver' && wdcTop === state.playerDriverId) ||
      (state.mode === 'manager' && wccTop === state.playerTeamId)
    ) {
      nextTrophies.unshift({
        id: `tr-title-${summary.season}`,
        season: summary.season,
        round: summary.round,
        gpName: `Championnat ${summary.category} ${summary.season}`,
        category: summary.category,
        type: 'TITLE',
        detail: `Titre de Champion ${summary.category} ${summary.season} !`,
      });
    }
  }

  // === ACTIVE FIA RULES BONUS POINTS (POINTS_TOP12 & FL_2PTS) ===
  if (state.activeFiaRules.includes('POINTS_TOP12')) {
    summary.results.forEach((r) => {
      if (!r.dnf && (r.position === 11 || r.position === 12)) {
        const extra = r.position === 11 ? 2 : 1;
        driverStandings[r.driverId] = (driverStandings[r.driverId] ?? 0) + extra;
        constructorStandings[r.teamId] = (constructorStandings[r.teamId] ?? 0) + extra;
      }
    });
  }
  if (state.activeFiaRules.includes('FL_2PTS') && summary.fastestLapDriverId) {
    const flRes = summary.results.find((r) => r.driverId === summary.fastestLapDriverId);
    if (flRes && !flRes.dnf && flRes.position <= 10) {
      driverStandings[flRes.driverId] = (driverStandings[flRes.driverId] ?? 0) + 1;
      constructorStandings[flRes.teamId] = (constructorStandings[flRes.teamId] ?? 0) + 1;
    }
  }

  // === DRIVER TRAITS AUTO-UNLOCK + #1 R&D PREFERENCE ===
  const nextTraits: DriverTraitId[] = [...(state.unlockedTraits ?? [])];
  if (state.mode === 'driver' && playerDriverObj) {
    const tryUnlock = (id: DriverTraitId, cond: boolean) => {
      if (cond && !nextTraits.includes(id)) {
        nextTraits.push(id);
        const meta = DRIVER_TRAITS.find((t) => t.id === id);
        if (meta) {
          decayNotes.push(`🧠 Trait Pilote débloqué : ${meta.icon} ${meta.name} (${meta.bonusLabel}) !`);
          extraArticles.push({
            id: `art-trait-${id}-${Date.now()}`,
            round: summary.round,
            season: summary.season,
            outlet: "L'Équipe Motorsport",
            tag: 'ANALYSE',
            headline: `TRAIT SIGNATURE : ${playerDriverObj.lastName.toUpperCase()} DEVIENT « ${meta.name.toUpperCase()} » !`,
            lead: `Grâce à ses performances en piste, le pilote débloque un atout permanent : ${meta.bonusLabel}.`,
          });
        }
      }
    };
    const isWet = /(pluie|humide|orage|inter|wet)/i.test(summary.weatherSummary);
    const poleDrv = summary.qualifying.find((q) => q.rawPosition === 1)?.driverId;
    tryUnlock(
      'RAIN_MASTER',
      (isWet && Boolean(myMainRes && !myMainRes.dnf && myMainRes.position <= 5)) ||
        playerDriverObj.stats.wetSkill >= 86
    );
    tryUnlock(
      'TIRE_WHISPERER',
      playerDriverObj.stats.tireManagement >= 85 ||
        (Boolean(myMainRes && !myMainRes.dnf && myMainRes.pitStops <= 1 && myMainRes.position <= 8))
    );
    tryUnlock(
      'MR_SATURDAY',
      poleDrv === playerDriverObj.id || playerDriverObj.stats.qualiPace >= 86
    );
    tryUnlock(
      'LATE_BRAKER',
      Boolean(myMainRes && !myMainRes.dnf && myMainRes.overtakesMade >= 4) ||
        playerDriverObj.stats.racecraft >= 86
    );
    tryUnlock(
      'SC_ICE',
      summary.safetyCarCount >= 1 && Boolean(myMainRes && !myMainRes.dnf && myMainRes.position <= 3)
    );

    if (state.driverRdPreference && summary.round % 2 === 0) {
      const pTeam = teams.find((t) => t.id === state.playerTeamId);
      if (pTeam) {
        pTeam.car[state.driverRdPreference] = Math.min(
          99,
          +(pTeam.car[state.driverRdPreference] + 0.4).toFixed(1)
        );
      }
    }
  }

  // === MANAGER SPARE PARTS, GARDENING LEAVE STAFF & FIA COMMISSION ===
  let nextSpareParts = { ...state.spareParts };
  let nextPendingStaff = [...(state.pendingStaffArrivals ?? [])];
  let nextFiaVote = state.pendingFiaVote;
  const nextEngineRacesLeft = Math.max(0, (state.engineContractRacesLeft ?? 12) - 1);

  if (state.mode === 'manager') {
    const teamCrashDnfs = summary.results.filter(
      (r) =>
        r.teamId === state.playerTeamId &&
        r.dnf &&
        /(sortie|mur|contact|collision|accident|crash)/i.test(r.dnfReason ?? '')
    );
    if (teamCrashDnfs.length > 0) {
      nextSpareParts.frontWings = Math.max(0, nextSpareParts.frontWings - teamCrashDnfs.length);
      nextSpareParts.floors = Math.max(0, nextSpareParts.floors - teamCrashDnfs.length);
      decayNotes.push(
        `💥 Crash en course : -${teamCrashDnfs.length} Aileron(s) & Fond(s) Plat(s) consommés du stock usine !`
      );
      if (nextSpareParts.frontWings === 0) {
        decayNotes.push(`⚠️ Stock d’ailerons à ZÉRO ! Fabrique des pièces en R&D avant le prochain GP.`);
      }
    }

    // Generate a 1-copy Prototype Upgrade every 2 rounds if none pending
    if (!nextSpareParts.pendingPrototype && summary.round % 2 === 0) {
      const depts: CarDepartment[] = ['aeroHigh', 'aeroLow', 'chassis', 'dragEfficiency'];
      const chosenDept = depts[(summary.round + summary.season) % depts.length];
      nextSpareParts.pendingPrototype = {
        id: `proto-${summary.season}-${summary.round}`,
        dept: chosenDept,
        label: `Prototype ${DEPARTMENT_INFO[chosenDept].label} (1 seul exemplaire prêt !)`,
        gain: 1.3,
      };
    }

    // Deliver Gardening Leave staff arrivals
    const arrived = nextPendingStaff.filter(
      (a) => a.arrivesAtSeason < state.season || a.arrivesAtRound <= summary.round + 1
    );
    nextPendingStaff = nextPendingStaff.filter((a) => !arrived.includes(a));
    const mTeam = teams.find((t) => t.id === state.playerTeamId);
    if (mTeam && arrived.length > 0) {
      arrived.forEach(({ candidate }) => {
        if (candidate.role === 'raceEngineer') {
          mTeam.staff.raceEngineer = {
            name: candidate.name,
            nickname: candidate.name.split(' ')[0],
            rating: candidate.rating,
          };
        } else {
          mTeam.staff[candidate.role] = {
            name: candidate.name,
            rating: candidate.rating,
            salary: candidate.salary,
          };
        }
        decayNotes.push(`🧑‍🔬 Fin de Gardening Leave : ${candidate.name} (${candidate.roleLabel} ${candidate.rating}) rejoint l'usine !`);
        extraArticles.push({
          id: `art-staff-${candidate.id}-${Date.now()}`,
          round: summary.round,
          season: summary.season,
          outlet: 'Motorsport.com',
          tag: 'TECHNIQUE',
          headline: `OFFICIEL : ${candidate.name.toUpperCase()} PREND SES FONCTIONS CHEZ ${mTeam.shortName.toUpperCase()} !`,
          lead: `Après sa période de gardening leave, le ${candidate.roleLabel} (note ${candidate.rating}/99) intègre le département technique.`,
        });
      });
    }

    if (!nextFiaVote && (summary.round === 4 || summary.round === 8)) {
      nextFiaVote = createFiaCommissionVote(state.season, summary.round + 1);
    }
  }

  // === SIMULATE OWNED JUNIOR TEAM (F3 / F2) RACE ===
  let nextJuniorTeam: JuniorTeamState | null = state.juniorTeam
    ? {
        ...state.juniorTeam,
        drivers: state.juniorTeam.drivers.map((d) => ({ ...d })),
      }
    : null;
  if (nextJuniorTeam) {
    const ptsTable = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
    let jrRacePts = 0;
    const summaries: string[] = [];
    nextJuniorTeam.drivers.forEach((jd) => {
      const perf = jd.rating + nextJuniorTeam!.level * 3 + (Math.random() * 14 - 7);
      const pos = Math.max(1, Math.min(20, Math.round(21 - (perf - 62) * 0.52)));
      const pts = pos <= 10 ? ptsTable[pos - 1] : 0;
      jd.points += pts;
      jrRacePts += pts;
      if (Math.random() < 0.35 && jd.rating < 88) jd.rating += 1;
      summaries.push(`${jd.name.split(' ')[1] ?? jd.name} P${pos}`);
    });
    nextJuniorTeam.teamPoints += jrRacePts;
    nextJuniorTeam.standingsPos = Math.max(
      1,
      Math.min(10, 10 - Math.floor(nextJuniorTeam.teamPoints / Math.max(12, summary.round * 9)))
    );
    const jrProfit = +(
      (nextJuniorTeam.category === 'F2' ? 0.36 : 0.2) +
      nextJuniorTeam.level * 0.05 +
      jrRacePts * 0.008
    ).toFixed(2);
    nextJuniorTeam.totalProfit = +(nextJuniorTeam.totalProfit + jrProfit).toFixed(2);
    nextJuniorTeam.lastRaceSummary = `${summary.gpName} (${nextJuniorTeam.category}) : ${summaries.join(' & ')} (+${jrRacePts} pts, +$${jrProfit.toFixed(2)}M)`;
    personalCash = +(personalCash + jrProfit).toFixed(2);
    totalEarned = +(totalEarned + jrProfit).toFixed(2);
    personalTxs.unshift({
      id: `ptx-jr-${summary.season}-${summary.round}`,
      round: summary.round,
      season: summary.season,
      label: `Bénéfices ${nextJuniorTeam.name} (${nextJuniorTeam.category})`,
      amount: jrProfit,
      category: 'DIVIDEND',
    });
  }

  if (totalDividends > 0) {
    personalCash = +(personalCash + totalDividends).toFixed(2);
    totalEarned = +(totalEarned + totalDividends).toFixed(2);
    personalTxs.unshift({
      id: `ptx-div-${summary.season}-${summary.round}`,
      round: summary.round,
      season: summary.season,
      label: `Dividendes, Loyers & Business (${nextInvestments.length} actif(s))`,
      amount: totalDividends,
      category: 'DIVIDEND',
    });
  }

  // Apply Lifestyle upkeep & per-race Performance/Luxury perks!
  let totalUpkeep = 0;
  let lifestyleXpBonus = 0;
  pf.ownedLifestyleIds.forEach((itemId) => {
    const item = LIFESTYLE_ITEMS.find((i) => i.id === itemId);
    if (!item) return;
    totalUpkeep = +(totalUpkeep + item.upkeepPerRace).toFixed(2);
    if (item.perRaceEffects) {
      lifestyleXpBonus += item.perRaceEffects.xpBonus ?? 0;
      if (item.perRaceEffects.fanHype) {
        nextRelations.fanHype = Math.min(100, nextRelations.fanHype + item.perRaceEffects.fanHype);
      }
      if (item.perRaceEffects.sponsorRating) {
        nextRelations.sponsorRating = Math.min(
          100,
          nextRelations.sponsorRating + item.perRaceEffects.sponsorRating
        );
      }
      if (item.perRaceEffects.engineerRelation) {
        nextRelations.engineerRelation = Math.min(
          100,
          nextRelations.engineerRelation + item.perRaceEffects.engineerRelation
        );
      }
    }
  });

  if (totalUpkeep > 0) {
    personalCash = Math.max(0, +(personalCash - totalUpkeep).toFixed(2));
    personalTxs.unshift({
      id: `ptx-upk-${summary.season}-${summary.round}`,
      round: summary.round,
      season: summary.season,
      label: `Frais d’entretien Style de Vie & Entourage`,
      amount: -totalUpkeep,
      category: 'LIFESTYLE',
    });
  }

  if (lifestyleXpBonus > 0 && state.mode === 'driver' && playerDriverObj) {
    const totalXp = (playerDriverObj.xp ?? 0) + lifestyleXpBonus;
    playerDriverObj.skillPoints = (playerDriverObj.skillPoints ?? 0) + Math.floor(totalXp / 350);
    playerDriverObj.xp = totalXp % 350;
  }

  // Apply Driver Personal Life passive bonuses (Couple, Residence City, Hobby, Pet, Style)
  let extraPrestige = 0;
  if (state.mode === 'driver' && pf.personalLife) {
    const pLife = pf.personalLife;
    const relMeta = RELATIONSHIP_OPTIONS.find((r) => r.id === pLife.relationship);
    const resMeta = RESIDENCE_OPTIONS.find((r) => r.id === pLife.residence);
    const petMeta = PET_OPTIONS.find((p) => p.id === (pLife.pet ?? 'NONE'));
    const styleMeta = STYLE_OPTIONS.find((s) => s.id === (pLife.style ?? 'MINIMAL'));

    let extraEnergy =
      (relMeta?.energyPerRace ?? 0) +
      (resMeta?.energyPerRace ?? 0) +
      (petMeta?.energyPerRace ?? 0);
    let extraXp = styleMeta?.xpPerRace ?? 0;

    if (pLife.relationship === 'SINGLE_FOCUS') extraXp += 35;
    if (pLife.residence === 'LONDON') {
      extraXp += 25;
      nextRelations.engineerRelation = Math.min(100, nextRelations.engineerRelation + 2);
    }

    if (pLife.hobby === 'SIMRACING') {
      extraXp += 45;
      nextRelations.fanHype = Math.min(100, nextRelations.fanHype + 1);
    } else if (pLife.hobby === 'PADEL') {
      extraEnergy += 4;
      nextRelations.teammateRelation = Math.min(100, nextRelations.teammateRelation + 1);
    } else if (pLife.hobby === 'TRIATHLON') {
      extraEnergy += 6;
      extraXp += 25;
    } else if (pLife.hobby === 'FASHION') {
      nextRelations.fanHype = Math.min(100, nextRelations.fanHype + 3);
      nextRelations.sponsorRating = Math.min(100, nextRelations.sponsorRating + 2);
    } else if (pLife.hobby === 'CHARITY') {
      nextRelations.teamTrust = Math.min(100, nextRelations.teamTrust + 2);
      nextRelations.sponsorRating = Math.min(100, nextRelations.sponsorRating + 2);
    }

    if (petMeta) {
      if (petMeta.id === 'NONE') extraXp += 15;
      if (petMeta.id === 'HORSE') extraPrestige += 2;
      nextRelations.fanHype = Math.min(100, nextRelations.fanHype + petMeta.hypePerRace);
      nextRelations.sponsorRating = Math.min(100, nextRelations.sponsorRating + petMeta.sponsorPerRace);
      nextRelations.teammateRelation = Math.min(100, nextRelations.teammateRelation + petMeta.teammatePerRace);
    }

    if (styleMeta) {
      if (styleMeta.id === 'VINTAGE_ICON') extraPrestige += 1;
      nextRelations.fanHype = Math.min(100, nextRelations.fanHype + styleMeta.hypePerRace);
      nextRelations.sponsorRating = Math.min(100, nextRelations.sponsorRating + styleMeta.sponsorPerRace);
      nextRelations.engineerRelation = Math.min(100, nextRelations.engineerRelation + styleMeta.engineerPerRace);
      nextRelations.teamTrust = Math.min(100, nextRelations.teamTrust + styleMeta.trustPerRace);
    }

    if (relMeta) {
      nextRelations.fanHype = Math.max(0, Math.min(100, nextRelations.fanHype + relMeta.hypePerRace));
      nextRelations.engineerRelation = Math.min(100, nextRelations.engineerRelation + relMeta.engineerPerRace);
      nextRelations.sponsorRating = Math.min(100, nextRelations.sponsorRating + relMeta.sponsorPerRace);
    }
    if (resMeta) {
      nextRelations.fanHype = Math.min(100, nextRelations.fanHype + resMeta.hypePerRace);
      nextRelations.sponsorRating = Math.min(100, nextRelations.sponsorRating + resMeta.sponsorPerRace);
    }

    const lifeCashBonus = +(
      (relMeta?.cashPerRace ?? 0) +
      (pLife.residence === 'MONACO' ? 0.08 : pLife.residence === 'GENEVA' ? 0.09 : 0)
    ).toFixed(2);
    if (lifeCashBonus > 0) {
      personalCash = +(personalCash + lifeCashBonus).toFixed(2);
      totalEarned = +(totalEarned + lifeCashBonus).toFixed(2);
    }

    if (extraEnergy !== 0) {
      nextEnergy = Math.max(15, Math.min(100, nextEnergy + extraEnergy));
    }

    if (extraXp > 0 && playerDriverObj) {
      const totalXp = (playerDriverObj.xp ?? 0) + extraXp;
      playerDriverObj.skillPoints = (playerDriverObj.skillPoints ?? 0) + Math.floor(totalXp / 350);
      playerDriverObj.xp = totalXp % 350;
    }
  }

  const nextPersonalFinances: PersonalFinances = {
    ...pf,
    cash: personalCash,
    prestige: pf.prestige + extraPrestige,
    annualPersonalSalary,
    investments: nextInvestments,
    totalEarned: +totalEarned.toFixed(2),
    transactions: personalTxs.slice(0, 50),
  };

  // === MYTHIC CIRCUIT BONUSES (Monaco Yacht VIP & Monza Ferrari Tifosi) ===
  if (
    summary.circuitId === 'monaco' &&
    (pf.ownedLifestyleIds.includes('lux-yacht') || pf.ownedLifestyleIds.includes('lux-monaco-apt'))
  ) {
    personalCash = +(personalCash + 0.4).toFixed(2);
    totalEarned = +(totalEarned + 0.4).toFixed(2);
    nextRelations.sponsorRating = Math.min(100, nextRelations.sponsorRating + 8);
    nextRelations.fanHype = Math.min(100, nextRelations.fanHype + 6);
    personalTxs.unshift({
      id: `ptx-monvip-${summary.season}`,
      round: summary.round,
      season: summary.season,
      label: 'Soirée Yacht & Business Port Hercule (Monaco)',
      amount: 0.4,
      category: 'BONUS',
    });
    decayNotes.push('🛥️ Bonus Monaco VIP : +$0.40M Perso, +8 Sponsors & +6 Hype !');
  }
  if (summary.circuitId === 'monza' && state.playerTeamId === 'ferrari' && playerGotPodium) {
    nextRelations.fanHype = Math.min(100, nextRelations.fanHype + 8);
    decayNotes.push('🔴 Ferveur Tifosi à Monza : podium historique devant la foule (+8 Hype) !');
  }

  // === MOMENTUM / FORM STREAK (ON FIRE vs COLD SPIRAL) ===
  const thisRacePos = myMainRes ? (myMainRes.dnf ? 20 : myMainRes.position) : 12;
  const nextRecentFinishes = [...(state.recentFinishes ?? []), thisRacePos].slice(-5);
  const last3 = nextRecentFinishes.slice(-3);
  let nextFormStreak: FormStreakStatus = 'NEUTRAL';
  if (last3.length >= 2) {
    const top5Count = last3.filter((p) => p <= 5).length;
    const allTop8 = last3.length === 3 && last3.every((p) => p <= 8);
    const badCount = last3.filter((p) => p >= 13).length;
    if (top5Count >= 2 || allTop8) {
      nextFormStreak = 'ON_FIRE';
      nextRelations.fanHype = Math.min(100, nextRelations.fanHype + 3);
      decayNotes.push(`🔥 Série EN FEU : rythme boosté (-0.12s/t) & +3 Hype Fans !`);
    } else if (badCount >= 2) {
      nextFormStreak = 'COLD';
      decayNotes.push(`❄️ Spirale de doute (+0.14s/t) : fais un coaching mental depuis le Hub !`);
    }
  }

  // === MANAGER INDIVIDUAL DRIVER TRAINING FOCUS GROWTH ===
  if (state.mode === 'manager' && state.driverTrainingFocus) {
    drivers
      .filter((d) => d.teamId === state.playerTeamId)
      .forEach((td) => {
        const focus = state.driverTrainingFocus?.[td.id];
        if (focus && td.stats[focus] < td.potential && Math.random() < 0.45) {
          td.stats[focus] = Math.min(td.potential, td.stats[focus] + 1);
          decayNotes.push(`📈 Entraînement ciblé : ${td.lastName} gagne +1 en ${focus} (${td.stats[focus]}) !`);
        }
      });
  }

  const nextRound = isLastRound ? state.currentRound : state.currentRound + 1;
  const intermediateState: CareerState = {
    ...state,
    teams,
    drivers,
    driverStandings,
    constructorStandings,
    pointsProgression,
    circuitRecords,
    completedRaces: [...state.completedRaces, summary],
    transactions: transactions.slice(0, 80),
    contractOffers,
    newsFeed: newsFeed.slice(0, 45),
    rivalry: nextRivalry,
    relations: nextRelations,
    personalFinances: nextPersonalFinances,
    energy: nextEnergy,
    weeklyActionsRemaining: 2,
    weeklyActionsDone: [],
    weekendFormBuff: null,
    trophies: nextTrophies.slice(0, 80),
    juniorTeam: nextJuniorTeam,
    contractClause: nextClause,
    lastDecaySummary: decayNotes,
    unlockedTraits: nextTraits,
    spareParts: nextSpareParts,
    pendingStaffArrivals: nextPendingStaff,
    pendingFiaVote: nextFiaVote,
    engineContractRacesLeft: nextEngineRacesLeft,
    recentFinishes: nextRecentFinishes,
    formStreak: nextFormStreak,
    currentRound: nextRound,
    trainedDrillsThisRound: [],
    seasonFinished: isLastRound,
    weekendPhase: 'POST_RACE',
    parcFermeLocked: false,
    brokeParcFerme: false,
    currentSetup: {
      frontWing: 55,
      rearWing: 55,
      suspension: 55,
      rideHeight: 50,
      brakeBias: 57,
    },
    currentPractice: null,
    currentSprintResults: null,
    currentQualifying: null,
    lastCompletedRace: summary,
  };

  // Generate dynamic Press Articles, Social Posts, Post-Race Interview, Rumor, Paddock Dilemma & Next Rival Face-Off!
  const newArticles = [...extraArticles, ...generatePostRacePressArticles(intermediateState, summary)];
  const newSocial = generatePostRaceSocialPosts(intermediateState, summary);
  const interview = generatePostRaceInterview(intermediateState, summary);
  const paddockEvent = !isLastRound ? generatePaddockEvent(intermediateState) : null;
  const freshRumor = generatePaddockRumor(intermediateState);
  const nextCalCircuits = getCalendarCircuits(intermediateState);
  const nextCircuitForFaceOff =
    nextCalCircuits[Math.min(nextCalCircuits.length - 1, Math.max(0, nextRound - 1))] ?? CIRCUITS[0];
  const rivalConf = !isLastRound
    ? generateRivalFaceOffConference(intermediateState, nextCircuitForFaceOff)
    : null;

  const usedIds = [
    interview.id,
    freshRumor.id,
    ...(paddockEvent ? [paddockEvent.id] : []),
    ...state.recentMediaPromptIds,
  ].slice(0, 28);

  return {
    ...intermediateState,
    recentMediaPromptIds: usedIds,
    pressArticles: [...newArticles, ...state.pressArticles].slice(0, 45),
    socialPosts: [...newSocial, ...state.socialPosts].slice(0, 40),
    rumors: [freshRumor, ...state.rumors].slice(0, 12),
    pendingInterview: interview,
    pendingEvent: paddockEvent ?? state.pendingEvent,
    rivalPressConference: rivalConf,
  };
}

export function startNextSeason(state: CareerState): CareerState {
  const archive = buildSeasonArchive(state);
  const sortedConstructors = Object.entries(state.constructorStandings).sort((a, b) => b[1] - a[1]);
  const rankMap = new Map(sortedConstructors.map(([id], idx) => [id, idx + 1]));

  const reg = state.upcomingRegulation;
  const teams = state.teams.map((t) => {
    const rank = rankMap.get(t.id) ?? 5;
    const atrHours = 60 + rank * 4.5;
    const endSeasonPrize = +(28 - rank * 1.8).toFixed(1);
    const car = {
      aeroLow: Math.max(70, Math.min(97, +(t.car.aeroLow + (Math.random() * 4 - 1.5)).toFixed(1))),
      aeroHigh: Math.max(70, Math.min(97, +(t.car.aeroHigh + (Math.random() * 4 - 1.5)).toFixed(1))),
      dragEfficiency: Math.max(70, Math.min(97, +(t.car.dragEfficiency + (Math.random() * 4 - 1.5)).toFixed(1))),
      chassis: Math.max(70, Math.min(97, +(t.car.chassis + (Math.random() * 4 - 1.5)).toFixed(1))),
      powerUnit: Math.max(72, Math.min(97, +(t.car.powerUnit + (Math.random() * 3 - 1)).toFixed(1))),
      reliability: Math.max(75, Math.min(97, +(t.car.reliability + 1.5).toFixed(1))),
    };

    if (reg && state.category === 'F1') {
      const isPlayerTeam = t.id === state.playerTeamId;
      for (const dept of reg.affectedDepts) {
        if (isPlayerTeam) {
          const prepDelta = (state.nextSeasonRegPrep / 100) * 4.8 - 1.2;
          car[dept] = Math.max(68, Math.min(98, +(car[dept] + prepDelta).toFixed(1)));
        } else {
          const swing = reg.severity === 'MAJOR' ? Math.random() * 6 - 3.2 : Math.random() * 3.5 - 1.8;
          car[dept] = Math.max(68, Math.min(98, +(car[dept] + swing).toFixed(1)));
        }
      }
    }

    return {
      ...t,
      budget: +(t.budget + endSeasonPrize).toFixed(1),
      costCapUsed: 20.0,
      windTunnelHours: Math.round(atrHours),
      activeUpgrades: [],
      car,
    };
  });

  const drivers: Driver[] = state.drivers.map((d) => {
    const nextAge = d.age + 1;
    const stats = { ...d.stats };
    const isAcademy = state.academyDriverIds.includes(d.id);
    if (!d.isPlayer) {
      if (isAcademy) {
        stats.pace = Math.min(d.potential, stats.pace + 2);
        stats.qualiPace = Math.min(d.potential, stats.qualiPace + 2);
        stats.racecraft = Math.min(d.potential, stats.racecraft + 2);
        stats.tireManagement = Math.min(d.potential, stats.tireManagement + 2);
        stats.experience = Math.min(99, stats.experience + 3);
      } else if (nextAge <= 25) {
        stats.pace = Math.min(d.potential, stats.pace + 1);
        stats.experience = Math.min(99, stats.experience + 2);
      } else if (nextAge >= 38) {
        stats.pace = Math.max(72, stats.pace - 1);
        stats.qualiPace = Math.max(72, stats.qualiPace - 1);
      }
    } else {
      stats.experience = Math.min(99, stats.experience + 3);
    }
    return {
      ...d,
      age: nextAge,
      contractYears: Math.max(0, d.contractYears - 1),
      stats,
      puPool: createFreshPuPool(),
    };
  });

  // === AI SILLY SEASON TRANSFERS, VETERAN RETIREMENTS & JUNIOR PROMOTIONS (F1) ===
  const sillyArticles: PressArticle[] = [];
  const nextRetiredLegends: RetiredLegendRecord[] = [...(state.retiredLegends ?? [])];
  if (state.category === 'F1') {
    // 1. Veteran retirement check (age >= 38 chance, guaranteed >= 42)
    for (const d of drivers) {
      const retireProb = d.age >= 42 ? 0.9 : d.age >= 39 ? 0.55 : d.age >= 38 ? 0.25 : 0;
      if (!d.isPlayer && d.teamId && d.teamId !== state.playerTeamId && retireProb > 0 && Math.random() < retireProb) {
        const oldTeamId = d.teamId;
        const oldSeat = d.seat;
        const oldTeam = teams.find((t) => t.id === oldTeamId);
        d.teamId = null;
        d.seat = null;
        nextRetiredLegends.unshift({
          id: `ret-${d.id}-${state.season}`,
          name: `${d.firstName} ${d.lastName}`,
          flag: d.flag,
          lastTeam: oldTeam?.shortName ?? 'F1',
          retiredSeason: state.season,
          age: d.age,
          wins: d.careerStats.wins,
          podiums: d.careerStats.podiums,
          titles: d.careerStats.titles ?? 0,
        });

        // Promote a standout from player's Junior Team if available, else top young free agent or fresh regen!
        let replacement = drivers
          .filter((c) => c.teamId === null && c.id !== d.id && c.age <= 28)
          .sort((a, b) => getDriverOverall(b.stats) - getDriverOverall(a.stats))[0];

        if (state.juniorTeam && state.juniorTeam.drivers.some((jd) => jd.rating >= 74) && oldSeat) {
          const starJr = [...state.juniorTeam.drivers].sort((a, b) => b.rating - a.rating)[0];
          const [fn, ...lnParts] = starJr.name.split(' ');
          const ln = lnParts.join(' ') || 'Junior';
          const grad: Driver = {
            id: `grad-${starJr.id}-${state.season + 1}`,
            firstName: fn,
            lastName: ln,
            code: ln.slice(0, 3).toUpperCase(),
            number: 40 + Math.floor(Math.random() * 50),
            nationality: 'Junior Graduate',
            flag: starJr.flag,
            age: starJr.age + 1,
            teamId: oldTeamId,
            seat: oldSeat,
            stats: {
              pace: Math.min(88, starJr.rating + 3),
              qualiPace: Math.min(88, starJr.rating + 2),
              racecraft: Math.min(88, starJr.rating + 2),
              tireManagement: Math.min(86, starJr.rating),
              consistency: Math.min(86, starJr.rating),
              wetSkill: Math.min(86, starJr.rating + 1),
              awareness: Math.min(86, starJr.rating),
              experience: 60,
            },
            potential: Math.min(96, starJr.rating + 14),
            salary: 1.2,
            contractYears: 2,
            morale: 95,
            reputation: 64,
            careerStats: { races: 0, wins: 0, podiums: 0, poles: 0, fastestLaps: 0, points: 0, dnfs: 0, bestFinish: 20, sprintWins: 0, titles: 0 },
            puPool: createFreshPuPool(),
          };
          drivers.push(grad);
          replacement = grad;
          sillyArticles.push({
            id: `art-jrgrad-${Date.now()}-${d.id}`,
            round: 1,
            season: state.season + 1,
            outlet: "L'Équipe Motorsport",
            tag: 'UNE',
            headline: `FIERTÉ : ${grad.firstName} ${grad.lastName} (EX-${state.juniorTeam.name.toUpperCase()}) PROMU EN F1 CHEZ ${oldTeam?.shortName.toUpperCase()} !`,
            lead: `Suite à la retraite de ${d.firstName} ${d.lastName} (${d.age} ans), le prodige formé dans ton Écurie Junior décroche son baquet titulaire en F1 !`,
          });
        } else if (replacement && oldSeat) {
          replacement.teamId = oldTeamId;
          replacement.seat = oldSeat;
          replacement.contractYears = 2;
          sillyArticles.push({
            id: `art-retire-${Date.now()}-${d.id}`,
            round: 1,
            season: state.season + 1,
            outlet: "L'Équipe Motorsport",
            tag: 'MERCATO',
            headline: `HOMMAGE & RETRAITE DE ${d.lastName.toUpperCase()} : ${replacement.firstName} ${replacement.lastName} RÉCUPÈRE LE BAQUET ${oldTeam?.shortName.toUpperCase()} !`,
            lead: `À ${d.age} ans, ${d.firstName} ${d.lastName} raccroche le casque après une immense carrière. ${oldTeam?.name} mise sur ${replacement.firstName} ${replacement.lastName} (${replacement.age} ans).`,
          });
        }
      }
    }

    // 2. Two AI Silly Season moves among non-player teams with expiring contracts
    const aiTeams = teams.filter((t) => t.id !== state.playerTeamId);
    let moves = 0;
    for (const t of aiTeams) {
      if (moves >= 2) break;
      const expiring = drivers.find((d) => d.teamId === t.id && !d.isPlayer && d.contractYears <= 0);
      if (!expiring) continue;
      const betterFree = drivers
        .filter((f) => f.teamId === null && !f.isPlayer && f.age < 38)
        .sort((a, b) => getDriverOverall(b.stats) - getDriverOverall(a.stats))[0];
      if (betterFree && getDriverOverall(betterFree.stats) >= getDriverOverall(expiring.stats) - 2) {
        const seat = expiring.seat ?? 2;
        expiring.teamId = null;
        expiring.seat = null;
        betterFree.teamId = t.id;
        betterFree.seat = seat;
        betterFree.contractYears = 2;
        moves++;
        sillyArticles.push({
          id: `art-silly-${Date.now()}-${t.id}`,
          round: 1,
          season: state.season + 1,
          outlet: 'Sky Sports F1',
          tag: 'MERCATO',
          headline: `SILLY SEASON : ${t.shortName} recrute ${betterFree.firstName} ${betterFree.lastName} à la place de ${expiring.lastName} !`,
          lead: `Nouveau duo officialisé pour ${state.season + 1} chez ${t.name} alors que le marché des transferts s'enflamme.`,
        });
      }
    }

    // Renew remaining 0-year contracts
    drivers.forEach((d) => {
      if (d.teamId && d.contractYears <= 0) d.contractYears = 1;
    });
  }

  const driverStandings: Record<string, number> = {};
  drivers.filter((d) => d.teamId).forEach((d) => (driverStandings[d.id] = 0));
  const constructorStandings: Record<string, number> = {};
  teams.forEach((t) => (constructorStandings[t.id] = 0));

  return {
    ...state,
    season: state.season + 1,
    currentRound: 1,
    teams,
    drivers,
    driverStandings,
    constructorStandings,
    pointsProgression: [],
    seasonHistory: [...state.seasonHistory, archive],
    retiredLegends: nextRetiredLegends.slice(0, 30),
    preSeasonTest: createInitialPreSeasonTest(state.season + 1),
    upcomingRegulation: generateUpcomingRegulation(state.season + 2),
    nextSeasonRegPrep: 0,
    rookieFp1DoneThisSeason: 0,
    lastRookieFp1Round: 0,
    rivalry: createInitialRivalry({
      mode: state.mode,
      drivers,
      teams,
      playerTeamId: state.playerTeamId,
      playerDriverId: state.playerDriverId,
    }),
    seasonFinished: false,
    weekendPhase: 'HUB',
    lastCompletedRace: null,
    pressArticles: [
      ...sillyArticles,
      {
        id: `art-newseason-${state.season + 1}`,
        round: 1,
        season: state.season + 1,
        outlet: 'Auto Motor und Sport',
        tag: 'UNE' as const,
        headline: `SAISON ${state.season + 1} (${state.category}) : LES MONOPLACES ENTRENT EN PISTE !`,
        lead: `${archive.wdcChampion.name} (${archive.wdcChampion.team}) remet son titre en jeu. Quotas moteur PU et soufflerie ATR remis à zéro.`,
      },
      ...state.pressArticles,
    ].slice(0, 40),
    newsFeed: [
      {
        id: `news-season-${state.season + 1}`,
        round: 1,
        title: `Lancement de la saison ${state.season + 1} (${state.category}) !`,
        body: `Archives ${state.season} enregistrées au Hall of Fame. ${sillyArticles.length} mouvement(s) Silly Season officialisé(s).`,
        tag: 'SAISON',
      },
      ...state.newsFeed,
    ],
  };
}

export function getSortedDriverStandings(state: CareerState) {
  const seen = new Set<string>();
  return state.drivers
    .filter((d) => {
      if (seen.has(d.id)) return false;
      const keep = d.teamId !== null || (state.driverStandings[d.id] ?? 0) > 0;
      if (keep) seen.add(d.id);
      return keep;
    })
    .map((d) => ({
      driver: d,
      team: state.teams.find((t) => t.id === d.teamId) ?? null,
      points: state.driverStandings[d.id] ?? 0,
    }))
    .sort((a, b) => b.points - a.points || b.driver.careerStats.wins - a.driver.careerStats.wins);
}

export function getSortedConstructorStandings(state: CareerState) {
  return state.teams
    .map((t) => ({
      team: t,
      points: state.constructorStandings[t.id] ?? 0,
    }))
    .sort((a, b) => b.points - a.points || getCarOverall(b.team.car) - getCarOverall(a.team.car));
}

export function recruitAcademyDriver(state: CareerState, driverId: string): CareerState {
  if (state.academyDriverIds.length >= 2 || state.academyDriverIds.includes(driverId)) return state;
  const teams = state.teams.map((t) => ({ ...t }));
  const team = teams.find((t) => t.id === state.playerTeamId);
  const prospect = state.drivers.find((d) => d.id === driverId && d.teamId === null);
  if (!team || !prospect || team.budget < 0.8) return state;

  team.budget = +(team.budget - 0.8).toFixed(2);
  return {
    ...state,
    teams,
    academyDriverIds: [...state.academyDriverIds, driverId],
    transactions: [
      {
        id: `tx-acad-${Date.now()}`,
        round: state.currentRound,
        label: `Recrutement Académie Jeunes : ${prospect.firstName} ${prospect.lastName}`,
        amount: -0.8,
        category: 'SALARY',
      },
      ...state.transactions,
    ],
    newsFeed: [
      {
        id: `news-acad-${Date.now()}`,
        round: state.currentRound,
        title: `Académie ${team.shortName} : signature de ${prospect.firstName} ${prospect.lastName} !`,
        body: `Le jeune talent (POT ${prospect.potential}) progressera chaque saison et pourra être promu en F1 gratuitement.`,
        tag: 'ACADÉMIE',
      },
      ...state.newsFeed,
    ],
  };
}

export function promoteAcademyDriver(state: CareerState, driverId: string, replaceSeat: 1 | 2): CareerState {
  if (!state.academyDriverIds.includes(driverId)) return state;
  const drivers = state.drivers.map((d) => ({ ...d }));
  const incoming = drivers.find((d) => d.id === driverId);
  const team = state.teams.find((t) => t.id === state.playerTeamId);
  if (!incoming || !team) return state;

  const outgoing = drivers.find((d) => d.teamId === team.id && d.seat === replaceSeat);
  if (outgoing) {
    outgoing.teamId = null;
    outgoing.seat = null;
    outgoing.contractYears = 0;
  }

  incoming.teamId = team.id;
  incoming.seat = replaceSeat;
  incoming.contractYears = 3;
  incoming.morale = 96;

  return {
    ...state,
    drivers,
    academyDriverIds: state.academyDriverIds.filter((id) => id !== driverId),
    pressArticles: [
      {
        id: `art-acad-prom-${Date.now()}`,
        round: state.currentRound,
        season: state.season,
        outlet: "L'Équipe Motorsport",
        tag: 'MERCATO' as const,
        headline: `PROMOTION INTERNE : ${incoming.firstName} ${incoming.lastName} TITULARISÉ CHEZ ${team.shortName.toUpperCase()} !`,
        lead: `Issu de l'académie jeunes pilotes, ${incoming.lastName} décroche le baquet #${replaceSeat} sans indemnité de transfert.`,
      },
      ...state.pressArticles,
    ].slice(0, 40),
  };
}

export function investNextSeasonRegulation(state: CareerState): CareerState {
  if (state.nextSeasonRegPrep >= 100) return state;
  const teams = state.teams.map((t) => ({ ...t }));
  const team = teams.find((t) => t.id === state.playerTeamId);
  if (!team || team.budget < 3.0 || team.windTunnelHours < 10) return state;

  team.budget = +(team.budget - 3.0).toFixed(2);
  team.windTunnelHours -= 10;
  const nextPrep = Math.min(100, state.nextSeasonRegPrep + 25);

  return {
    ...state,
    teams,
    nextSeasonRegPrep: nextPrep,
    transactions: [
      {
        id: `tx-reg-${Date.now()}`,
        round: state.currentRound,
        label: `R&D Anticipation Règlement ${state.season + 1} (${nextPrep}%)`,
        amount: -3.0,
        category: 'RD',
      },
      ...state.transactions,
    ],
  };
}

export function adjustEngineerRelation(state: CareerState, delta: number): CareerState {
  return {
    ...state,
    relations: {
      ...state.relations,
      engineerRelation: Math.max(0, Math.min(100, Math.round(state.relations.engineerRelation + delta))),
    },
  };
}

export function applyTrainingMiniGameReward(
  state: CareerState,
  reward: {
    drill: string;
    medal: string;
    scoreLabel: string;
    xpBonus: number;
    statBoost?: 'awareness' | 'qualiPace' | 'consistency';
    pitCrewBoost?: number;
    chassisBoost?: number;
    teamTrustBonus?: number;
  }
): CareerState {
  // Now allows 1 rewarded session PER MINI-GAME per GP (3 total per GP!)
  if (state.trainedDrillsThisRound.includes(reward.drill)) return state;

  const teams = state.teams.map((t) => ({
    ...t,
    car: { ...t.car },
    staff: { ...t.staff },
  }));
  const drivers = state.drivers.map((d) => ({ ...d, stats: { ...d.stats } }));
  const team = teams.find((t) => t.id === state.playerTeamId);

  // Rebalanced Mini-Game rewards: realistic XP + Weekend Form Buff (prevents runaway 99 stats!)
  const balancedXp = Math.round(reward.xpBonus * 0.65);
  let nextBuff: WeekendFormBuff = state.weekendFormBuff
    ? { ...state.weekendFormBuff }
    : { setupBonusPct: 0, paceBonusSec: 0, startBonus: 0, label: '' };

  if (reward.drill === 'LAP') {
    const paceGain = reward.medal === 'GOLD' ? -0.09 : reward.medal === 'SILVER' ? -0.05 : -0.02;
    nextBuff.paceBonusSec = +(Math.max(-0.18, nextBuff.paceBonusSec + paceGain)).toFixed(2);
    nextBuff.label = 'Rythme Chrono Affûté';
  } else if (reward.drill === 'REACTION') {
    const startGain = reward.medal === 'GOLD' ? 0.018 : reward.medal === 'SILVER' ? 0.01 : 0.005;
    nextBuff.startBonus = +(nextBuff.startBonus + startGain).toFixed(3);
    nextBuff.label = 'Réflexes Départ Aiguisés';
  } else {
    const setupGain = reward.medal === 'GOLD' ? 5 : reward.medal === 'SILVER' ? 3 : 1;
    nextBuff.setupBonusPct = Math.min(10, nextBuff.setupBonusPct + setupGain);
    nextBuff.label = 'Exécution Stands & Setup';
  }

  let grantedPermStat = false;
  if (state.mode === 'driver' && state.playerDriverId) {
    const p = drivers.find((d) => d.id === state.playerDriverId);
    if (p) {
      const totalXp = (p.xp ?? 0) + balancedXp;
      p.skillPoints = (p.skillPoints ?? 0) + Math.floor(totalXp / 350);
      p.xp = totalXp % 350;
      // Only award direct permanent +1 on Gold if stat is still developing (<78)
      if (reward.medal === 'GOLD' && reward.statBoost && p.stats[reward.statBoost] < Math.min(78, p.potential)) {
        p.stats[reward.statBoost] = Math.min(99, p.stats[reward.statBoost] + 1);
        grantedPermStat = true;
      }
    }
  } else if (team) {
    if (reward.pitCrewBoost && team.staff.pitCrewRating < 90) {
      team.staff.pitCrewRating = Math.min(99, team.staff.pitCrewRating + Math.min(1, reward.pitCrewBoost));
    }
    if (reward.chassisBoost) {
      team.car.chassis = Math.min(99, +(team.car.chassis + reward.chassisBoost * 0.5).toFixed(1));
    }
    if (reward.teamTrustBonus) {
      team.boardConfidence = Math.min(100, team.boardConfidence + Math.min(2, reward.teamTrustBonus));
    }
  }

  const relations = {
    ...state.relations,
    teamTrust: Math.min(100, state.relations.teamTrust + Math.min(2, reward.teamTrustBonus ?? 0)),
    engineerRelation: Math.min(100, state.relations.engineerRelation + (reward.medal === 'GOLD' ? 2 : 1)),
  };

  return {
    ...state,
    teams,
    drivers,
    relations,
    energy: Math.max(15, (state.energy ?? 84) - 5),
    weekendFormBuff: nextBuff,
    lastTrainingRound: state.currentRound,
    trainedDrillsThisRound: [...state.trainedDrillsThisRound, reward.drill],
    newsFeed: [
      {
        id: `news-train-${Date.now()}`,
        round: state.currentRound,
        title: `Entraînement (${reward.medal}) : ${reward.scoreLabel}`,
        body:
          state.mode === 'driver'
            ? `+${balancedXp} XP + Boost Forme du GP (${nextBuff.label})${grantedPermStat ? ` + +1 ${reward.statBoost}` : ''}.`
            : `Boost Forme du GP activé + progression stands/usine pour ${team?.shortName}.`,
        tag: 'TRAINING',
      },
      ...state.newsFeed,
    ].slice(0, 45),
  };
}

export function signTeamSponsorOffer(
  state: CareerState,
  offerId: string,
  slotIdx: 0 | 1
): CareerState {
  const offer = state.sponsorMarket.find((o) => o.id === offerId);
  if (!offer || state.relations.fanHype < offer.minFanHype) return state;

  const teams = state.teams.map((t) => ({ ...t, sponsors: [...t.sponsors] }));
  const team = teams.find((t) => t.id === state.playerTeamId);
  if (!team) return state;

  team.sponsors[slotIdx] = {
    id: `sp-${offer.id}-${Date.now()}`,
    name: offer.name,
    tier: offer.tier,
    perRacePayout: offer.perRacePayout,
    bonusCondition: offer.bonusCondition,
    bonusTargetType: offer.bonusTargetType,
    bonusPayout: offer.bonusPayout,
    racesRemaining: offer.durationRaces,
  };

  return {
    ...state,
    teams,
    relations: {
      ...state.relations,
      sponsorRating: Math.min(100, state.relations.sponsorRating + 6),
    },
    pressArticles: [
      {
        id: `art-sp-${Date.now()}`,
        round: state.currentRound,
        season: state.season,
        outlet: 'F1 Paddock Insider',
        tag: 'UNE' as const,
        headline: `PARTENARIAT MAJEUR : ${offer.name.toUpperCase()} SIGNE AVEC ${team.shortName.toUpperCase()} !`,
        lead: `Nouveau contrat ${offer.tier} ($${offer.perRacePayout.toFixed(1)}M/GP + $${offer.bonusPayout.toFixed(1)}M de prime sur objectif) conclu grâce à la forte visibilité médiatique de l'écurie.`,
      },
      ...state.pressArticles,
    ].slice(0, 45),
  };
}

export function signPersonalSponsor(state: CareerState, sponsorId: string): CareerState {
  if (state.mode !== 'driver' || !state.playerDriverId) return state;
  const player = state.drivers.find((d) => d.id === state.playerDriverId);
  const target = state.personalSponsors.find((s) => s.id === sponsorId);
  if (!player || !target || target.active) return state;
  if (player.reputation < target.minReputation || state.relations.fanHype < target.minFanHype) {
    return state;
  }

  const activeCount = state.personalSponsors.filter((s) => s.active).length;
  if (activeCount >= 2) return state;

  const personalSponsors = state.personalSponsors.map((s) =>
    s.id === sponsorId ? { ...s, active: true } : s
  );

  return {
    ...state,
    personalSponsors,
    relations: {
      ...state.relations,
      fanHype: Math.min(100, state.relations.fanHype + 5),
      sponsorRating: Math.min(100, state.relations.sponsorRating + 8),
    },
    pressArticles: [
      {
        id: `art-ps-${Date.now()}`,
        round: state.currentRound,
        season: state.season,
        outlet: "L'Équipe Motorsport",
        tag: 'ANALYSE' as const,
        headline: `${player.firstName} ${player.lastName} devient ambassadeur officiel de ${target.brand} !`,
        lead: `Un contrat personnel prestigieux (${target.sector}) qui boostera la progression (${target.signingBonusLabel}) et la cote paddock du pilote.`,
      },
      ...state.pressArticles,
    ].slice(0, 45),
  };
}

// === PERSONAL LIFESTYLE, INVESTMENTS & PADDOCK PERKS ===
export function buyLifestyleItem(state: CareerState, itemId: string): CareerState {
  const item = LIFESTYLE_ITEMS.find((i) => i.id === itemId);
  const pf = state.personalFinances;
  if (!item || pf.ownedLifestyleIds.includes(itemId) || pf.cash < item.cost) return state;

  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
  const ef = item.immediateEffects;
  const drivers = state.drivers.map((d) => ({ ...d, stats: { ...d.stats } }));

  if (state.mode === 'driver' && state.playerDriverId) {
    const p = drivers.find((d) => d.id === state.playerDriverId);
    if (p) {
      if (ef.reputation) p.reputation = clamp(p.reputation + ef.reputation);
      if (ef.driverStat && ef.driverStatDelta) {
        p.stats[ef.driverStat] = Math.min(99, p.stats[ef.driverStat] + ef.driverStatDelta);
      }
    }
  }

  const relations = {
    ...state.relations,
    fanHype: clamp(state.relations.fanHype + (ef.fanHype ?? 0)),
    sponsorRating: clamp(state.relations.sponsorRating + (ef.sponsorRating ?? 0)),
    engineerRelation: clamp(state.relations.engineerRelation + (ef.engineerRelation ?? 0)),
    teamTrust: clamp(state.relations.teamTrust + (ef.teamTrust ?? 0)),
    teammateRelation: clamp(state.relations.teammateRelation + (ef.teammateRelation ?? 0)),
  };

  const nextPf: PersonalFinances = {
    ...pf,
    cash: +(pf.cash - item.cost).toFixed(2),
    ownedLifestyleIds: [...pf.ownedLifestyleIds, item.id],
    prestige: pf.prestige + item.prestige,
    transactions: [
      {
        id: `ptx-buy-${Date.now()}`,
        round: state.currentRound,
        season: state.season,
        label: `Acquisition : ${item.name}`,
        amount: -item.cost,
        category: 'LIFESTYLE' as const,
      },
      ...pf.transactions,
    ].slice(0, 50),
  };

  const lifestyleArticle: PressArticle = {
    id: `art-life-${Date.now()}`,
    round: state.currentRound,
    season: state.season,
    outlet: item.category === 'LUXURY' ? 'Paddock Magazine & Lifestyle' : 'Motorsport.com',
    tag: 'LIFESTYLE',
    headline:
      item.category === 'LUXURY'
        ? `HORS-PISTE : ${state.managerName} s’offre « ${item.name} » ($${item.cost.toFixed(2)}M) !`
        : `PRÉPARATION PRO : ${state.managerName} investit dans « ${item.name} »`,
    lead: `${item.description} (${item.perksSummary}).`,
  };

  return {
    ...state,
    drivers,
    relations,
    personalFinances: nextPf,
    pressArticles: [lifestyleArticle, ...state.pressArticles].slice(0, 45),
    newsFeed: [
      {
        id: `news-life-${Date.now()}`,
        round: state.currentRound,
        title: `${item.icon} Acquisition : ${item.name}`,
        body: `Coût : $${item.cost.toFixed(2)}M • ${item.perksSummary}`,
        tag: 'LIFESTYLE',
      },
      ...state.newsFeed,
    ].slice(0, 45),
  };
}

export function investInAsset(state: CareerState, assetId: string): CareerState {
  const asset = INVESTMENT_ASSETS.find((a) => a.id === assetId);
  const pf = state.personalFinances;
  if (!asset) return state;

  const existing = pf.investments.find((inv) => inv.assetId === assetId);
  const unitPrice = existing ? existing.currentPrice : asset.basePrice;
  if (pf.cash < unitPrice) return state;
  if (existing && existing.stakes >= asset.maxStakes) return state;

  let nextInvestments;
  let prestigeGain = 0;
  if (existing) {
    const totalStakes = existing.stakes + 1;
    const newAvg = +((existing.avgPurchasePrice * existing.stakes + unitPrice) / totalStakes).toFixed(2);
    nextInvestments = pf.investments.map((inv) =>
      inv.assetId === assetId
        ? { ...inv, stakes: totalStakes, avgPurchasePrice: newAvg }
        : inv
    );
  } else {
    prestigeGain = asset.prestige;
    nextInvestments = [
      ...pf.investments,
      {
        assetId: asset.id,
        stakes: 1,
        avgPurchasePrice: unitPrice,
        currentPrice: unitPrice,
        lastChangePct: 0,
        totalDividendsEarned: 0,
      },
    ];
  }

  const nextPf: PersonalFinances = {
    ...pf,
    cash: +(pf.cash - unitPrice).toFixed(2),
    investments: nextInvestments,
    prestige: pf.prestige + prestigeGain,
    transactions: [
      {
        id: `ptx-inv-${Date.now()}`,
        round: state.currentRound,
        season: state.season,
        label: `Investissement : +1 part ${asset.name}`,
        amount: -unitPrice,
        category: 'INVESTMENT' as const,
      },
      ...pf.transactions,
    ].slice(0, 50),
  };

  const articles =
    !existing
      ? [
          {
            id: `art-inv-${Date.now()}`,
            round: state.currentRound,
            season: state.season,
            outlet: 'F1 Business & Paddock',
            tag: 'LIFESTYLE' as const,
            headline: `BUSINESS : ${state.managerName} investit dans « ${asset.name} » !`,
            lead: `Un placement stratégique dans le secteur ${asset.sector} ($${unitPrice.toFixed(2)}M) qui rapportera des revenus passifs à chaque Grand Prix.`,
          },
          ...state.pressArticles,
        ].slice(0, 45)
      : state.pressArticles;

  return {
    ...state,
    personalFinances: nextPf,
    pressArticles: articles,
    relations: {
      ...state.relations,
      sponsorRating: Math.min(100, state.relations.sponsorRating + (existing ? 1 : 3)),
    },
  };
}

export function sellInvestmentAsset(state: CareerState, assetId: string): CareerState {
  const asset = INVESTMENT_ASSETS.find((a) => a.id === assetId);
  const pf = state.personalFinances;
  const existing = pf.investments.find((inv) => inv.assetId === assetId);
  if (!asset || !existing || existing.stakes <= 0) return state;

  const salePrice = existing.currentPrice;
  const pnl = +(salePrice - existing.avgPurchasePrice).toFixed(2);
  const nextInvestments =
    existing.stakes <= 1
      ? pf.investments.filter((inv) => inv.assetId !== assetId)
      : pf.investments.map((inv) =>
          inv.assetId === assetId ? { ...inv, stakes: inv.stakes - 1 } : inv
        );

  const nextPf: PersonalFinances = {
    ...pf,
    cash: +(pf.cash + salePrice).toFixed(2),
    investments: nextInvestments,
    transactions: [
      {
        id: `ptx-sell-${Date.now()}`,
        round: state.currentRound,
        season: state.season,
        label: `Revente 1 part ${asset.name} (${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)}M P&L)`,
        amount: salePrice,
        category: 'INVESTMENT' as const,
      },
      ...pf.transactions,
    ].slice(0, 50),
  };

  return {
    ...state,
    personalFinances: nextPf,
  };
}

export function triggerPersonalPerkAction(state: CareerState, perkId: string): CareerState {
  const perk = PERSONAL_PERK_ACTIONS.find((p) => p.id === perkId);
  const pf = state.personalFinances;
  if (!perk || (perk.cost > 0 && pf.cash < perk.cost) || pf.lastPerkActionRound === state.currentRound) {
    return state;
  }

  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
  const ef = perk.effects;
  const drivers = state.drivers.map((d) => ({ ...d, stats: { ...d.stats } }));

  if (state.mode === 'driver' && state.playerDriverId) {
    const p = drivers.find((d) => d.id === state.playerDriverId);
    if (p) {
      if (ef.reputation) p.reputation = clamp(p.reputation + ef.reputation);
      if (ef.xpDelta) {
        const totalXp = (p.xp ?? 0) + ef.xpDelta;
        p.skillPoints = (p.skillPoints ?? 0) + Math.floor(totalXp / 350);
        p.xp = totalXp % 350;
      }
    }
  }

  const relations = {
    ...state.relations,
    engineerRelation: clamp(state.relations.engineerRelation + (ef.engineerRelation ?? 0)),
    teamTrust: clamp(state.relations.teamTrust + (ef.teamTrust ?? 0)),
    teammateRelation: clamp(state.relations.teammateRelation + (ef.teammateRelation ?? 0)),
    fanHype: clamp(state.relations.fanHype + (ef.fanHype ?? 0)),
    sponsorRating: clamp(state.relations.sponsorRating + (ef.sponsorRating ?? 0)),
  };

  const nextEnergy = clamp(state.energy + (ef.energyDelta ?? 0));
  const nextPf: PersonalFinances = {
    ...pf,
    cash: +(pf.cash - perk.cost).toFixed(2),
    totalEarned: +(pf.totalEarned + (perk.cost < 0 ? -perk.cost : 0)).toFixed(2),
    prestige: pf.prestige + 4,
    lastPerkActionRound: state.currentRound,
    transactions: [
      {
        id: `ptx-perk-${Date.now()}`,
        round: state.currentRound,
        season: state.season,
        label: `Vie Perso : ${perk.name}`,
        amount: -perk.cost,
        category: 'PERK' as const,
      },
      ...pf.transactions,
    ].slice(0, 50),
  };

  return {
    ...state,
    drivers,
    relations,
    energy: nextEnergy,
    personalFinances: nextPf,
    newsFeed: [
      {
        id: `news-perk-${Date.now()}`,
        round: state.currentRound,
        title: `${perk.icon} ${perk.name}`,
        body: perk.effectsSummary,
        tag: 'LIFESTYLE',
      },
      ...state.newsFeed,
    ].slice(0, 45),
  };
}

export function setDriverRelationship(
  state: CareerState,
  rel: DriverRelationshipStatus,
  partnerName?: string
): CareerState {
  const pf = state.personalFinances;
  const meta = RELATIONSHIP_OPTIONS.find((r) => r.id === rel);
  const currentLife: DriverPersonalLife = pf.personalLife ?? {
    relationship: 'SINGLE_FOCUS',
    residence: 'LONDON',
    hobby: 'SIMRACING',
    lastSocialActivityRound: 0,
  };

  return {
    ...state,
    personalFinances: {
      ...pf,
      personalLife: {
        ...currentLife,
        relationship: rel,
        partnerName: partnerName?.trim() || meta?.defaultPartner,
      },
    },
    relations: {
      ...state.relations,
      fanHype: Math.min(100, state.relations.fanHype + (rel === 'PADDOCK_STAR' ? 4 : 0)),
      engineerRelation: Math.min(100, state.relations.engineerRelation + (rel === 'ENGINEER_PARTNER' ? 4 : 0)),
    },
  };
}

export function setDriverResidence(state: CareerState, city: DriverResidenceCity): CareerState {
  const pf = state.personalFinances;
  const currentLife: DriverPersonalLife = pf.personalLife ?? {
    relationship: 'SINGLE_FOCUS',
    residence: 'LONDON',
    hobby: 'SIMRACING',
    lastSocialActivityRound: 0,
  };
  if (currentLife.residence === city) return state;

  const meta = RESIDENCE_OPTIONS.find((r) => r.id === city);
  if (!meta || pf.cash < meta.moveCost) return state;

  const txs =
    meta.moveCost > 0
      ? [
          {
            id: `ptx-move-${Date.now()}`,
            round: state.currentRound,
            season: state.season,
            label: `Installation Résidence : ${meta.city}`,
            amount: -meta.moveCost,
            category: 'LIFESTYLE' as const,
          },
          ...pf.transactions,
        ].slice(0, 50)
      : pf.transactions;

  return {
    ...state,
    personalFinances: {
      ...pf,
      cash: +(pf.cash - meta.moveCost).toFixed(2),
      prestige: pf.prestige + meta.prestigeGain,
      personalLife: {
        ...currentLife,
        residence: city,
      },
      transactions: txs,
    },
  };
}

export function setDriverHobby(state: CareerState, hobby: DriverHobbyId): CareerState {
  const pf = state.personalFinances;
  const currentLife: DriverPersonalLife = pf.personalLife ?? {
    relationship: 'SINGLE_FOCUS',
    residence: 'LONDON',
    hobby: 'SIMRACING',
    pet: 'NONE',
    style: 'MINIMAL',
    lastSocialActivityRound: 0,
  };
  if (currentLife.hobby === hobby) return state;

  return {
    ...state,
    personalFinances: {
      ...pf,
      personalLife: {
        ...currentLife,
        hobby,
      },
    },
  };
}

export function setDriverPet(
  state: CareerState,
  pet: DriverPetId,
  petName?: string
): CareerState {
  const pf = state.personalFinances;
  const currentLife: DriverPersonalLife = pf.personalLife ?? {
    relationship: 'SINGLE_FOCUS',
    residence: 'LONDON',
    hobby: 'SIMRACING',
    pet: 'NONE',
    style: 'MINIMAL',
    lastSocialActivityRound: 0,
  };
  const meta = PET_OPTIONS.find((p) => p.id === pet);
  if (!meta) return state;
  if ((currentLife.pet ?? 'NONE') === pet && !petName) return state;
  const isSwitch = (currentLife.pet ?? 'NONE') !== pet;
  const cost = isSwitch ? meta.cost : 0;
  if (cost > 0 && pf.cash < cost) return state;

  const txs =
    cost > 0
      ? [
          {
            id: `ptx-pet-${Date.now()}`,
            round: state.currentRound,
            season: state.season,
            label: `Compagnon : ${meta.label} (${petName?.trim() || meta.defaultName || 'Mascotte'})`,
            amount: -cost,
            category: 'LIFESTYLE' as const,
          },
          ...pf.transactions,
        ].slice(0, 50)
      : pf.transactions;

  return {
    ...state,
    personalFinances: {
      ...pf,
      cash: +(pf.cash - cost).toFixed(2),
      prestige: pf.prestige + (isSwitch ? meta.prestigeGain : 0),
      personalLife: {
        ...currentLife,
        pet,
        petName: pet === 'NONE' ? undefined : petName?.trim() || meta.defaultName,
      },
      transactions: txs,
    },
    relations: {
      ...state.relations,
      fanHype: Math.min(100, state.relations.fanHype + (isSwitch && pet !== 'NONE' ? 3 : 0)),
    },
  };
}

export function setDriverStyle(state: CareerState, style: DriverStyleId): CareerState {
  const pf = state.personalFinances;
  const currentLife: DriverPersonalLife = pf.personalLife ?? {
    relationship: 'SINGLE_FOCUS',
    residence: 'LONDON',
    hobby: 'SIMRACING',
    pet: 'NONE',
    style: 'MINIMAL',
    lastSocialActivityRound: 0,
  };
  const meta = STYLE_OPTIONS.find((s) => s.id === style);
  if (!meta || (currentLife.style ?? 'MINIMAL') === style) return state;
  if (meta.cost > 0 && pf.cash < meta.cost) return state;

  const txs =
    meta.cost > 0
      ? [
          {
            id: `ptx-style-${Date.now()}`,
            round: state.currentRound,
            season: state.season,
            label: `Garde-robe & Style : ${meta.label}`,
            amount: -meta.cost,
            category: 'LIFESTYLE' as const,
          },
          ...pf.transactions,
        ].slice(0, 50)
      : pf.transactions;

  return {
    ...state,
    personalFinances: {
      ...pf,
      cash: +(pf.cash - meta.cost).toFixed(2),
      prestige: pf.prestige + meta.prestigeGain,
      personalLife: {
        ...currentLife,
        style,
      },
      transactions: txs,
    },
    relations: {
      ...state.relations,
      sponsorRating: Math.min(100, state.relations.sponsorRating + (style === 'LUXURY_WATCH' ? 3 : 0)),
      fanHype: Math.min(100, state.relations.fanHype + (style === 'STREETWEAR' ? 3 : 0)),
    },
  };
}

export type WeeklyAgendaActionId =
  | 'SIMULATOR'
  | 'FITNESS'
  | 'SPONSOR_DAY'
  | 'REST_LUXURY'
  | 'JUNIOR_COACH';

export function performWeeklyAgendaAction(
  state: CareerState,
  actionId: WeeklyAgendaActionId
): CareerState {
  if ((state.weeklyActionsRemaining ?? 0) <= 0 || state.weeklyActionsDone?.includes(actionId)) {
    return state;
  }
  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
  const rel = { ...state.relations };
  const drivers = state.drivers.map((d) => ({ ...d, stats: { ...d.stats } }));
  let pf = state.personalFinances;
  let energy = state.energy ?? 84;
  let buff: WeekendFormBuff = state.weekendFormBuff
    ? { ...state.weekendFormBuff }
    : { setupBonusPct: 0, paceBonusSec: 0, startBonus: 0, label: '' };
  let juniorTeam = state.juniorTeam
    ? { ...state.juniorTeam, drivers: state.juniorTeam.drivers.map((d) => ({ ...d })) }
    : null;
  let summaryText = '';

  const p = state.playerDriverId ? drivers.find((d) => d.id === state.playerDriverId) : null;
  const addXp = (amt: number) => {
    if (!p) return;
    const totalXp = (p.xp ?? 0) + amt;
    p.skillPoints = (p.skillPoints ?? 0) + Math.floor(totalXp / 350);
    p.xp = totalXp % 350;
  };

  if (actionId === 'SIMULATOR') {
    energy = clamp(energy - 16);
    rel.engineerRelation = clamp(rel.engineerRelation + 7);
    rel.teamTrust = clamp(rel.teamTrust + 3);
    buff.setupBonusPct = Math.min(10, buff.setupBonusPct + 5);
    buff.label = 'Simulateur Usine Validé (+5% Setup)';
    addXp(75);
    summaryText = 'Journée Simulateur avec ton ingénieur : +7 Complicité, +5% Setup GP, -16% Énergie.';
  } else if (actionId === 'FITNESS') {
    energy = clamp(energy - 18);
    buff.paceBonusSec = +(Math.max(-0.18, buff.paceBonusSec - 0.08)).toFixed(2);
    buff.label = 'Affûtage Physique (-0.08s/t)';
    addXp(95);
    rel.teamTrust = clamp(rel.teamTrust + 2);
    summaryText = 'Stage Physique & Réflexes : +95 XP, -0.08s/tour ce GP, -18% Énergie.';
  } else if (actionId === 'SPONSOR_DAY') {
    energy = clamp(energy - 14);
    rel.sponsorRating = clamp(rel.sponsorRating + 8);
    rel.fanHype = clamp(rel.fanHype + 5);
    const cashGain = state.category === 'F1' ? 0.25 : 0.08;
    pf = {
      ...pf,
      cash: +(pf.cash + cashGain).toFixed(2),
      totalEarned: +(pf.totalEarned + cashGain).toFixed(2),
      transactions: [
        {
          id: `ptx-agsp-${Date.now()}`,
          round: state.currentRound,
          season: state.season,
          label: 'Journée Tournage & Activation Sponsors',
          amount: cashGain,
          category: 'BONUS' as const,
        },
        ...pf.transactions,
      ].slice(0, 50),
    };
    summaryText = `Opération Sponsors : +8 Sponsors, +5 Hype, +$${cashGain.toFixed(2)}M Perso, -14% Énergie.`;
  } else if (actionId === 'REST_LUXURY') {
    const luxBonus =
      (pf.ownedLifestyleIds.includes('lux-como-villa') ? 8 : 0) +
      (pf.ownedLifestyleIds.includes('lux-yacht') ? 8 : 0) +
      (pf.ownedLifestyleIds.includes('lux-monaco-apt') ? 6 : 0) +
      (pf.ownedLifestyleIds.includes('perf-cryo') ? 6 : 0);
    const gain = Math.min(44, 24 + luxBonus);
    energy = clamp(energy + gain);
    summaryText = `Récupération & Repos${luxBonus > 0 ? ' (Bonus Luxe/Cryo !)' : ''} : +${gain}% Énergie (Forme ${energy}%).`;
  } else if (actionId === 'JUNIOR_COACH' && juniorTeam) {
    energy = clamp(energy - 10);
    juniorTeam.drivers.forEach((d) => {
      if (d.rating < 90) d.rating += 1;
    });
    rel.fanHype = clamp(rel.fanHype + 4);
    summaryText = `Coaching ${juniorTeam.name} (${juniorTeam.category}) : +1 Note pour tes 2 jeunes pilotes !`;
  }

  return {
    ...state,
    drivers,
    relations: rel,
    personalFinances: pf,
    energy,
    weeklyActionsRemaining: Math.max(0, (state.weeklyActionsRemaining ?? 2) - 1),
    weeklyActionsDone: [...(state.weeklyActionsDone ?? []), actionId],
    weekendFormBuff: buff.label ? buff : state.weekendFormBuff,
    juniorTeam,
    newsFeed: [
      {
        id: `news-ag-${Date.now()}`,
        round: state.currentRound,
        title: `Agenda Inter-GP : ${actionId}`,
        body: summaryText,
        tag: 'AGENDA',
      },
      ...state.newsFeed,
    ].slice(0, 45),
  };
}

export function autoPrepareWeeklyAgenda(state: CareerState): {
  state: CareerState;
  actions: WeeklyAgendaActionId[];
} {
  let next = state;
  const actions: WeeklyAgendaActionId[] = [];
  let guard = 0;
  while ((next.weeklyActionsRemaining ?? 0) > 0 && guard < 4) {
    guard++;
    const done = next.weeklyActionsDone ?? [];
    let choice: WeeklyAgendaActionId | null = null;
    if ((next.energy ?? 84) < 58 && !done.includes('REST_LUXURY')) {
      choice = 'REST_LUXURY';
    } else if (!done.includes('SIMULATOR')) {
      choice = 'SIMULATOR';
    } else if (!done.includes('FITNESS')) {
      choice = 'FITNESS';
    } else if (!done.includes('SPONSOR_DAY')) {
      choice = 'SPONSOR_DAY';
    } else if (!done.includes('REST_LUXURY')) {
      choice = 'REST_LUXURY';
    }
    if (!choice) break;
    next = performWeeklyAgendaAction(next, choice);
    actions.push(choice);
  }
  return { state: next, actions };
}

export function updateHelmetConfig(state: CareerState, helmetConfig: HelmetConfig): CareerState {
  return { ...state, helmetConfig };
}

export function setRaceTacticalPlan(state: CareerState, plan: RaceTacticalPlan): CareerState {
  return { ...state, selectedTacticalPlan: plan };
}

export function foundJuniorTeam(state: CareerState, teamName: string, color: string): CareerState {
  const COST = 8.5;
  if (state.juniorTeam || state.personalFinances.cash < COST) return state;

  const cleanName = teamName.trim() || `${state.managerName.split(' ')[1] ?? 'Apex'} Junior Racing`;
  const juniorTeam: JuniorTeamState = {
    name: cleanName,
    color: color || '#10B981',
    category: 'F3',
    level: 1,
    drivers: [
      { id: 'jr-1', name: 'Lucas Bernard', flag: '🇫🇷', age: 17, rating: 71, points: 0 },
      { id: 'jr-2', name: 'Matteo Rossi', flag: '🇮🇹', age: 18, rating: 70, points: 0 },
    ],
    teamPoints: 0,
    standingsPos: 8,
    totalProfit: 0,
    lastRaceSummary: 'Écurie fondée — prête pour la prochaine manche F3 !',
  };

  const pf: PersonalFinances = {
    ...state.personalFinances,
    cash: +(state.personalFinances.cash - COST).toFixed(2),
    prestige: state.personalFinances.prestige + 40,
    transactions: [
      {
        id: `ptx-jr-found-${Date.now()}`,
        round: state.currentRound,
        season: state.season,
        label: `Fondation Écurie Junior F3 : ${cleanName}`,
        amount: -COST,
        category: 'INVESTMENT' as const,
      },
      ...state.personalFinances.transactions,
    ].slice(0, 50),
  };

  const art: PressArticle = {
    id: `art-jr-found-${Date.now()}`,
    round: state.currentRound,
    season: state.season,
    outlet: "L'Équipe Motorsport",
    tag: 'LIFESTYLE',
    headline: `OFFICIEL : ${state.managerName.toUpperCase()} FONDE SA PROPRE ÉCURIE JUNIOR « ${cleanName.toUpperCase()} » !`,
    lead: `Un investissement personnel de $${COST}M pour lancer deux jeunes espoirs en Formule 3 et bâtir une dynastie motorsport.`,
  };

  return {
    ...state,
    juniorTeam,
    personalFinances: pf,
    relations: {
      ...state.relations,
      fanHype: Math.min(100, state.relations.fanHype + 10),
      sponsorRating: Math.min(100, state.relations.sponsorRating + 8),
    },
    pressArticles: [art, ...state.pressArticles].slice(0, 45),
  };
}

export function upgradeJuniorTeam(state: CareerState): CareerState {
  const jt = state.juniorTeam;
  if (!jt || jt.level >= 5) return state;
  const cost = +(2.5 + jt.level * 1.5).toFixed(2);
  if (state.personalFinances.cash < cost) return state;

  const nextLevel = jt.level + 1;
  const promotedToF2 = nextLevel >= 3 && jt.category === 'F3';
  const nextJr: JuniorTeamState = {
    ...jt,
    level: nextLevel,
    category: nextLevel >= 3 ? 'F2' : 'F3',
    drivers: jt.drivers.map((d) => ({ ...d, rating: Math.min(92, d.rating + 2) })),
    lastRaceSummary: promotedToF2
      ? `🚀 Promotion officielle en Formule 2 (Niveau ${nextLevel}) !`
      : `Infrastructure & ingénieurs améliorés au Niveau ${nextLevel} !`,
  };

  return {
    ...state,
    juniorTeam: nextJr,
    personalFinances: {
      ...state.personalFinances,
      cash: +(state.personalFinances.cash - cost).toFixed(2),
      prestige: state.personalFinances.prestige + (promotedToF2 ? 25 : 10),
      transactions: [
        {
          id: `ptx-jr-upg-${Date.now()}`,
          round: state.currentRound,
          season: state.season,
          label: promotedToF2
            ? `Promotion ${jt.name} en Formule 2`
            : `Amélioration ${jt.name} (Niv. ${nextLevel})`,
          amount: -cost,
          category: 'INVESTMENT' as const,
        },
        ...state.personalFinances.transactions,
      ].slice(0, 50),
    },
  };
}

// === DRIVER DEEP-MODE ACTIONS (v10) ===
export function setDriverRdPreference(state: CareerState, dept: CarDepartment): CareerState {
  if (state.mode !== 'driver') return state;
  return {
    ...state,
    driverRdPreference: dept,
    relations: {
      ...state.relations,
      engineerRelation: Math.min(100, state.relations.engineerRelation + 2),
    },
  };
}

export function hirePersonalAgent(state: CareerState, agentId: string): CareerState {
  const agent = PERSONAL_AGENTS.find((a) => a.id === agentId);
  if (!agent || state.activeAgentId === agentId || state.personalFinances.cash < agent.signCost) {
    return state;
  }
  return {
    ...state,
    activeAgentId: agent.id,
    personalFinances: {
      ...state.personalFinances,
      cash: +(state.personalFinances.cash - agent.signCost).toFixed(2),
      prestige: state.personalFinances.prestige + (agent.tier === 'SUPER' ? 20 : agent.tier === 'PRO' ? 10 : 5),
      transactions: [
        {
          id: `ptx-ag-${Date.now()}`,
          round: state.currentRound,
          season: state.season,
          label: `Recrutement Agent : ${agent.name}`,
          amount: -agent.signCost,
          category: 'PERK' as const,
        },
        ...state.personalFinances.transactions,
      ].slice(0, 50),
    },
  };
}

export function triggerAgentSecretProbe(state: CareerState, targetTeamId: string): CareerState {
  if (state.mode !== 'driver' || !state.activeAgentId || !state.playerDriverId) return state;
  if (state.lastAgentActionRound === state.currentRound) return state;
  const agent = PERSONAL_AGENTS.find((a) => a.id === state.activeAgentId);
  const targetTeam = state.teams.find((t) => t.id === targetTeamId && t.id !== state.playerTeamId);
  const player = state.drivers.find((d) => d.id === state.playerDriverId);
  if (!agent || !targetTeam || !player) return state;

  const success = Math.random() < agent.probeSuccessBonus;
  const salaryMult = agent.tier === 'SUPER' ? 1.25 : agent.tier === 'PRO' ? 1.15 : 1.0;
  const offeredSalary = +(Math.max(player.salary * 1.15, (getCarOverall(targetTeam.car) - 70) * 0.55) * salaryMult).toFixed(1);

  if (!success) {
    return {
      ...state,
      lastAgentActionRound: state.currentRound,
      newsFeed: [
        {
          id: `news-probe-fail-${Date.now()}`,
          round: state.currentRound,
          title: `Approche secrète ${targetTeam.shortName} sans suite`,
          body: `${agent.name} a sondé ${targetTeam.name}, mais l'écurie préfère attendre plus de résultats.`,
          tag: 'AGENT',
        },
        ...state.newsFeed,
      ].slice(0, 45),
    };
  }

  const newOffer: ContractOffer = {
    id: `off-agent-${targetTeam.id}-${Date.now()}`,
    teamId: targetTeam.id,
    teamName: targetTeam.name,
    targetCategory: state.category,
    salary: offeredSalary,
    years: 2,
    role: agent.tier === 'SUPER' ? 'NUMBER_1' : 'EQUAL',
    minExpectation: `Négocié secrètement par ${agent.name}`,
    expiresRound: state.currentRound + 3,
  };

  return {
    ...state,
    lastAgentActionRound: state.currentRound,
    contractOffers: [newOffer, ...state.contractOffers.filter((o) => o.teamId !== targetTeam.id)],
    newsFeed: [
      {
        id: `news-probe-ok-${Date.now()}`,
        round: state.currentRound,
        title: `🤝 Offre secrète décrochée chez ${targetTeam.shortName} !`,
        body: `${agent.name} a obtenu un contrat de $${offeredSalary}M/an (${newOffer.role === 'NUMBER_1' ? 'Pilote #1' : 'Égalité'}).`,
        tag: 'MERCATO',
      },
      ...state.newsFeed,
    ].slice(0, 45),
  };
}

export function triggerAgentPressLeak(state: CareerState): CareerState {
  if (state.mode !== 'driver' || !state.activeAgentId || state.lastAgentActionRound === state.currentRound) {
    return state;
  }
  const agent = PERSONAL_AGENTS.find((a) => a.id === state.activeAgentId);
  if (!agent) return state;
  const drivers = state.drivers.map((d) =>
    d.id === state.playerDriverId ? { ...d, reputation: Math.min(99, d.reputation + 4) } : d
  );

  return {
    ...state,
    drivers,
    lastAgentActionRound: state.currentRound,
    relations: {
      ...state.relations,
      fanHype: Math.min(100, state.relations.fanHype + 7),
      sponsorRating: Math.min(100, state.relations.sponsorRating + 5),
      teamTrust: Math.max(15, state.relations.teamTrust - 4),
    },
    pressArticles: [
      {
        id: `art-leak-${Date.now()}`,
        round: state.currentRound,
        season: state.season,
        outlet: 'Sky Sports F1',
        tag: 'MERCATO' as const,
        headline: `FUITE PADDOCK : Plusieurs top teams prêts à casser leur tirelire pour ${state.managerName} !`,
        lead: `Selon des sources proches de ${agent.name}, la cote du pilote explose avant la fenêtre des transferts.`,
      },
      ...state.pressArticles,
    ].slice(0, 45),
  };
}

// === MANAGER DEEP-MODE ACTIONS (v10) ===
export function manufactureSparePart(
  state: CareerState,
  part: SparePartType,
  urgent: boolean
): CareerState {
  if (state.mode !== 'manager') return state;
  const baseCost = part === 'floors' ? 1.1 : part === 'suspensions' ? 0.85 : 0.7;
  const cost = +(baseCost * (urgent ? 1.55 : 1)).toFixed(2);
  const teams = state.teams.map((t) => ({ ...t }));
  const team = teams.find((t) => t.id === state.playerTeamId);
  if (!team || team.budget < cost || team.costCapUsed + cost > team.costCapLimit) return state;

  team.budget = +(team.budget - cost).toFixed(2);
  team.costCapUsed = +(team.costCapUsed + cost).toFixed(2);
  const labelMap: Record<SparePartType, string> = {
    frontWings: 'Aileron Avant',
    floors: 'Fond Plat Carbone',
    suspensions: 'Suspension',
  };

  return {
    ...state,
    teams,
    spareParts: {
      ...state.spareParts,
      [part]: state.spareParts[part] + (urgent ? 2 : 1),
    },
    transactions: [
      {
        id: `tx-sppart-${Date.now()}`,
        round: state.currentRound,
        label: `Fabrication ${urgent ? 'URGENCE (x2)' : '(x1)'} : ${labelMap[part]}`,
        amount: -cost,
        category: 'RD' as const,
      },
      ...state.transactions,
    ].slice(0, 80),
  };
}

export function assignPrototypeToDriver(state: CareerState, driverId: string): CareerState {
  if (state.mode !== 'manager' || !state.spareParts.pendingPrototype) return state;
  const proto = state.spareParts.pendingPrototype;
  const teams = state.teams.map((t) => ({ ...t, car: { ...t.car } }));
  const team = teams.find((t) => t.id === state.playerTeamId);
  if (!team) return state;

  team.car[proto.dept] = Math.min(99, +(team.car[proto.dept] + proto.gain).toFixed(1));
  const drivers: Driver[] = state.drivers.map((d) => {
    if (d.teamId !== team.id) return d;
    return d.id === driverId
      ? { ...d, morale: Math.min(100, d.morale + 8) }
      : { ...d, morale: Math.max(30, d.morale - 7) };
  });
  const chosen = drivers.find((d) => d.id === driverId);

  return {
    ...state,
    teams,
    drivers,
    spareParts: {
      ...state.spareParts,
      pendingPrototype: null,
      priorityDriverId: driverId,
    },
    relations: {
      ...state.relations,
      teammateRelation: Math.max(15, state.relations.teammateRelation - 5),
      engineerRelation: Math.min(100, state.relations.engineerRelation + 3),
    },
    newsFeed: [
      {
        id: `news-proto-${Date.now()}`,
        round: state.currentRound,
        title: `Prototype confié à ${chosen?.lastName ?? 'Pilote'} (+${proto.gain} ${DEPARTMENT_INFO[proto.dept].short})`,
        body: `L’autre côté du garage digère difficilement de devoir attendre le prochain GP (-5 Harmonie).`,
        tag: 'R&D',
      },
      ...state.newsFeed,
    ].slice(0, 45),
  };
}

export function voteFiaCommission(state: CareerState, optionId: string): CareerState {
  const vote = state.pendingFiaVote;
  if (!vote) return state;
  const opt = vote.options.find((o) => o.id === optionId);
  if (!opt) return state;

  const teams = state.teams.map((t) => ({ ...t, car: { ...t.car } }));
  const nextRules: FiaRuleKey[] = [...state.activeFiaRules];
  const rel = { ...state.relations };

  if (opt.ruleKey !== 'STATUS_QUO' && !nextRules.includes(opt.ruleKey)) {
    nextRules.push(opt.ruleKey);
    if (opt.ruleKey === 'COST_CAP_PLUS') {
      teams.forEach((t) => {
        t.costCapLimit = 145.0;
      });
    } else if (opt.ruleKey === 'ENGINE_FREEZE') {
      teams.forEach((t) => {
        t.car.reliability = Math.min(99, +(t.car.reliability + 2).toFixed(1));
      });
    }
  } else {
    rel.teamTrust = Math.min(100, rel.teamTrust + 4);
    rel.sponsorRating = Math.min(100, rel.sponsorRating + 4);
  }

  return {
    ...state,
    teams,
    relations: rel,
    activeFiaRules: nextRules,
    pendingFiaVote: null,
    pressArticles: [
      {
        id: `art-fia-vote-${Date.now()}`,
        round: state.currentRound,
        season: state.season,
        outlet: 'F1 FIA Officiel',
        tag: 'TECHNIQUE' as const,
        headline: `COMMISSION F1 : LA PROPOSITION « ${opt.label.toUpperCase()} » ADOPTÉE !`,
        lead: `${state.managerName} a pesé dans le vote des Team Principals. ${opt.summary}`,
      },
      ...state.pressArticles,
    ].slice(0, 45),
  };
}

export function fileFiaProtest(state: CareerState, targetTeamId: string): CareerState {
  if (state.mode !== 'manager' || state.lastFiaProtestRound === state.currentRound) return state;
  const teams = state.teams.map((t) => ({ ...t, car: { ...t.car } }));
  const myTeam = teams.find((t) => t.id === state.playerTeamId);
  const rival = teams.find((t) => t.id === targetTeamId && t.id !== state.playerTeamId);
  if (!myTeam || !rival || myTeam.budget < 0.5) return state;

  myTeam.budget = +(myTeam.budget - 0.5).toFixed(2);
  const upheld = Math.random() < 0.48;
  if (upheld) {
    rival.car.aeroHigh = Math.max(65, +(rival.car.aeroHigh - 1.3).toFixed(1));
  }

  return {
    ...state,
    teams,
    lastFiaProtestRound: state.currentRound,
    relations: {
      ...state.relations,
      fanHype: Math.min(100, state.relations.fanHype + 6),
      teamTrust: upheld
        ? Math.min(100, state.relations.teamTrust + 5)
        : Math.max(15, state.relations.teamTrust - 3),
    },
    transactions: [
      {
        id: `tx-prot-${Date.now()}`,
        round: state.currentRound,
        label: `Frais de réclamation technique FIA vs ${rival.shortName}`,
        amount: -0.5,
        category: 'MEDIA' as const,
      },
      ...state.transactions,
    ].slice(0, 80),
    pressArticles: [
      {
        id: `art-prot-${Date.now()}`,
        round: state.currentRound,
        season: state.season,
        outlet: 'Auto Motor und Sport',
        tag: 'UNE' as const,
        headline: upheld
          ? `BOMBE FIA : ${rival.shortName.toUpperCase()} CONTRAINT DE MODIFIER SON AÉRO APRÈS LA PLAINTE DE ${myTeam.shortName.toUpperCase()} !`
          : `RÉCLAMATION REJETÉE : La FIA blanchit ${rival.shortName} face à ${myTeam.shortName}`,
        lead: upheld
          ? `Les commissaires techniques donnent raison à ${state.managerName} (-1.3 Aéro Rapide pour ${rival.shortName}).`
          : `La plainte de ${state.managerName} a électrisé le paddock mais la voiture rivale est jugée conforme.`,
      },
      ...state.pressArticles,
    ].slice(0, 45),
  };
}

export function hireStaffCandidate(state: CareerState, candidateId: string): CareerState {
  if (state.mode !== 'manager') return state;
  const cand = state.staffMarket.find((c) => c.id === candidateId);
  const teams = state.teams.map((t) => ({ ...t }));
  const team = teams.find((t) => t.id === state.playerTeamId);
  if (!cand || !team || team.budget < cand.buyoutFee) return state;

  team.budget = +(team.budget - cand.buyoutFee).toFixed(2);
  const arrival = {
    candidate: cand,
    arrivesAtRound: state.currentRound + cand.gardeningRounds,
    arrivesAtSeason: state.season,
  };

  return {
    ...state,
    teams,
    staffMarket: state.staffMarket.filter((c) => c.id !== candidateId),
    pendingStaffArrivals: [...state.pendingStaffArrivals, arrival],
    transactions: [
      {
        id: `tx-staff-${Date.now()}`,
        round: state.currentRound,
        label: `Débauchage Staff : ${cand.name} (${cand.roleLabel})`,
        amount: -cand.buyoutFee,
        category: 'SALARY' as const,
      },
      ...state.transactions,
    ].slice(0, 80),
    newsFeed: [
      {
        id: `news-sthire-${Date.now()}`,
        round: state.currentRound,
        title: `🧑‍🔬 Recrutement : ${cand.name} (${cand.rating}/99) signe !`,
        body: `Arrivée à l'usine après ${cand.gardeningRounds} GP de gardening leave (GP #${arrival.arrivesAtRound}).`,
        tag: 'STAFF',
      },
      ...state.newsFeed,
    ].slice(0, 45),
  };
}

export function scoutProspectDriver(state: CareerState, prospectId: string): CareerState {
  if (state.mode !== 'manager') return state;
  const target = state.scoutedProspects.find((p) => p.id === prospectId);
  const teams = state.teams.map((t) => ({ ...t }));
  const team = teams.find((t) => t.id === state.playerTeamId);
  if (!target || target.scoutedLevel >= 2 || !team || team.budget < 0.35) return state;

  team.budget = +(team.budget - 0.35).toFixed(2);
  const scoutedProspects = state.scoutedProspects.map((p) =>
    p.id === prospectId ? { ...p, scoutedLevel: (p.scoutedLevel + 1) as 0 | 1 | 2 } : p
  );

  return {
    ...state,
    teams,
    scoutedProspects,
    transactions: [
      {
        id: `tx-scout-${Date.now()}`,
        round: state.currentRound,
        label: `Rapport Scouting : ${target.name} (${target.series})`,
        amount: -0.35,
        category: 'SALARY' as const,
      },
      ...state.transactions,
    ].slice(0, 80),
  };
}

export function signScoutedProspect(state: CareerState, prospectId: string): CareerState {
  if (state.mode !== 'manager') return state;
  const target = state.scoutedProspects.find((p) => p.id === prospectId && !p.signed);
  const teams = state.teams.map((t) => ({ ...t }));
  const team = teams.find((t) => t.id === state.playerTeamId);
  if (!target || !team || team.budget < target.signingCost || state.academyDriverIds.length >= 2) {
    return state;
  }

  team.budget = +(team.budget - target.signingCost).toFixed(2);
  const parts = target.name.split(' ');
  const firstName = parts[0] ?? target.name;
  const lastName = parts.slice(1).join(' ') || 'Junior';
  const newDriverId = `acad-${target.id}-${Date.now()}`;
  const newDriver: Driver = {
    id: newDriverId,
    firstName,
    lastName,
    code: lastName.slice(0, 3).toUpperCase(),
    number: 50 + Math.floor(Math.random() * 45),
    nationality: 'International',
    flag: target.flag,
    age: target.age,
    teamId: null,
    seat: null,
    stats: {
      pace: target.currentOvr + 1,
      qualiPace: target.currentOvr,
      racecraft: target.currentOvr,
      tireManagement: target.currentOvr - 2,
      consistency: target.currentOvr - 1,
      wetSkill: target.currentOvr,
      awareness: target.currentOvr,
      experience: 55,
    },
    potential: target.truePotential,
    salary: 0.8,
    contractYears: 3,
    morale: 95,
    reputation: 58,
    careerStats: {
      races: 0,
      wins: 0,
      podiums: 0,
      poles: 0,
      fastestLaps: 0,
      points: 0,
      dnfs: 0,
      bestFinish: 20,
      sprintWins: 0,
      titles: 0,
    },
    puPool: createFreshPuPool(),
  };

  return {
    ...state,
    teams,
    drivers: [...state.drivers, newDriver],
    academyDriverIds: [...state.academyDriverIds, newDriverId],
    scoutedProspects: state.scoutedProspects.map((p) =>
      p.id === prospectId ? { ...p, signed: true } : p
    ),
    transactions: [
      {
        id: `tx-signsc-${Date.now()}`,
        round: state.currentRound,
        label: `Signature Pépite Académie : ${target.name}`,
        amount: -target.signingCost,
        category: 'SALARY' as const,
      },
      ...state.transactions,
    ].slice(0, 80),
  };
}

export function switchEngineSupplier(
  state: CareerState,
  supplierId: EngineSupplierOption['id']
): CareerState {
  if (state.mode !== 'manager') return state;
  const opt = ENGINE_SUPPLIER_OPTIONS.find((e) => e.id === supplierId);
  const teams = state.teams.map((t) => ({ ...t, car: { ...t.car } }));
  const team = teams.find((t) => t.id === state.playerTeamId);
  if (!opt || !team || team.engineSupplier === opt.id) return state;

  const fee = +(opt.annualFee * 0.45).toFixed(2);
  if (team.budget < fee) return state;
  team.budget = +(team.budget - fee).toFixed(2);
  team.engineSupplier = opt.id;
  team.car.powerUnit = opt.powerUnit;
  team.car.reliability = opt.reliability;

  return {
    ...state,
    teams,
    engineContractRacesLeft: 16,
    transactions: [
      {
        id: `tx-eng-${Date.now()}`,
        round: state.currentRound,
        label: `Nouveau Contrat Motoriste : ${opt.label}`,
        amount: -fee,
        category: 'RD' as const,
      },
      ...state.transactions,
    ].slice(0, 80),
    pressArticles: [
      {
        id: `art-eng-${Date.now()}`,
        round: state.currentRound,
        season: state.season,
        outlet: 'Motorsport.com',
        tag: 'TECHNIQUE' as const,
        headline: `ACCORD MOTORISTE : ${team.shortName.toUpperCase()} PASSE AU BLOC ${opt.label.toUpperCase()} !`,
        lead: `Nouveau partenariat moteur signé ($${fee}M d'intégration) : Puissance ${opt.powerUnit}/99, Fiabilité ${opt.reliability}/99.`,
      },
      ...state.pressArticles,
    ].slice(0, 45),
  };
}

// === v12 ACTIONS: PRE-SEASON TESTING, FORM STREAK COACHING, Q3 TOW & DRIVER->MANAGER TAKEOVER ===
export function runPreSeasonTestDay(
  state: CareerState,
  program: 'AERO' | 'RELIABILITY' | 'PACE'
): CareerState {
  const test = state.preSeasonTest;
  if (!test || test.completed) return state;

  const teams = state.teams.map((t) => ({ ...t, car: { ...t.car } }));
  const drivers = state.drivers.map((d) => ({ ...d, stats: { ...d.stats } }));
  const team = teams.find((t) => t.id === state.playerTeamId);
  const rel = { ...state.relations };
  let buff: WeekendFormBuff = state.weekendFormBuff
    ? { ...state.weekendFormBuff }
    : { setupBonusPct: 0, paceBonusSec: 0, startBonus: 0, label: '' };

  let aeroGain = test.aeroGain;
  let reliabilityGain = test.reliabilityGain;
  let chassisGain = test.chassisGain;
  let entryLog = '';

  if (program === 'AERO' && team) {
    team.car.aeroHigh = Math.min(99, +(team.car.aeroHigh + 0.8).toFixed(1));
    team.car.aeroLow = Math.min(99, +(team.car.aeroLow + 0.6).toFixed(1));
    aeroGain = +(aeroGain + 0.8).toFixed(1);
    buff.setupBonusPct = Math.min(10, buff.setupBonusPct + 3);
    buff.label = 'Corrélation Essais Hivernaux';
    entryLog = `Jour ${test.day} (Aéro CFD) : +0.8 Aéro Rapide, +0.6 Aéro Lente & +3% Setup pour le GP #1 !`;
  } else if (program === 'RELIABILITY' && team) {
    team.car.reliability = Math.min(99, +(team.car.reliability + 1.4).toFixed(1));
    reliabilityGain = +(reliabilityGain + 1.4).toFixed(1);
    rel.engineerRelation = Math.min(100, rel.engineerRelation + 4);
    entryLog = `Jour ${test.day} (Longs Relais) : 138 tours bouclés ! +1.4 Fiabilité & +4 Complicité Ingénieur.`;
  } else if (team) {
    team.car.chassis = Math.min(99, +(team.car.chassis + 0.9).toFixed(1));
    chassisGain = +(chassisGain + 0.9).toFixed(1);
    buff.paceBonusSec = +(Math.max(-0.18, buff.paceBonusSec - 0.05)).toFixed(2);
    buff.label = 'Chronos Essais Bahreïn';
    if (state.mode === 'driver' && state.playerDriverId) {
      const p = drivers.find((d) => d.id === state.playerDriverId);
      if (p) {
        const totalXp = (p.xp ?? 0) + 75;
        p.skillPoints = (p.skillPoints ?? 0) + Math.floor(totalXp / 350);
        p.xp = totalXp % 350;
      }
    }
    entryLog = `Jour ${test.day} (Simulation Qualifs) : +0.9 Châssis, -0.05s/t GP #1 & +75 XP !`;
  }

  const nextDay = test.day + 1;
  const completed = nextDay > 3;

  return {
    ...state,
    teams,
    drivers,
    relations: rel,
    weekendFormBuff: buff.label ? buff : state.weekendFormBuff,
    preSeasonTest: {
      ...test,
      day: nextDay,
      completed,
      aeroGain,
      reliabilityGain,
      chassisGain,
      log: [...test.log, entryLog],
    },
    pressArticles: completed
      ? [
          {
            id: `art-test-${state.season}-${Date.now()}`,
            round: 1,
            season: state.season,
            outlet: 'Auto Motor und Sport',
            tag: 'TECHNIQUE' as const,
            headline: `FIN DES ESSAIS HIVERNAUX ${state.season} : ${team?.shortName.toUpperCase()} AFFICHE SES AMBITIONS !`,
            lead: `Bilan des 3 jours à Bahreïn : Aéro +${aeroGain}, Fiabilité +${reliabilityGain}, Châssis +${chassisGain}. Place au premier Grand Prix !`,
          },
          ...state.pressArticles,
        ].slice(0, 45)
      : state.pressArticles,
  };
}

export function breakColdStreakCoaching(state: CareerState): CareerState {
  if (state.formStreak !== 'COLD') return state;
  const cost = 0.2;
  if (state.personalFinances.cash < cost) return state;

  return {
    ...state,
    formStreak: 'NEUTRAL',
    energy: Math.min(100, (state.energy ?? 70) + 12),
    relations: {
      ...state.relations,
      teamTrust: Math.min(100, state.relations.teamTrust + 4),
      engineerRelation: Math.min(100, state.relations.engineerRelation + 4),
    },
    personalFinances: {
      ...state.personalFinances,
      cash: +(state.personalFinances.cash - cost).toFixed(2),
      transactions: [
        {
          id: `ptx-coach-${Date.now()}`,
          round: state.currentRound,
          season: state.season,
          label: 'Séance Coaching Mental & Reset Confiance',
          amount: -cost,
          category: 'PERK' as const,
        },
        ...state.personalFinances.transactions,
      ].slice(0, 50),
    },
  };
}

export function applyQualiTowImpact(state: CareerState): CareerState {
  return {
    ...state,
    relations: {
      ...state.relations,
      teammateRelation: Math.max(10, state.relations.teammateRelation - 5),
    },
  };
}

export function convertDriverToTeamPrincipal(
  state: CareerState,
  targetTeamId: string
): CareerState {
  if (state.mode !== 'driver' || !state.playerDriverId) return state;
  const TAKEOVER_COST = 6.0;
  const pf = state.personalFinances;
  const player = state.drivers.find((d) => d.id === state.playerDriverId);
  const targetTeam = state.teams.find((t) => t.id === targetTeamId) ?? state.teams.find((t) => t.id === state.playerTeamId);
  if (!player || !targetTeam) return state;

  // Allow takeover either by paying $6M buyout OR retiring into management of current team if cash >= $2.5M
  const cost = targetTeam.id === state.playerTeamId ? Math.min(pf.cash, 2.5) : TAKEOVER_COST;
  if (pf.cash < cost) return state;

  const drivers = state.drivers.map((d) => ({ ...d }));
  const retiredMe = drivers.find((d) => d.id === player.id);
  const oldTeamId = player.teamId;
  const oldSeat = player.seat;

  if (retiredMe) {
    retiredMe.teamId = null;
    retiredMe.seat = null;
    retiredMe.isPlayer = false;
  }

  // Fill the vacated seat with top free agent
  const sub = drivers
    .filter((d) => d.teamId === null && d.id !== player.id)
    .sort((a, b) => getDriverOverall(b.stats) - getDriverOverall(a.stats))[0];
  if (sub && oldTeamId && oldSeat) {
    sub.teamId = oldTeamId;
    sub.seat = oldSeat;
    sub.contractYears = 2;
  }

  const legendEntry: RetiredLegendRecord = {
    id: `ret-player-${state.season}-${Date.now()}`,
    name: `${player.firstName} ${player.lastName}`,
    flag: player.flag,
    lastTeam: state.teams.find((t) => t.id === oldTeamId)?.shortName ?? targetTeam.shortName,
    retiredSeason: state.season,
    age: player.age,
    wins: player.careerStats.wins,
    podiums: player.careerStats.podiums,
    titles: player.careerStats.titles ?? 0,
  };

  return {
    ...state,
    mode: 'manager',
    category: 'F1',
    playerDriverId: null,
    playerTeamId: targetTeam.id,
    formerDriverName: `${player.firstName} ${player.lastName}`,
    drivers,
    retiredLegends: [legendEntry, ...(state.retiredLegends ?? [])],
    staffMarket: state.staffMarket.length > 0 ? state.staffMarket : createInitialStaffMarket(),
    scoutedProspects:
      state.scoutedProspects.length > 0 ? state.scoutedProspects : createInitialScoutedProspects(),
    pendingFiaVote: state.pendingFiaVote ?? createFiaCommissionVote(state.season, state.currentRound),
    personalFinances: {
      ...pf,
      cash: +(pf.cash - cost).toFixed(2),
      prestige: pf.prestige + 45,
      annualPersonalSalary: Math.max(4.5, pf.annualPersonalSalary),
      transactions: [
        {
          id: `ptx-takeover-${Date.now()}`,
          round: state.currentRound,
          season: state.season,
          label: `Reconversion Team Principal : ${targetTeam.name}`,
          amount: -cost,
          category: 'INVESTMENT' as const,
        },
        ...pf.transactions,
      ].slice(0, 50),
    },
    pressArticles: [
      {
        id: `art-takeover-${Date.now()}`,
        round: state.currentRound,
        season: state.season,
        outlet: "L'Équipe Motorsport",
        tag: 'UNE' as const,
        headline: `HISTORIQUE : ${player.firstName.toUpperCase()} ${player.lastName.toUpperCase()} RACCROCHE LE CASQUE ET DEVIENT TEAM PRINCIPAL DE ${targetTeam.shortName.toUpperCase()} !`,
        lead: `Après ${player.careerStats.races} départs (${player.careerStats.wins} victoire(s), ${player.careerStats.podiums} podium(s)), la star bascule sur le mur des stands pour diriger ${targetTeam.name} !`,
      },
      ...state.pressArticles,
    ].slice(0, 45),
  };
}

// === v13 ACTIONS: CAR LIVERY STUDIO, SPECIAL EDITION GP LIVERY & DIFFICULTY SETTINGS ===
export function updateCarLivery(state: CareerState, liveryConfig: CarLiveryConfig): CareerState {
  return { ...state, liveryConfig };
}

export function activateSpecialEditionLivery(
  state: CareerState,
  preset: { name: string; primary: string; secondary: string; accent: string; pattern: CarLiveryConfig['pattern'] }
): CareerState {
  if (state.liveryConfig.specialEditionRound === state.currentRound) return state;
  const team = state.teams.find((t) => t.id === state.playerTeamId);
  return {
    ...state,
    liveryConfig: {
      primary: preset.primary,
      secondary: preset.secondary,
      accent: preset.accent,
      pattern: preset.pattern,
      specialEditionName: preset.name,
      specialEditionRound: state.currentRound,
    },
    relations: {
      ...state.relations,
      fanHype: Math.min(100, state.relations.fanHype + 9),
      sponsorRating: Math.min(100, state.relations.sponsorRating + 8),
    },
    pressArticles: [
      {
        id: `art-liv-${Date.now()}`,
        round: state.currentRound,
        season: state.season,
        outlet: 'F1 Paddock Design',
        tag: 'LIFESTYLE' as const,
        headline: `LIVRÉE SPÉCIALE : ${team?.shortName.toUpperCase() ?? 'ÉCURIE'} DÉVOILE « ${preset.name.toUpperCase()} » !`,
        lead: `Les fans s'enflamment sur les réseaux sociaux ! Un coup marketing retentissant (+9 Hype Fans, +8 Sponsors).`,
      },
      ...state.pressArticles,
    ].slice(0, 45),
  };
}

export function updateDifficultySettings(
  state: CareerState,
  aiDifficulty: AiDifficulty,
  chaosMode: RaceChaosMode
): CareerState {
  return { ...state, aiDifficulty, chaosMode };
}

// === v14.2 MANAGER BOARDROOM ACTIONS ===
export function rushUpgradeProject(state: CareerState, upgradeId: string): CareerState {
  const rushCost = 1.8;
  const teams = state.teams.map((t) => ({
    ...t,
    car: { ...t.car },
    activeUpgrades: t.activeUpgrades.map((u) => ({ ...u })),
    completedUpgrades: [...t.completedUpgrades],
  }));
  const team = teams.find((t) => t.id === state.playerTeamId);
  if (!team || team.budget < rushCost || team.costCapUsed + rushCost > team.costCapLimit) {
    return state;
  }
  const idx = team.activeUpgrades.findIndex((u) => u.id === upgradeId);
  if (idx === -1) return state;

  const proj = team.activeUpgrades[idx];
  team.budget = +(team.budget - rushCost).toFixed(2);
  team.costCapUsed = +(team.costCapUsed + rushCost).toFixed(2);
  proj.weeksRemaining = Math.max(0, proj.weeksRemaining - 1);

  const news = [...state.newsFeed];
  if (proj.weeksRemaining === 0) {
    team.activeUpgrades.splice(idx, 1);
    const actualGain = proj.expectedGain;
    team.car[proj.department] = Math.min(99, +(team.car[proj.department] + actualGain).toFixed(1));
    team.completedUpgrades.push({ ...proj, weeksRemaining: 0 });
    news.unshift({
      id: `news-rush-${Date.now()}`,
      round: state.currentRound,
      title: `⚡ Livraison Express Usine : ${proj.name} montée sur les F1 !`,
      body: `Les heures supplémentaires à l'usine ont permis de livrer la pièce en avance (+${actualGain} pts).`,
      tag: 'R&D',
    });
  } else {
    news.unshift({
      id: `news-rush-${Date.now()}`,
      round: state.currentRound,
      title: `⚡ Heures Sup. Usine : ${proj.name} accéléré (-1 GP) !`,
      body: `Il ne reste plus que ${proj.weeksRemaining} GP avant la mise en piste.`,
      tag: 'R&D',
    });
  }

  return {
    ...state,
    teams,
    newsFeed: news.slice(0, 45),
    transactions: [
      {
        id: `tx-rush-${Date.now()}`,
        round: state.currentRound,
        label: `Heures sup. livraison express : ${proj.name}`,
        amount: -rushCost,
        category: 'RD' as const,
      },
      ...state.transactions,
    ].slice(0, 80),
  };
}

export function renewTeamDriverContract(state: CareerState, driverId: string, extraYears = 2): CareerState {
  const teams = state.teams.map((t) => ({ ...t }));
  const drivers = state.drivers.map((d) => ({ ...d, stats: { ...d.stats } }));
  const team = teams.find((t) => t.id === state.playerTeamId);
  const drv = drivers.find((d) => d.id === driverId && d.teamId === state.playerTeamId);
  if (!team || !drv) return state;

  const signingBonus = +Math.max(0.8, drv.salary * 0.28).toFixed(2);
  if (team.budget < signingBonus) return state;

  team.budget = +(team.budget - signingBonus).toFixed(2);
  drv.contractYears = Math.min(5, drv.contractYears + extraYears);
  drv.salary = +(drv.salary * 1.06).toFixed(1);
  drv.morale = Math.min(100, drv.morale + 10);

  return {
    ...state,
    teams,
    drivers,
    relations: {
      ...state.relations,
      teamTrust: Math.min(100, state.relations.teamTrust + 3),
    },
    transactions: [
      {
        id: `tx-renew-${Date.now()}`,
        round: state.currentRound,
        label: `Prolongation contrat (+${extraYears} ans) : ${drv.firstName} ${drv.lastName}`,
        amount: -signingBonus,
        category: 'SALARY' as const,
      },
      ...state.transactions,
    ].slice(0, 80),
    pressArticles: [
      {
        id: `art-renew-${Date.now()}`,
        round: state.currentRound,
        season: state.season,
        outlet: 'Autosport Mercato',
        tag: 'MERCATO' as const,
        headline: `OFFICIEL : ${drv.firstName.toUpperCase()} ${drv.lastName.toUpperCase()} PROLONGE CHEZ ${team.shortName.toUpperCase()} !`,
        lead: `Nouvel engagement porté à ${drv.contractYears} an(s) pour $${drv.salary.toFixed(1)}M/an (prime $${signingBonus}M). Le pilote affiche un moral au sommet (+10).`,
      },
      ...state.pressArticles,
    ].slice(0, 45),
  };
}

export function setTeamPriorityPolicy(state: CareerState, policy: TeamPriorityPolicy): CareerState {
  if (state.teamPriorityPolicy === policy) return state;
  const drivers = state.drivers.map((d) => {
    if (d.teamId !== state.playerTeamId) return d;
    if (policy === 'EQUAL') {
      return { ...d, morale: Math.min(100, d.morale + 3) };
    }
    const isFavored = (policy === 'SEAT1' && d.seat === 1) || (policy === 'SEAT2' && d.seat === 2);
    return {
      ...d,
      morale: Math.max(25, Math.min(100, d.morale + (isFavored ? 5 : -5))),
    };
  });

  const favoredDriver =
    policy === 'EQUAL'
      ? null
      : drivers.find((d) => d.teamId === state.playerTeamId && d.seat === (policy === 'SEAT1' ? 1 : 2));

  return {
    ...state,
    drivers,
    teamPriorityPolicy: policy,
    spareParts: {
      ...state.spareParts,
      priorityDriverId: favoredDriver ? favoredDriver.id : null,
    },
    relations: {
      ...state.relations,
      teammateRelation:
        policy === 'EQUAL'
          ? Math.min(100, state.relations.teammateRelation + 5)
          : Math.max(20, state.relations.teammateRelation - 4),
    },
  };
}

export function setDriverTrainingFocus(
  state: CareerState,
  driverId: string,
  focus: DriverTrainingFocus
): CareerState {
  return {
    ...state,
    driverTrainingFocus: {
      ...(state.driverTrainingFocus ?? {}),
      [driverId]: focus,
    },
  };
}

export function grantFactoryMoraleBonus(state: CareerState): CareerState {
  const cost = 1.5;
  if (state.lastMoraleBonusRound === state.currentRound) return state;
  const teams = state.teams.map((t) => ({ ...t, staff: { ...t.staff } }));
  const team = teams.find((t) => t.id === state.playerTeamId);
  if (!team || team.budget < cost) return state;

  team.budget = +(team.budget - cost).toFixed(2);
  team.staff.pitCrewRating = Math.min(99, team.staff.pitCrewRating + 1);
  team.boardConfidence = Math.min(100, team.boardConfidence + 3);

  const drivers = state.drivers.map((d) =>
    d.teamId === state.playerTeamId ? { ...d, morale: Math.min(100, d.morale + 6) } : d
  );

  return {
    ...state,
    teams,
    drivers,
    lastMoraleBonusRound: state.currentRound,
    relations: {
      ...state.relations,
      teamTrust: Math.min(100, state.relations.teamTrust + 5),
      teammateRelation: Math.min(100, state.relations.teammateRelation + 4),
    },
    transactions: [
      {
        id: `tx-morale-${Date.now()}`,
        round: state.currentRound,
        label: 'Prime de motivation usine & mécaniciens stands',
        amount: -cost,
        category: 'SALARY' as const,
      },
      ...state.transactions,
    ].slice(0, 80),
    newsFeed: [
      {
        id: `news-morale-${Date.now()}`,
        round: state.currentRound,
        title: `🔥 Prime Usine versée chez ${team.shortName} !`,
        body: `Moral des pilotes (+6), Équipe Stands (+1 → ${team.staff.pitCrewRating}) et Confiance (+5) en forte hausse !`,
        tag: 'DIRECTION',
      },
      ...state.newsFeed,
    ].slice(0, 45),
  };
}

export function takeEmergencyInvestorInjection(state: CareerState): CareerState {
  if (state.emergencyLoanTakenSeason === state.season) return state;
  const teams = state.teams.map((t) => ({ ...t }));
  const team = teams.find((t) => t.id === state.playerTeamId);
  if (!team) return state;

  const amount = 10.0;
  team.budget = +(team.budget + amount).toFixed(2);
  team.boardConfidence = Math.max(20, team.boardConfidence - 6);

  return {
    ...state,
    teams,
    emergencyLoanTakenSeason: state.season,
    relations: {
      ...state.relations,
      sponsorRating: Math.max(20, state.relations.sponsorRating - 4),
    },
    transactions: [
      {
        id: `tx-loan-${Date.now()}`,
        round: state.currentRound,
        label: `Augmentation de capital / Avance Investisseurs (Saison ${state.season})`,
        amount,
        category: 'SPONSOR' as const,
      },
      ...state.transactions,
    ].slice(0, 80),
    newsFeed: [
      {
        id: `news-loan-${Date.now()}`,
        round: state.currentRound,
        title: `💼 Injection de capital : +$10.0M chez ${team.shortName}`,
        body: `Les actionnaires débloquent une avance exceptionnelle (-6 Confiance Conseil).`,
        tag: 'FINANCES',
      },
      ...state.newsFeed,
    ].slice(0, 45),
  };
}

// === v15 FINAL: FIA ROOKIE EL1 SESSION (2x/SEASON) & QUICK GP SIMULATION ===
export function runRookieFp1Session(state: CareerState, rookieDriverId: string): CareerState {
  const done = state.rookieFp1DoneThisSeason ?? 0;
  if (done >= 2 || state.lastRookieFp1Round === state.currentRound) return state;

  const teams = state.teams.map((t) => ({ ...t }));
  const drivers = state.drivers.map((d) => ({ ...d, stats: { ...d.stats } }));
  const team = teams.find((t) => t.id === state.playerTeamId);
  const rookie = drivers.find((d) => d.id === rookieDriverId);
  if (!team || !rookie) return state;

  const nextDone = done + 1;
  const baseGrant = 0.8;
  const fiaQuotaBonus = nextDone === 2 ? 2.5 : 0;
  const totalGrant = +(baseGrant + fiaQuotaBonus).toFixed(2);
  team.budget = +(team.budget + totalGrant).toFixed(2);
  team.boardConfidence = Math.min(100, team.boardConfidence + (nextDone === 2 ? 5 : 2));

  // Rookie gains +1 pace or qualiPace + experience!
  const growStat: keyof DriverStats = nextDone === 1 ? 'pace' : 'qualiPace';
  rookie.stats[growStat] = Math.min(rookie.potential, rookie.stats[growStat] + 1);
  rookie.stats.experience = Math.min(99, rookie.stats.experience + 2);
  rookie.morale = Math.min(100, rookie.morale + 8);

  const txs: FinancialTransaction[] = [
    {
      id: `tx-fp1-rookie-${Date.now()}`,
      round: state.currentRound,
      label:
        nextDone === 2
          ? `Test Rookie EL1 (${rookie.lastName}) + Prime Conformité FIA 2/2`
          : `Test Jeune Pilote EL1 FIA (${rookie.lastName})`,
      amount: totalGrant,
      category: 'PRIZE',
    },
    ...state.transactions,
  ];

  return {
    ...state,
    teams,
    drivers,
    rookieFp1DoneThisSeason: nextDone,
    lastRookieFp1Round: state.currentRound,
    relations: {
      ...state.relations,
      teamTrust: Math.min(100, state.relations.teamTrust + 3),
      fanHype: Math.min(100, state.relations.fanHype + 3),
    },
    transactions: txs.slice(0, 80),
    pressArticles: [
      {
        id: `art-fp1rookie-${Date.now()}`,
        round: state.currentRound,
        season: state.season,
        outlet: 'F1 Feeder Watch',
        tag: 'TECHNIQUE' as const,
        headline: `EL1 ROOKIE FIA (${nextDone}/2) : ${rookie.firstName} ${rookie.lastName} IMPRESSIONNE DANS LA ${team.shortName.toUpperCase()} !`,
        lead: `Séance réglementaire jeunes pilotes validée : +1 ${growStat}, +2 Expérience pour ${rookie.lastName} et +$${totalGrant}M encaissés par l'écurie.`,
      },
      ...state.pressArticles,
    ].slice(0, 45),
  };
}

export function simulateQuickWeekend(state: CareerState): CareerState {
  if (state.seasonFinished) return state;
  const cal = getCalendarCircuits(state);
  const circuit = cal[Math.min(cal.length - 1, Math.max(0, state.currentRound - 1))] ?? CIRCUITS[0];
  const weatherForecast = generateWeatherForecast(circuit);
  const tireMap = buildWeekendTireMap(state.drivers, Boolean(circuit.hasSprint));

  let working: CareerState = {
    ...state,
    weekendTireAllocation: tireMap,
    parcFermeLocked: true,
    brokeParcFerme: false,
  };

  const setupConf = Math.min(
    98,
    Math.round(78 + (state.relations.engineerRelation - 50) * 0.25 + (state.weekendFormBuff?.setupBonusPct ?? 0))
  );

  // Run Sprint automatically if Sprint weekend
  let sprintResults = undefined;
  if (circuit.hasSprint) {
    const isWetSprint = Math.random() < circuit.rainChance * 0.55;
    sprintResults = simulateSprintSession(
      circuit,
      working.teams,
      working.drivers,
      working.playerTeamId,
      setupConf,
      isWetSprint
    );
    working = applySprintResultsToCareer(working, sprintResults, circuit);
  }

  // Run Qualifying
  const isWetQuali = Math.random() < circuit.rainChance * 0.65;
  const fatigueSec = working.energy < 45 ? ((45 - working.energy) / 45) * 0.35 : 0;
  const formPaceSec = working.weekendFormBuff?.paceBonusSec ?? 0;
  const mrSatBonus = working.unlockedTraits.includes('MR_SATURDAY') ? -0.14 : 0;
  const streakSec = working.formStreak === 'ON_FIRE' ? -0.12 : working.formStreak === 'COLD' ? 0.14 : 0;
  const quali = simulateQualifyingSession(
    circuit,
    working.teams,
    working.drivers,
    working.playerTeamId,
    setupConf,
    isWetQuali,
    false,
    working.playerDriverId,
    fatigueSec + formPaceSec + mrSatBonus + streakSec,
    working.aiDifficulty
  );

  // Initialize & run full authentic live race physics engine cleanly
  const initialLive = initLiveRaceState({
    circuit,
    season: working.season,
    category: working.category,
    teams: working.teams,
    drivers: working.drivers,
    qualifying: quali,
    sprintResults,
    weatherForecast,
    playerTeamId: working.playerTeamId,
    playerDriverId: working.playerDriverId,
    playerSetupConfidence: setupConf,
    playerStartCompounds: {},
    weekendTireAllocation: working.weekendTireAllocation,
    playerEnergy: working.energy,
    playerFormPaceDeltaSec:
      formPaceSec +
      streakSec +
      (getMythicCircuitBonus(
        circuit.id,
        working.playerTeamId,
        working.personalFinances.ownedLifestyleIds
      )?.paceBonusSec ?? 0),
    playerTraits: working.unlockedTraits,
    aiDifficulty: working.aiDifficulty,
    chaosMode: working.chaosMode,
  });

  const teamsMap = new Map(working.teams.map((t) => [t.id, t]));
  const driversMap = new Map(working.drivers.map((d) => [d.id, d]));
  let current = initialLive;
  let guard = 0;
  while (!current.finished && guard < 9000) {
    if (current.flag === 'RED') {
      current = resumeFromRedFlag(current, {});
    }
    current = stepLiveRace(current, 2.2, teamsMap, driversMap, true);
    guard++;
  }

  const summary = buildRaceSummary(current, working.circuitRecords[circuit.id]);
  return applyCompletedRaceToCareer(working, summary);
}

export type CareerModeHelper = CareerMode;
