import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { CareerHub } from './components/CareerHub';
import { CareerSetupModal } from './components/CareerSetupModal';

const LiveRacePitWall = lazy(() =>
  import('./components/LiveRacePitWall').then((m) => ({ default: m.LiveRacePitWall }))
);
const PostRaceDebrief = lazy(() =>
  import('./components/PostRaceDebrief').then((m) => ({ default: m.PostRaceDebrief }))
);
const PracticeView = lazy(() =>
  import('./components/PracticeView').then((m) => ({ default: m.PracticeView }))
);
const QualifyingAndStrategyView = lazy(() =>
  import('./components/QualifyingAndStrategyView').then((m) => ({
    default: m.QualifyingAndStrategyView,
  }))
);
const SprintView = lazy(() =>
  import('./components/SprintView').then((m) => ({ default: m.SprintView }))
);

const PageSuspenseFallback = () => (
  <div className="min-h-screen bg-[#090B10] flex flex-col items-center justify-center gap-3 text-slate-300">
    <div className="w-10 h-10 rounded-full border-2 border-slate-700 border-t-[#E10600] animate-spin" />
    <div className="text-xs font-mono-num uppercase tracking-widest text-slate-400">
      APEX F1 // Synchronisation Pit Wall...
    </div>
  </div>
);
import {
  AchievementDef,
  evaluateCareerAchievements,
  getMythicCircuitBonus,
  loadUnlockedAchievements,
} from './data/achievementsCatalog';
import { CIRCUITS } from './data/circuits';
import {
  acceptDriverContractOffer,
  activateSpecialEditionLivery,
  adjustEngineerRelation,
  applyCompletedRaceToCareer,
  applyQualiTowImpact,
  applySprintResultsToCareer,
  applyTrainingMiniGameReward,
  assignPrototypeToDriver,
  autoPrepareWeeklyAgenda,
  breakColdStreakCoaching,
  buildWeekendTireMap,
  buyLifestyleItem,
  convertDriverToTeamPrincipal,
  createNewDriverCareer,
  createNewManagerCareer,
  deleteSaveSlot,
  fileFiaProtest,
  foundJuniorTeam,
  getCalendarCircuits,
  grantFactoryMoraleBonus,
  hirePersonalAgent,
  hireStaffCandidate,
  hydrateCareer,
  investDriverSkillPoint,
  investInAsset,
  investNextSeasonRegulation,
  launchUpgradeProject,
  loadAllSaveSlots,
  manufactureSparePart,
  MyTeamConfig,
  performWeeklyAgendaAction,
  promoteAcademyDriver,
  recruitAcademyDriver,
  renewTeamDriverContract,
  replacePowerUnitComponent,
  runPreSeasonTestDay,
  runRookieFp1Session,
  rushUpgradeProject,
  saveCareer,
  scoutProspectDriver,
  sellInvestmentAsset,
  setDriverHobby,
  setDriverPet,
  setDriverRdPreference,
  setDriverRelationship,
  setDriverResidence,
  setDriverStyle,
  setDriverTrainingFocus,
  setRaceTacticalPlan,
  setTeamPriorityPolicy,
  signDriverForManager,
  signPersonalSponsor,
  signScoutedProspect,
  signTeamSponsorOffer,
  simulateQuickWeekend,
  startNextSeason,
  switchEngineSupplier,
  takeEmergencyInvestorInjection,
  triggerAgentPressLeak,
  triggerAgentSecretProbe,
  triggerPersonalPerkAction,
  updateCarLivery,
  updateDifficultySettings,
  updateHelmetConfig,
  upgradeFacilityOrPitCrew,
  upgradeJuniorTeam,
  voteFiaCommission,
} from './engine/careerEngine';
import { applyPaddockEventChoice } from './engine/eventsEngine';
import {
  applyInterviewChoice,
  publishPlayerSocialPost,
  resolveRivalPressConference,
  respondToPaddockRumor,
} from './engine/mediaEngine';
import { simulateQualifyingSession, simulateSprintSession } from './engine/practiceQualiEngine';
import { generateWeatherForecast, initLiveRaceState, LiveRaceState } from './engine/raceEngine';
import {
  AiDifficulty,
  CarDepartment,
  CareerState,
  CompletedRaceSummary,
  DriverArchetype,
  DriverStats,
  RaceChaosMode,
  SaveSlotId,
  SeriesCategory,
  TireCompound,
  WeatherForecastPoint,
} from './types/f1';

export function App() {
  const [saveSlots, setSaveSlots] = useState<Record<SaveSlotId, CareerState | null>>(() =>
    loadAllSaveSlots()
  );
  const [career, setCareer] = useState<CareerState | null>(null);
  const [weekendWeather, setWeekendWeather] = useState<WeatherForecastPoint[] | null>(null);
  const [liveRace, setLiveRace] = useState<LiveRaceState | null>(null);
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>(() =>
    loadUnlockedAchievements()
  );
  const [achievementToast, setAchievementToast] = useState<AchievementDef | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);

  const notifyAction = (msg: string) => {
    setActionToast(msg);
  };

  useEffect(() => {
    if (!actionToast) return;
    const t = window.setTimeout(() => setActionToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [actionToast]);

  useEffect(() => {
    if (career) {
      saveCareer(career);
      setSaveSlots(loadAllSaveSlots());
      const res = evaluateCareerAchievements(career);
      setUnlockedAchievements(res.all);
      if (res.newlyUnlocked.length > 0) {
        setAchievementToast(res.newlyUnlocked[0]);
      }
    }
  }, [career]);

  useEffect(() => {
    if (!achievementToast) return;
    const t = window.setTimeout(() => setAchievementToast(null), 4800);
    return () => window.clearTimeout(t);
  }, [achievementToast]);

  const currentCircuit = useMemo(() => {
    if (!career) return CIRCUITS[0];
    const cal = getCalendarCircuits(career);
    return cal[Math.min(cal.length - 1, Math.max(0, career.currentRound - 1))] ?? CIRCUITS[0];
  }, [career]);

  // === CAREER CREATION ===
  const handleStartDriverCareer = (params: {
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
    seasonLength: 10 | 16 | 24;
    saveSlotId: SaveSlotId;
    aiDifficulty: AiDifficulty;
    chaosMode: RaceChaosMode;
  }) => {
    const fresh = createNewDriverCareer(params);
    setCareer(fresh);
    setLiveRace(null);
    setWeekendWeather(null);
  };

  const handleStartManagerCareer = (params: {
    managerName: string;
    teamId: string;
    seasonLength: 10 | 16 | 24;
    myTeam?: MyTeamConfig;
    saveSlotId: SaveSlotId;
    aiDifficulty: AiDifficulty;
    chaosMode: RaceChaosMode;
  }) => {
    const fresh = createNewManagerCareer(params);
    setCareer(fresh);
    setLiveRace(null);
    setWeekendWeather(null);
  };

  const handleContinueSlot = (slotId: SaveSlotId) => {
    const chosen = saveSlots[slotId];
    if (!chosen) return;
    setCareer({ ...chosen, weekendPhase: 'HUB' });
    setLiveRace(null);
    setWeekendWeather(null);
  };

  const handleDeleteSlot = (slotId: SaveSlotId) => {
    deleteSaveSlot(slotId);
    setSaveSlots(loadAllSaveSlots());
  };

  // === WEEKEND FLOW ===
  const handleStartWeekend = () => {
    if (!career) return;
    const cal = getCalendarCircuits(career);
    const circuit = cal[Math.min(cal.length - 1, Math.max(0, career.currentRound - 1))] ?? CIRCUITS[0];
    setWeekendWeather(generateWeatherForecast(circuit));
    const tireMap = buildWeekendTireMap(career.drivers, Boolean(circuit.hasSprint));

    setCareer((prev) =>
      prev
        ? {
            ...prev,
            weekendPhase: 'PRACTICE',
            parcFermeLocked: false,
            brokeParcFerme: false,
            weekendTireAllocation: tireMap,
            currentPractice: null,
            currentSprintResults: null,
            currentQualifying: null,
          }
        : null
    );
  };

  const handleRunPracticeSession = (fb: NonNullable<CareerState['currentPractice']>) => {
    setCareer((prev) => {
      if (!prev) return null;
      // Consume 1 Soft set on each FP run for player cars
      const nextAlloc = { ...prev.weekendTireAllocation };
      const playerIds = prev.playerDriverId
        ? [prev.playerDriverId]
        : prev.drivers.filter((d) => d.teamId === prev.playerTeamId).map((d) => d.id);
      playerIds.forEach((id) => {
        if (nextAlloc[id]) {
          nextAlloc[id] = {
            ...nextAlloc[id],
            SOFT: Math.max(0, nextAlloc[id].SOFT - 1),
          };
        }
      });
      return {
        ...prev,
        currentPractice: fb,
        weekendTireAllocation: nextAlloc,
      };
    });
  };

  const handleProceedFromPractice = () => {
    setCareer((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        parcFermeLocked: true,
        weekendPhase: currentCircuit.hasSprint ? 'SPRINT' : 'QUALIFYING',
      };
    });
  };

  const handleRunSprint = () => {
    if (!career) return;
    const isWet = Math.random() < currentCircuit.rainChance * 0.55;
    const setupConf = career.currentPractice?.setupConfidence ?? 80;
    const results = simulateSprintSession(
      currentCircuit,
      career.teams,
      career.drivers,
      career.playerTeamId,
      setupConf,
      isWet
    );
    setCareer((prev) => {
      if (!prev) return null;
      const updated = applySprintResultsToCareer(prev, results, currentCircuit);
      // Deduct 1 Medium set used in Sprint
      const nextAlloc = { ...updated.weekendTireAllocation };
      const playerIds = updated.playerDriverId
        ? [updated.playerDriverId]
        : updated.drivers.filter((d) => d.teamId === updated.playerTeamId).map((d) => d.id);
      playerIds.forEach((id) => {
        if (nextAlloc[id]) {
          nextAlloc[id] = {
            ...nextAlloc[id],
            MEDIUM: Math.max(0, nextAlloc[id].MEDIUM - 1),
          };
        }
      });
      return { ...updated, weekendTireAllocation: nextAlloc };
    });
  };

  const handleBreakParcFerme = () => {
    setCareer((prev) =>
      prev
        ? {
            ...prev,
            brokeParcFerme: true,
            currentPractice: prev.currentPractice
              ? { ...prev.currentPractice, setupConfidence: 100 }
              : null,
          }
        : null
    );
  };

  const handleRunQualifying = (timingBonusSec = 0, _timingNote = '', usedTow = false) => {
    if (!career) return;
    const circuit = currentCircuit;
    const weather = weekendWeather ?? generateWeatherForecast(circuit);
    if (!weekendWeather) setWeekendWeather(weather);

    const isWetQuali = Math.random() < circuit.rainChance * 0.7;
    const buffSetup = career.weekendFormBuff?.setupBonusPct ?? 0;
    const setupConf = career.brokeParcFerme
      ? 100
      : Math.min(100, (career.currentPractice?.setupConfidence ?? 78) + buffSetup);
    const fatigueSec = career.energy < 45 ? ((45 - career.energy) / 45) * 0.35 : 0;
    const formPaceSec = career.weekendFormBuff?.paceBonusSec ?? 0;
    const mrSatBonus = career.unlockedTraits.includes('MR_SATURDAY') ? -0.14 : 0;
    const streakSec = career.formStreak === 'ON_FIRE' ? -0.12 : career.formStreak === 'COLD' ? 0.14 : 0;
    const qualiResults = simulateQualifyingSession(
      circuit,
      career.teams,
      career.drivers,
      career.playerTeamId,
      setupConf,
      isWetQuali,
      career.brokeParcFerme,
      career.playerDriverId,
      timingBonusSec + fatigueSec + formPaceSec + mrSatBonus + streakSec,
      career.aiDifficulty
    );

    // Deduct Soft sets used across Q1/Q2/Q3 (+ teammate tow relation impact if used)
    setCareer((prev) => {
      if (!prev) return null;
      const base = usedTow && prev.mode === 'driver' ? applyQualiTowImpact(prev) : prev;
      const nextAlloc = { ...base.weekendTireAllocation };
      for (const q of qualiResults) {
        if (nextAlloc[q.driverId]) {
          const usedSets = q.q3Time ? 3 : q.q2Time ? 2 : 1;
          nextAlloc[q.driverId] = {
            ...nextAlloc[q.driverId],
            SOFT: Math.max(0, nextAlloc[q.driverId].SOFT - usedSets),
          };
        }
      }
      return {
        ...base,
        currentQualifying: qualiResults,
        weekendTireAllocation: nextAlloc,
      };
    });
  };

  const handleStartRace = (startCompounds: Record<string, TireCompound>) => {
    if (!career || !career.currentQualifying) return;
    const forecast = weekendWeather ?? generateWeatherForecast(currentCircuit);
    const buffSetup = career.weekendFormBuff?.setupBonusPct ?? 0;
    const setupConf = career.brokeParcFerme
      ? 100
      : Math.min(100, (career.currentPractice?.setupConfidence ?? 80) + buffSetup);
    const initialLive = initLiveRaceState({
      circuit: currentCircuit,
      season: career.season,
      category: career.category,
      teams: career.teams,
      drivers: career.drivers,
      qualifying: career.currentQualifying,
      sprintResults: career.currentSprintResults ?? undefined,
      weatherForecast: forecast,
      playerTeamId: career.playerTeamId,
      playerDriverId: career.playerDriverId,
      playerSetupConfidence: setupConf,
      playerStartCompounds: startCompounds,
      weekendTireAllocation: career.weekendTireAllocation,
      playerEnergy: career.energy,
      playerFormPaceDeltaSec:
        (career.weekendFormBuff?.paceBonusSec ?? 0) +
        (career.formStreak === 'ON_FIRE' ? -0.12 : career.formStreak === 'COLD' ? 0.14 : 0) +
        (getMythicCircuitBonus(
          currentCircuit.id,
          career.playerTeamId,
          career.personalFinances.ownedLifestyleIds
        )?.paceBonusSec ?? 0),
      playerTraits: career.unlockedTraits,
      aiDifficulty: career.aiDifficulty,
      chaosMode: career.chaosMode,
    });
    setLiveRace(initialLive);
    setCareer((prev) => (prev ? { ...prev, weekendPhase: 'RACE' } : null));
  };

  const handleRaceFinished = (summary: CompletedRaceSummary) => {
    setCareer((prev) => {
      if (!prev) return null;
      const next = applyCompletedRaceToCareer(prev, summary);
      saveCareer(next);
      return next;
    });
    setLiveRace(null);
    const slotNum = (career?.saveSlotId ?? 'slot-1').slice(-1);
    notifyAction(`💾 Sauvegarde automatique effectuée après le GP (Slot #${slotNum}) !`);
  };

  const handleContinueFromDebrief = () => {
    setCareer((prev) => (prev ? { ...prev, weekendPhase: 'HUB' } : null));
    setWeekendWeather(null);
  };

  // === RENDER ROUTER ===
  if (!career) {
    return (
      <CareerSetupModal
        saveSlots={saveSlots}
        onContinueSlot={handleContinueSlot}
        onDeleteSlot={handleDeleteSlot}
        onStartDriverCareer={handleStartDriverCareer}
        onStartManagerCareer={handleStartManagerCareer}
      />
    );
  }

  const playerTeam = career.teams.find((t) => t.id === career.playerTeamId)!;
  const referenceDriver =
    (career.playerDriverId
      ? career.drivers.find((d) => d.id === career.playerDriverId)
      : career.drivers.find((d) => d.teamId === career.playerTeamId)) ?? career.drivers[0];

  if (career.weekendPhase === 'PRACTICE') {
    return (
      <Suspense fallback={<PageSuspenseFallback />}>
        <PracticeView
        mode={career.mode}
        teamDrivers={career.drivers.filter((d) => d.teamId === career.playerTeamId)}
        circuit={currentCircuit}
        team={playerTeam}
        driver={referenceDriver}
        setup={career.currentSetup}
        feedback={career.currentPractice}
        engineerRelation={career.relations.engineerRelation}
        tireAllocation={career.weekendTireAllocation[referenceDriver.id]}
        onChangeSetup={(nextSetup) =>
          setCareer((prev) => (prev ? { ...prev, currentSetup: nextSetup } : null))
        }
        onAdjustEngineerRelation={(delta) =>
          setCareer((prev) => (prev ? adjustEngineerRelation(prev, delta) : null))
        }
        onRunPracticeSession={handleRunPracticeSession}
        onProceedNext={handleProceedFromPractice}
        onBackToHub={() =>
          setCareer((prev) => (prev ? { ...prev, weekendPhase: 'HUB' } : null))
        }
      />
      </Suspense>
    );
  }

  if (career.weekendPhase === 'SPRINT') {
    return (
      <Suspense fallback={<PageSuspenseFallback />}>
        <SprintView
        mode={career.mode}
        circuit={currentCircuit}
        teams={career.teams}
        drivers={career.drivers}
        playerTeamId={career.playerTeamId}
        playerDriverId={career.playerDriverId}
        sprintResults={career.currentSprintResults}
        onRunSprint={handleRunSprint}
        onProceedToQualifying={() =>
          setCareer((prev) => (prev ? { ...prev, weekendPhase: 'QUALIFYING' } : null))
        }
      />
      </Suspense>
    );
  }

  if (career.weekendPhase === 'QUALIFYING') {
    const forecast = weekendWeather ?? generateWeatherForecast(currentCircuit);
    return (
      <Suspense fallback={<PageSuspenseFallback />}>
        <QualifyingAndStrategyView
        mode={career.mode}
        circuit={currentCircuit}
        teams={career.teams}
        drivers={career.drivers}
        playerTeamId={career.playerTeamId}
        playerDriverId={career.playerDriverId}
        qualifying={career.currentQualifying}
        weatherForecast={forecast}
        brokeParcFerme={career.brokeParcFerme}
        weekendTireAllocation={career.weekendTireAllocation}
        selectedTacticalPlan={career.selectedTacticalPlan}
        onSelectTacticalPlan={(plan) =>
          setCareer((prev) => (prev ? setRaceTacticalPlan(prev, plan) : null))
        }
        onBreakParcFerme={handleBreakParcFerme}
        onRunQualifying={handleRunQualifying}
        onStartRace={handleStartRace}
      />
      </Suspense>
    );
  }

  if (career.weekendPhase === 'RACE' && liveRace) {
    return (
      <Suspense fallback={<PageSuspenseFallback />}>
        <LiveRacePitWall
        initialRaceState={liveRace}
        mode={career.mode}
        teams={career.teams}
        drivers={career.drivers}
        existingRecord={career.circuitRecords[currentCircuit.id]}
        onRaceFinished={handleRaceFinished}
      />
      </Suspense>
    );
  }

  if (career.weekendPhase === 'POST_RACE' && career.lastCompletedRace) {
    return (
      <Suspense fallback={<PageSuspenseFallback />}>
        <PostRaceDebrief
        state={career}
        summary={career.lastCompletedRace}
        onAnswerInterview={(optionId) =>
          setCareer((prev) => (prev ? applyInterviewChoice(prev, optionId) : null))
        }
        onContinueToHub={handleContinueFromDebrief}
      />
      </Suspense>
    );
  }

  return (
    <>
      {actionToast && (
        <div className="fixed bottom-20 md:bottom-5 right-4 z-[65] bg-[#11151E]/95 border border-emerald-400/60 text-emerald-200 rounded-xl px-4 py-2.5 shadow-2xl text-xs font-mono-num font-bold flex items-center gap-2 animate-modal-pop backdrop-blur-md">
          <span>✓</span>
          <span>{actionToast}</span>
        </div>
      )}
      {achievementToast && (
        <div className="fixed top-4 right-4 z-[60] bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 rounded-2xl px-4 py-3 shadow-2xl shadow-amber-500/30 border-2 border-white flex items-center gap-3 max-w-sm animate-bounce">
          <span className="text-2xl">{achievementToast.icon}</span>
          <div>
            <div className="text-[10px] font-mono-num font-black uppercase tracking-wider">
              🏆 SUCCÈS DÉBLOQUÉ !
            </div>
            <div className="font-display font-black text-sm leading-tight">{achievementToast.title}</div>
            <div className="text-[11px] font-semibold opacity-90">{achievementToast.description}</div>
          </div>
        </div>
      )}
      <CareerHub
        state={career}
        unlockedAchievements={unlockedAchievements}
        onStartWeekend={handleStartWeekend}
      onStartNextSeason={() => setCareer((prev) => (prev ? startNextSeason(prev) : null))}
      onInvestSkill={(stat: keyof DriverStats) =>
        setCareer((prev) => (prev ? investDriverSkillPoint(prev, stat) : null))
      }
      onAcceptOffer={(offerId: string, customTerms) =>
        setCareer((prev) => (prev ? acceptDriverContractOffer(prev, offerId, customTerms) : null))
      }
      onLaunchUpgrade={(dept: CarDepartment, risk) => {
        setCareer((prev) => (prev ? launchUpgradeProject(prev, dept, risk) : null));
        notifyAction(`Projet R&D lancé (${dept}) !`);
      }}
      onUpgradeFacility={(target) => {
        setCareer((prev) => (prev ? upgradeFacilityOrPitCrew(prev, target) : null));
        notifyAction('Infrastructure / Stands améliorée !');
      }}
      onSignDriver={(driverId, seat, customTerms) =>
        setCareer((prev) => (prev ? signDriverForManager(prev, driverId, seat, customTerms) : null))
      }
      onReplacePuPart={(driverId, part) =>
        setCareer((prev) => (prev ? replacePowerUnitComponent(prev, driverId, part) : null))
      }
      onAnswerInterview={(optionId) =>
        setCareer((prev) => (prev ? applyInterviewChoice(prev, optionId) : null))
      }
      onResolveEvent={(optionId) =>
        setCareer((prev) => (prev ? applyPaddockEventChoice(prev, optionId) : null))
      }
      onResolveRivalConf={(optionId) =>
        setCareer((prev) => (prev ? resolveRivalPressConference(prev, optionId) : null))
      }
      onRecruitAcademy={(driverId) =>
        setCareer((prev) => (prev ? recruitAcademyDriver(prev, driverId) : null))
      }
      onPromoteAcademy={(driverId, seat) =>
        setCareer((prev) => (prev ? promoteAcademyDriver(prev, driverId, seat) : null))
      }
      onInvestNextReg={() =>
        setCareer((prev) => (prev ? investNextSeasonRegulation(prev) : null))
      }
      onClaimTrainingReward={(reward) =>
        setCareer((prev) => (prev ? applyTrainingMiniGameReward(prev, reward) : null))
      }
      onRespondRumor={(rumorId, optionId) =>
        setCareer((prev) => (prev ? respondToPaddockRumor(prev, rumorId, optionId) : null))
      }
      onSignTeamSponsor={(offerId, slotIdx) =>
        setCareer((prev) => (prev ? signTeamSponsorOffer(prev, offerId, slotIdx) : null))
      }
      onSignPersonalSponsor={(sponsorId) =>
        setCareer((prev) => (prev ? signPersonalSponsor(prev, sponsorId) : null))
      }
      onPublishSocialPost={(postType) =>
        setCareer((prev) => (prev ? publishPlayerSocialPost(prev, postType) : null))
      }
      onBuyLifestyle={(itemId) =>
        setCareer((prev) => (prev ? buyLifestyleItem(prev, itemId) : null))
      }
      onInvestAsset={(assetId) =>
        setCareer((prev) => (prev ? investInAsset(prev, assetId) : null))
      }
      onSellAsset={(assetId) =>
        setCareer((prev) => (prev ? sellInvestmentAsset(prev, assetId) : null))
      }
      onTriggerPerk={(perkId) =>
        setCareer((prev) => (prev ? triggerPersonalPerkAction(prev, perkId) : null))
      }
      onFoundJuniorTeam={(name, color) =>
        setCareer((prev) => (prev ? foundJuniorTeam(prev, name, color) : null))
      }
      onUpgradeJuniorTeam={() =>
        setCareer((prev) => (prev ? upgradeJuniorTeam(prev) : null))
      }
      onPerformAgendaAction={(actionId) =>
        setCareer((prev) => (prev ? performWeeklyAgendaAction(prev, actionId) : null))
      }
      onAutoPrepareWeek={() => {
        if (!career) return;
        const { state: prepared, actions } = autoPrepareWeeklyAgenda(career);
        if (actions.length === 0) return;
        setCareer(prepared);
        const labels: Record<string, string> = {
          SIMULATOR: 'Simulateur',
          FITNESS: 'Physique',
          SPONSOR_DAY: 'Sponsors',
          REST_LUXURY: 'Repos',
          JUNIOR_COACH: 'Junior Team',
        };
        notifyAction(
          `⚡ Semaine optimisée : ${actions.map((a) => labels[a] ?? a).join(' + ')} (Énergie ${prepared.energy}%)`
        );
      }}
      onUpdateHelmet={(config) =>
        setCareer((prev) => (prev ? updateHelmetConfig(prev, config) : null))
      }
      onSetDriverRdPref={(dept) =>
        setCareer((prev) => (prev ? setDriverRdPreference(prev, dept) : null))
      }
      onHireAgent={(agentId) =>
        setCareer((prev) => (prev ? hirePersonalAgent(prev, agentId) : null))
      }
      onAgentProbe={(targetTeamId) =>
        setCareer((prev) => (prev ? triggerAgentSecretProbe(prev, targetTeamId) : null))
      }
      onAgentLeak={() =>
        setCareer((prev) => (prev ? triggerAgentPressLeak(prev) : null))
      }
      onManufactureSpare={(part, urgent) =>
        setCareer((prev) => (prev ? manufactureSparePart(prev, part, urgent) : null))
      }
      onAssignPrototype={(driverId) =>
        setCareer((prev) => (prev ? assignPrototypeToDriver(prev, driverId) : null))
      }
      onVoteFia={(optionId) =>
        setCareer((prev) => (prev ? voteFiaCommission(prev, optionId) : null))
      }
      onFileFiaProtest={(targetTeamId) =>
        setCareer((prev) => (prev ? fileFiaProtest(prev, targetTeamId) : null))
      }
      onHireStaff={(candidateId) =>
        setCareer((prev) => (prev ? hireStaffCandidate(prev, candidateId) : null))
      }
      onScoutProspect={(prospectId) =>
        setCareer((prev) => (prev ? scoutProspectDriver(prev, prospectId) : null))
      }
      onSignProspect={(prospectId) =>
        setCareer((prev) => (prev ? signScoutedProspect(prev, prospectId) : null))
      }
      onSwitchEngine={(supplierId) =>
        setCareer((prev) => (prev ? switchEngineSupplier(prev, supplierId) : null))
      }
      onRunPreSeasonDay={(program) =>
        setCareer((prev) => (prev ? runPreSeasonTestDay(prev, program) : null))
      }
      onBreakColdStreak={() =>
        setCareer((prev) => (prev ? breakColdStreakCoaching(prev) : null))
      }
      onConvertToManager={(targetTeamId) =>
        setCareer((prev) => (prev ? convertDriverToTeamPrincipal(prev, targetTeamId) : null))
      }
      onUpdateLivery={(config) =>
        setCareer((prev) => (prev ? updateCarLivery(prev, config) : null))
      }
      onActivateSpecialLivery={(preset) =>
        setCareer((prev) => (prev ? activateSpecialEditionLivery(prev, preset) : null))
      }
      onUpdateDifficulty={(aiDiff, cm) =>
        setCareer((prev) => (prev ? updateDifficultySettings(prev, aiDiff, cm) : null))
      }
      onRushUpgrade={(upgradeId) => {
        setCareer((prev) => (prev ? rushUpgradeProject(prev, upgradeId) : null));
        notifyAction('⚡ Heures sup. usine : livraison accélérée (-1 GP) !');
      }}
      onRenewDriver={(driverId) => {
        setCareer((prev) => (prev ? renewTeamDriverContract(prev, driverId, 2) : null));
        notifyAction('✍️ Contrat pilote prolongé (+2 ans, +10 Moral) !');
      }}
      onSetTeamPriority={(policy) => {
        setCareer((prev) => (prev ? setTeamPriorityPolicy(prev, policy) : null));
        notifyAction(`Politique d’équipe mise à jour (${policy}).`);
      }}
      onSetDriverFocus={(driverId, focus) => {
        setCareer((prev) => (prev ? setDriverTrainingFocus(prev, driverId, focus) : null));
        notifyAction('🎯 Programme d’entraînement pilote mis à jour.');
      }}
      onGrantMoraleBonus={() => {
        setCareer((prev) => (prev ? grantFactoryMoraleBonus(prev) : null));
        notifyAction('🔥 Prime usine versée : Moral & Stands boostés !');
      }}
      onEmergencyInjection={() => {
        setCareer((prev) => (prev ? takeEmergencyInvestorInjection(prev) : null));
        notifyAction('💼 +$10.0M injectés dans la trésorerie écurie !');
      }}
      onRunRookieFp1={(driverId) => {
        setCareer((prev) => (prev ? runRookieFp1Session(prev, driverId) : null));
        notifyAction('🧪 Test Jeune Pilote EL1 FIA validé !');
      }}
      onQuickSimWeekend={() => {
        setCareer((prev) => {
          if (!prev) return null;
          const next = simulateQuickWeekend(prev);
          saveCareer(next);
          return next;
        });
        const slotNum = (career?.saveSlotId ?? 'slot-1').slice(-1);
        notifyAction(`💾 GP simulé & sauvegarde automatique (Slot #${slotNum}) !`);
      }}
      onSetRelationship={(rel, partner) => {
        setCareer((prev) => (prev ? setDriverRelationship(prev, rel, partner) : null));
        notifyAction('❤️ Statut & vie sentimentale mis à jour !');
      }}
      onSetResidence={(city) => {
        setCareer((prev) => (prev ? setDriverResidence(prev, city) : null));
        notifyAction(`🏡 Nouvelle résidence : ${city} !`);
      }}
      onSetHobby={(hobby) => {
        setCareer((prev) => (prev ? setDriverHobby(prev, hobby) : null));
        notifyAction('✨ Passion hors-circuit mise à jour !');
      }}
      onSetPet={(pet, petName) => {
        setCareer((prev) => (prev ? setDriverPet(prev, pet, petName) : null));
        notifyAction(pet === 'NONE' ? '✈️ Compagnon mis à jour.' : '🐾 Nouveau compagnon adopté !');
      }}
      onSetStyle={(style) => {
        setCareer((prev) => (prev ? setDriverStyle(prev, style) : null));
        notifyAction('🕶️ Signature style paddock mise à jour !');
      }}
      onImportSave={(rawJson) => {
        try {
          const parsed = JSON.parse(rawJson);
          if (!parsed || !Array.isArray(parsed.teams) || !Array.isArray(parsed.drivers) || (parsed.mode !== 'driver' && parsed.mode !== 'manager')) {
            notifyAction('⚠️ Fichier de sauvegarde invalide.');
            return false;
          }
          const slot = career.saveSlotId ?? 'slot-1';
          const hydrated = hydrateCareer(parsed, slot);
          saveCareer(hydrated);
          setCareer(hydrated);
          notifyAction(`✓ Sauvegarde importée (${hydrated.managerName} — S${hydrated.season} R${hydrated.currentRound}) !`);
          return true;
        } catch {
          notifyAction('⚠️ Impossible de lire ce JSON de sauvegarde.');
          return false;
        }
      }}
      onExitToMenu={() => {
        setCareer(null);
        setLiveRace(null);
      }}
    />
    </>
  );
}

export default App;
