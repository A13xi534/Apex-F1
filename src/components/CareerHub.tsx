import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Briefcase,
  Calendar,
  ChevronRight,
  CloudRain,
  Crown,
  DollarSign,
  Download,
  FastForward,
  Flag,
  FlaskConical,
  Gamepad2,
  Gauge,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  Palette,
  Timer,
  Trophy,
  Upload,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { pitWallSound } from '../engine/soundEngine';
import { getMythicCircuitBonus } from '../data/achievementsCatalog';
import { CIRCUITS } from '../data/circuits';
import { formatLapTime, formatMoney, getCarOverall, getDriverOverall } from '../data/constants';
import { CATEGORY_META, HISTORICAL_F1_RECORDS } from '../data/feederSeries';
import {
  getCalendarCircuits,
  getSortedConstructorStandings,
  getSortedDriverStandings,
  WeeklyAgendaActionId,
} from '../engine/careerEngine';
import {
  AiDifficulty,
  CarDepartment,
  CarLiveryConfig,
  CareerState,
  DriverHobbyId,
  DriverPetId,
  DriverRelationshipStatus,
  DriverResidenceCity,
  DriverStats,
  DriverStyleId,
  DriverTrainingFocus,
  EngineSupplierOption,
  HelmetConfig,
  LiveryPattern,
  RaceChaosMode,
  SparePartType,
  TeamPriorityPolicy,
} from '../types/f1';
import { PlayerSocialPostType } from '../engine/mediaEngine';
import { CountryFlag } from './CountryFlag';
import { DriverPanels } from './DriverPanels';
import { ManagerPanels } from './ManagerPanels';
import {
  ChampionshipProgressionChart,
  CornerTelemetryTraceChart,
  GridPerformanceBarChart,
  RaceTelemetrySuite,
} from './TelemetryCharts';
import { CarLiveryTopDownSVG, HelmetPreviewSVG } from './F1Visuals';
import { TrackMap2D } from './TrackMap2D';
import type { TrainingReward } from './TrainingMiniGames';

const HelmetAndTrophiesPanel = lazy(() =>
  import('./HelmetAndTrophiesPanel').then((m) => ({ default: m.HelmetAndTrophiesPanel }))
);
const LifestyleAndWealthPanel = lazy(() =>
  import('./LifestyleAndWealthPanel').then((m) => ({ default: m.LifestyleAndWealthPanel }))
);
const MediaAndRelationsPanel = lazy(() =>
  import('./MediaAndRelationsPanel').then((m) => ({ default: m.MediaAndRelationsPanel }))
);
const PreSeasonTestingModal = lazy(() =>
  import('./PreSeasonTestingModal').then((m) => ({ default: m.PreSeasonTestingModal }))
);
const RaceReplay2D = lazy(() =>
  import('./RaceReplay2D').then((m) => ({ default: m.RaceReplay2D }))
);
const TrainingMiniGames = lazy(() =>
  import('./TrainingMiniGames').then((m) => ({ default: m.TrainingMiniGames }))
);

const LazyTabFallback = () => (
  <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-8 text-center text-xs font-mono-num text-slate-400 animate-pulse">
    ⚡ Chargement télémétrie Pit Wall...
  </div>
);

type HubTab =
  | 'dashboard'
  | 'driver_profile'
  | 'driver_contracts'
  | 'manager_rd'
  | 'manager_finances'
  | 'manager_team'
  | 'lifestyle'
  | 'helmet_trophies'
  | 'training'
  | 'media'
  | 'standings'
  | 'datalab';

interface CareerHubProps {
  state: CareerState;
  onStartWeekend: () => void;
  onStartNextSeason: () => void;
  onInvestSkill: (stat: keyof DriverStats) => void;
  onAcceptOffer: (
    offerId: string,
    customTerms?: { salary: number; years: number; seatOrRole: 1 | 2 }
  ) => void;
  onLaunchUpgrade: (dept: CarDepartment, risk: 'SAFE' | 'BALANCED' | 'AGGRESSIVE') => void;
  onUpgradeFacility: (target: 'factory' | 'windTunnel' | 'simulator' | 'pitCrew') => void;
  onSignDriver: (
    driverId: string,
    replaceSeat: 1 | 2,
    customTerms?: { salary: number; years: number; signingFee: number }
  ) => void;
  onReplacePuPart: (driverId: string, part: 'ice' | 'ers' | 'gearbox') => void;
  onAnswerInterview: (optionId: string) => void;
  onResolveEvent: (optionId: string) => void;
  onResolveRivalConf: (optionId: string) => void;
  onRecruitAcademy: (driverId: string) => void;
  onPromoteAcademy: (driverId: string, replaceSeat: 1 | 2) => void;
  onInvestNextReg: () => void;
  onClaimTrainingReward: (reward: TrainingReward) => void;
  onRespondRumor: (rumorId: string, optionId: string) => void;
  onSignTeamSponsor: (offerId: string, slotIdx: 0 | 1) => void;
  onSignPersonalSponsor: (sponsorId: string) => void;
  onPublishSocialPost: (postType: PlayerSocialPostType) => void;
  onBuyLifestyle: (itemId: string) => void;
  onInvestAsset: (assetId: string) => void;
  onSellAsset: (assetId: string) => void;
  onTriggerPerk: (perkId: string) => void;
  onFoundJuniorTeam: (name: string, color: string) => void;
  onUpgradeJuniorTeam: () => void;
  onPerformAgendaAction: (actionId: WeeklyAgendaActionId) => void;
  onAutoPrepareWeek: () => void;
  onUpdateHelmet: (config: HelmetConfig) => void;
  onSetDriverRdPref: (dept: CarDepartment) => void;
  onHireAgent: (agentId: string) => void;
  onAgentProbe: (targetTeamId: string) => void;
  onAgentLeak: () => void;
  onManufactureSpare: (part: SparePartType, urgent: boolean) => void;
  onAssignPrototype: (driverId: string) => void;
  onVoteFia: (optionId: string) => void;
  onFileFiaProtest: (targetTeamId: string) => void;
  onHireStaff: (candidateId: string) => void;
  onScoutProspect: (prospectId: string) => void;
  onSignProspect: (prospectId: string) => void;
  onSwitchEngine: (supplierId: EngineSupplierOption['id']) => void;
  onRunPreSeasonDay: (program: 'AERO' | 'RELIABILITY' | 'PACE') => void;
  onBreakColdStreak: () => void;
  onConvertToManager: (targetTeamId: string) => void;
  unlockedAchievements: string[];
  onUpdateLivery: (config: CarLiveryConfig) => void;
  onActivateSpecialLivery: (preset: {
    name: string;
    primary: string;
    secondary: string;
    accent: string;
    pattern: LiveryPattern;
  }) => void;
  onUpdateDifficulty: (aiDifficulty: AiDifficulty, chaosMode: RaceChaosMode) => void;
  onRushUpgrade: (upgradeId: string) => void;
  onRenewDriver: (driverId: string) => void;
  onSetTeamPriority: (policy: TeamPriorityPolicy) => void;
  onSetDriverFocus: (driverId: string, focus: DriverTrainingFocus) => void;
  onGrantMoraleBonus: () => void;
  onEmergencyInjection: () => void;
  onRunRookieFp1: (driverId: string) => void;
  onQuickSimWeekend: () => void;
  onSetRelationship: (rel: DriverRelationshipStatus, partnerName?: string) => void;
  onSetResidence: (city: DriverResidenceCity) => void;
  onSetHobby: (hobby: DriverHobbyId) => void;
  onSetPet: (pet: DriverPetId, petName?: string) => void;
  onSetStyle: (style: DriverStyleId) => void;
  onImportSave: (rawJson: string) => boolean;
  onExitToMenu: () => void;
}

export const CareerHub: React.FC<CareerHubProps> = ({
  state,
  onStartWeekend,
  onStartNextSeason,
  onInvestSkill,
  onAcceptOffer,
  onLaunchUpgrade,
  onUpgradeFacility,
  onSignDriver,
  onReplacePuPart,
  onAnswerInterview,
  onResolveEvent,
  onResolveRivalConf,
  onRecruitAcademy,
  onPromoteAcademy,
  onInvestNextReg,
  onClaimTrainingReward,
  onRespondRumor,
  onSignTeamSponsor,
  onSignPersonalSponsor,
  onPublishSocialPost,
  onBuyLifestyle,
  onInvestAsset,
  onSellAsset,
  onTriggerPerk,
  onFoundJuniorTeam,
  onUpgradeJuniorTeam,
  onPerformAgendaAction,
  onAutoPrepareWeek,
  onUpdateHelmet,
  onSetDriverRdPref,
  onHireAgent,
  onAgentProbe,
  onAgentLeak,
  onManufactureSpare,
  onAssignPrototype,
  onVoteFia,
  onFileFiaProtest,
  onHireStaff,
  onScoutProspect,
  onSignProspect,
  onSwitchEngine,
  onRunPreSeasonDay,
  onBreakColdStreak,
  onConvertToManager,
  unlockedAchievements,
  onUpdateLivery,
  onActivateSpecialLivery,
  onUpdateDifficulty,
  onRushUpgrade,
  onRenewDriver,
  onSetTeamPriority,
  onSetDriverFocus,
  onGrantMoraleBonus,
  onEmergencyInjection,
  onRunRookieFp1,
  onQuickSimWeekend,
  onSetRelationship,
  onSetResidence,
  onSetHobby,
  onSetPet,
  onSetStyle,
  onImportSave,
  onExitToMenu,
}) => {
  const [activeTab, setActiveTab] = useState<HubTab>('dashboard');
  const [seasonSubTab, setSeasonSubTab] = useState<'STANDINGS' | 'TELEMETRY' | 'RECORDS'>('STANDINGS');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    if (activeTab === 'datalab') {
      setSeasonSubTab('TELEMETRY');
    }
  }, [activeTab]);
  const [mobDashSection, setMobDashSection] = useState<'AGENDA' | 'TOP5' | 'PRESS'>('AGENDA');
  const [showTestingModal, setShowTestingModal] = useState(false);
  const [globalSoundOn, setGlobalSoundOn] = useState(pitWallSound.enabled);
  const [progMode, setProgMode] = useState<'WDC' | 'WCC'>('WDC');
  const [selectedRaceRound, setSelectedRaceRound] = useState<number>(
    state.completedRaces[state.completedRaces.length - 1]?.round ?? 1
  );

  // PC & Android ergonomic keyboard navigation (Escape closes overlays, Alt+G launches GP)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileDrawerOpen(false);
        setShowTestingModal(false);
      } else if (e.altKey && e.key.toLowerCase() === 'g' && !state.seasonFinished) {
        e.preventDefault();
        onStartWeekend();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.seasonFinished, onStartWeekend]);

  const calendar = useMemo(() => getCalendarCircuits(state), [state]);
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const playerDriver = state.playerDriverId
    ? state.drivers.find((d) => d.id === state.playerDriverId) ?? null
    : null;
  const nextCircuit = calendar[Math.min(calendar.length - 1, Math.max(0, state.currentRound - 1))] ?? CIRCUITS[0];

  const driverStandings = useMemo(() => getSortedDriverStandings(state), [state]);
  const constructorStandings = useMemo(() => getSortedConstructorStandings(state), [state]);

  const myTeamRank = constructorStandings.findIndex((c) => c.team.id === team.id) + 1;
  const myDriverRank = playerDriver
    ? driverStandings.findIndex((d) => d.driver.id === playerDriver.id) + 1
    : null;

  const isNavActive = (itemId: HubTab) => {
    if (activeTab === itemId) return true;
    if (itemId === 'driver_profile' && activeTab === 'driver_contracts') return true;
    if (itemId === 'manager_rd' && (activeTab === 'manager_team' || activeTab === 'manager_finances')) return true;
    if (itemId === 'standings' && activeTab === 'datalab') return true;
    return false;
  };

  const navItems: { id: HubTab; label: string; icon: React.FC<{ className?: string }>; badge?: string }[] =
    state.mode === 'driver'
      ? [
          { id: 'dashboard', label: 'QG & Semaine', icon: LayoutDashboard },
          {
            id: 'driver_profile',
            label: 'Pilote & Contrats',
            icon: User,
            badge:
              (playerDriver?.skillPoints ?? 0) > 0
                ? `+${playerDriver?.skillPoints}`
                : state.contractOffers.length > 0
                ? `${state.contractOffers.length} offre`
                : undefined,
          },
          {
            id: 'lifestyle',
            label: 'Vie Perso & Business',
            icon: Heart,
            badge: `$${state.personalFinances.cash.toFixed(1)}M`,
          },
          {
            id: 'helmet_trophies',
            label: 'Casque & Trophées',
            icon: Palette,
            badge: `${unlockedAchievements.length}/20`,
          },
          {
            id: 'training',
            label: 'Entraîn. Pilotage',
            icon: Gamepad2,
            badge:
              2 - state.trainedDrillsThisRound.filter((d) => d === 'STEERING' || d === 'GEARSHIFT').length > 0
                ? `${2 - state.trainedDrillsThisRound.filter((d) => d === 'STEERING' || d === 'GEARSHIFT').length}/2`
                : undefined,
          },
          {
            id: 'media',
            label: 'Médias & Relations',
            icon: Newspaper,
            badge: state.rivalPressConference
              ? 'VS'
              : state.pendingInterview
              ? 'MIC'
              : state.pendingEvent
              ? '!'
              : undefined,
          },
          { id: 'standings', label: 'Saison & Data Lab', icon: Trophy },
        ]
      : [
          { id: 'dashboard', label: 'QG & Semaine', icon: LayoutDashboard },
          {
            id: 'manager_rd',
            label: 'Écurie, R&D & Finances',
            icon: FlaskConical,
            badge: team.activeUpgrades.length > 0 ? `${team.activeUpgrades.length}/3` : undefined,
          },
          {
            id: 'lifestyle',
            label: 'Vie Manager & VIP',
            icon: Heart,
            badge: `$${state.personalFinances.cash.toFixed(1)}M`,
          },
          {
            id: 'helmet_trophies',
            label: 'Livrée & Trophées',
            icon: Palette,
            badge: `${unlockedAchievements.length}/20`,
          },
          {
            id: 'training',
            label: 'Entraîn. Stands',
            icon: Gamepad2,
            badge: !state.trainedDrillsThisRound.includes('PITCOMBO') ? '1/1' : undefined,
          },
          {
            id: 'media',
            label: 'Médias & Sponsors',
            icon: Newspaper,
            badge: state.rivalPressConference
              ? 'VS'
              : state.pendingInterview
              ? 'MIC'
              : state.pendingEvent
              ? '!'
              : undefined,
          },
          { id: 'standings', label: 'Saison & Data Lab', icon: Trophy },
        ];

  const handleExportSave = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `apex-f1-${state.mode}-${state.category}-S${state.season}-R${state.currentRound}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportSave(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const inspectedRace =
    state.completedRaces.find((r) => r.round === selectedRaceRound && r.season === state.season) ??
    state.completedRaces[state.completedRaces.length - 1] ??
    null;

  const defaultTraceA =
    state.playerDriverId ??
    state.drivers.find((d) => d.teamId === state.playerTeamId)?.id ??
    state.drivers[0].id;
  const defaultTraceB =
    state.drivers.find((d) => d.teamId === state.playerTeamId && d.id !== defaultTraceA)?.id ??
    state.drivers.find((d) => d.teamId !== null && d.id !== defaultTraceA)?.id ??
    state.drivers[0].id;

  return (
    <div
      className="min-h-screen flex flex-col md:flex-row bg-[#090B10] text-slate-100"
      style={{
        backgroundImage: `radial-gradient(ellipse 75% 42% at 55% -12%, ${team.color}24, transparent 68%), radial-gradient(ellipse 50% 35% at 0% 100%, ${team.color}14, transparent 65%)`,
      }}
    >
      {showTestingModal && (
        <Suspense fallback={null}>
          <PreSeasonTestingModal
            state={state}
            onRunTestDay={onRunPreSeasonDay}
            onClose={() => setShowTestingModal(false)}
          />
        </Suspense>
      )}
      {/* Desktop Sidebar Navigation (hidden cleanly on mobile!) */}
      <aside className="hidden md:flex md:w-60 lg:w-64 f1-glass-bar border-r border-slate-800/80 flex-col justify-between shrink-0 relative">
        <div>
          <div className="p-4 border-b border-slate-800/70 relative overflow-hidden">
            <div className="h-0.5 w-full absolute top-0 left-0" style={{ backgroundColor: team.color }} />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-display italic font-black text-2xl tracking-tight text-white">
                <img
                  src="./icon-192.png"
                  alt="APEX F1"
                  className="w-7 h-7 rounded-lg border border-white/15 shrink-0"
                />
                <span>
                  APEX <span className="text-[#FF2A1F]">F1</span>
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`text-[10px] font-mono-num font-bold px-2 py-0.5 rounded uppercase border ${CATEGORY_META[state.category].badgeColor}`}
                >
                  {state.category}
                </span>
                <button
                  onClick={onExitToMenu}
                  className="md:hidden p-1.5 rounded bg-slate-800 text-slate-300 hover:text-rose-400 cursor-pointer"
                  title="Menu Principal"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('helmet_trophies')}
              title={state.mode === 'driver' ? 'Personnaliser mon casque' : 'Personnaliser la livrée'}
              className="mt-3 w-full text-left flex items-center justify-between gap-2 bg-[#121722]/90 hover:bg-[#171E2E] p-2.5 rounded-xl border border-slate-700/70 hover:border-slate-500/80 shadow-inner transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-1.5 h-9 rounded-full shrink-0 shadow-sm"
                  style={{ backgroundColor: team.color, boxShadow: `0 0 10px ${team.color}66` }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    {state.mode === 'driver' && playerDriver
                      ? `${playerDriver.firstName} ${playerDriver.lastName}`
                      : state.managerName}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {team.shortName} • S{state.season}
                  </div>
                </div>
              </div>
              {state.mode === 'driver' ? (
                <div className="w-12 shrink-0 flex items-center justify-end">
                  <HelmetPreviewSVG
                    config={state.helmetConfig}
                    number={playerDriver?.number ?? 1}
                    size="sm"
                  />
                </div>
              ) : (
                <div className="w-20 shrink-0 flex items-center justify-end">
                  <CarLiveryTopDownSVG
                    livery={state.liveryConfig}
                    sponsorName={team.shortName}
                    number={1}
                  />
                </div>
              )}
            </button>
          </div>

          <nav className="p-2.5 md:p-3 flex md:flex-col gap-1.5 md:gap-1 overflow-x-auto no-scrollbar">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    if (item.id === 'standings') setSeasonSubTab('STANDINGS');
                  }}
                  className={`relative flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer overflow-hidden ${
                    active
                      ? 'bg-gradient-to-r from-slate-800/95 to-slate-800/45 text-white border border-slate-700/90 shadow-md'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/45 border border-transparent'
                  }`}
                >
                  {active && (
                    <span
                      className="w-1 h-5 rounded-r-full absolute left-0 top-1/2 -translate-y-1/2"
                      style={{ backgroundColor: team.color }}
                    />
                  )}
                  <span className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${active ? 'text-[#FF2A1F]' : 'text-slate-500'}`} />
                    {item.label}
                  </span>
                  {item.badge && (
                    <span
                      className={`font-mono-num text-[10px] px-1.5 py-0.5 rounded font-bold ${
                        item.badge === 'MIC'
                          ? 'bg-[#E10600] text-white animate-pulse'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-slate-800/80 hidden md:flex flex-col gap-1.5">
          <div className="bg-[#121722] border border-slate-800 rounded-lg p-2 space-y-1.5 text-[10px] font-mono-num">
            <div className="flex items-center justify-between text-slate-400">
              <span>IA ({state.saveSlotId.toUpperCase()})</span>
              <select
                value={state.aiDifficulty}
                onChange={(e) => onUpdateDifficulty(e.target.value as AiDifficulty, state.chaosMode)}
                className="bg-[#0B0E15] border border-slate-700 rounded px-1.5 py-0.5 text-white"
              >
                <option value="STANDARD">Standard</option>
                <option value="PRO">Pro</option>
                <option value="LEGEND">Légende</option>
              </select>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span>Incidents</span>
              <button
                onClick={() =>
                  onUpdateDifficulty(
                    state.aiDifficulty,
                    state.chaosMode === 'CHAOS' ? 'REALISTIC' : 'CHAOS'
                  )
                }
                className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                  state.chaosMode === 'CHAOS'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {state.chaosMode === 'CHAOS' ? '🔥 Chaos' : 'Réaliste'}
              </button>
            </div>
            <div className="flex items-center justify-between text-emerald-400/90 pt-1 border-t border-slate-800/80">
              <span>💾 Auto-save GP</span>
              <span className="font-bold">Actif ✓</span>
            </div>
          </div>
          <button
            onClick={handleExportSave}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-slate-800/50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Exporter sauvegarde JSON
          </button>
          <label className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-sky-400 hover:text-sky-200 hover:bg-sky-500/10 cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Importer sauvegarde JSON
            <input type="file" accept=".json,application/json" onChange={handleImportFile} className="hidden" />
          </label>
          <button
            onClick={onExitToMenu}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Menu Principal
          </button>
        </div>
      </aside>

      {/* Mobile Full Slide-Over Drawer Menu (for Secondary Tabs & Settings) */}
      {mobileDrawerOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex">
          <div className="w-72 max-w-[85vw] bg-[#0D1017] border-r border-slate-800 h-full p-4 safe-top safe-bottom flex flex-col justify-between overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <div className="font-display font-black text-lg text-white">
                    APEX <span className="text-[#E10600]">F1</span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {team.shortName} • Saison {state.season}
                  </div>
                </div>
                <button
                  onClick={() => setMobileDrawerOpen(false)}
                  className="p-2 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                  aria-label="Fermer menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isNavActive(item.id);
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        if (item.id === 'standings') setSeasonSubTab('STANDINGS');
                        setMobileDrawerOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer ${
                        active ? 'bg-[#1A2130] text-white border border-slate-700' : 'text-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className={`w-4 h-4 ${active ? 'text-[#E10600]' : 'text-slate-500'}`} />
                        {item.label}
                      </span>
                      {item.badge && (
                        <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between bg-[#121722] p-2.5 rounded-xl border border-slate-800 font-mono-num">
                <span className="text-slate-400">IA</span>
                <select
                  value={state.aiDifficulty}
                  onChange={(e) => onUpdateDifficulty(e.target.value as AiDifficulty, state.chaosMode)}
                  className="bg-[#090B10] border border-slate-700 rounded px-2 py-1 text-white"
                >
                  <option value="STANDARD">Standard</option>
                  <option value="PRO">Pro</option>
                  <option value="LEGEND">Légende</option>
                </select>
              </div>
              <button
                onClick={handleExportSave}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800/70 text-slate-300 cursor-pointer"
              >
                <Download className="w-4 h-4" /> Exporter Sauvegarde
              </button>
              <label className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-sky-950/50 border border-sky-500/35 text-sky-300 cursor-pointer">
                <Upload className="w-4 h-4" /> Importer Sauvegarde (PC/Android)
                <input type="file" accept=".json,application/json" onChange={handleImportFile} className="hidden" />
              </label>
              <button
                onClick={() => {
                  setMobileDrawerOpen(false);
                  onExitToMenu();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> Menu Principal
              </button>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileDrawerOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Mobile Slim Header (1 single clean bar on phones!) */}
        <header className="md:hidden f1-glass-bar border-b border-slate-800/80 px-3.5 py-2.5 safe-top flex items-center justify-between gap-2 sticky top-0 z-20 relative">
          <div className="h-0.5 w-full absolute top-0 left-0" style={{ backgroundColor: team.color }} />
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-1.5 h-7 rounded-full shrink-0"
              style={{ backgroundColor: team.color, boxShadow: `0 0 8px ${team.color}77` }}
            />
            <div className="min-w-0">
              <div className="font-display italic font-black text-sm text-white leading-tight truncate flex items-center gap-1.5">
                <span>APEX <span className="text-[#FF2A1F]">F1</span></span>
                <span className="text-[10px] font-mono-num text-slate-400 not-italic font-normal">
                  • {team.shortName}
                </span>
              </div>
              <div className="text-[10px] font-mono-num text-slate-400 truncate">
                {state.seasonFinished ? 'Saison finie' : `GP ${state.currentRound}/${calendar.length}`} •{' '}
                {state.mode === 'driver' && playerDriver
                  ? `P${myDriverRank} (${state.driverStandings[playerDriver.id] ?? 0} pts)`
                  : formatMoney(team.budget)}{' '}
                • 🔋{state.energy}%
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => {
                const next = !globalSoundOn;
                pitWallSound.enabled = next;
                setGlobalSoundOn(next);
              }}
              className="p-2 rounded-lg bg-[#141925] border border-slate-800 text-slate-300 cursor-pointer"
              aria-label="Son Pit Wall"
            >
              {globalSoundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-rose-400" />}
            </button>
            {!state.seasonFinished && (
              <button
                onClick={onQuickSimWeekend}
                className="p-2 rounded-lg bg-[#141925] border border-slate-700 text-amber-400 cursor-pointer"
                title="Simu Rapide"
                aria-label="Simu Rapide"
              >
                <FastForward className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={() => setMobileDrawerOpen(true)}
              className="px-2.5 py-2 rounded-lg bg-[#141925] border border-slate-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Desktop Telemetry Top Strip */}
        <header className="hidden md:flex f1-glass-bar border-b border-slate-800/80 px-5 py-3 flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-4 text-xs font-mono-num">
            <div>
              <span className="text-slate-500">{state.category} MANCHE</span>{' '}
              <span className="text-white font-bold">
                {state.seasonFinished ? 'SAISON TERMINÉE' : `${state.currentRound} / ${calendar.length}`}
              </span>
            </div>
            <span className="text-slate-700">|</span>
            <div>
              <span className="text-slate-500">CONSTR.</span>{' '}
              <span className="text-amber-400 font-bold">
                P{myTeamRank} ({state.constructorStandings[team.id] ?? 0} pts)
              </span>
            </div>
            {state.mode === 'driver' && playerDriver ? (
              <>
                <span className="text-slate-700">|</span>
                <div>
                  <span className="text-slate-500">PILOTES</span>{' '}
                  <span className="text-emerald-400 font-bold">
                    P{myDriverRank} ({state.driverStandings[playerDriver.id] ?? 0} pts)
                  </span>
                </div>
              </>
            ) : (
              <>
                <span className="text-slate-700">|</span>
                <div>
                  <span className="text-slate-500">BUDGET</span>{' '}
                  <span className="text-emerald-400 font-bold">{formatMoney(team.budget)}</span>
                </div>
              </>
            )}
            <span className="text-slate-700">|</span>
            <div title="Énergie & Forme Mentale (<45% = malus rythme en piste)">
              <span className="text-slate-500">FORME</span>{' '}
              <span
                className={`font-bold ${
                  state.energy < 45 ? 'text-rose-400 animate-pulse' : state.energy >= 75 ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                🔋 {state.energy}%
              </span>
            </div>
            {state.formStreak !== 'NEUTRAL' && (
              <>
                <span className="text-slate-700">|</span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                    state.formStreak === 'ON_FIRE'
                      ? 'bg-orange-500/20 text-orange-300 border border-orange-500/50'
                      : 'bg-sky-500/20 text-sky-300 border border-sky-500/50'
                  }`}
                >
                  {state.formStreak === 'ON_FIRE' ? '🔥 EN FEU (-0.12s)' : '❄️ DOUTE (+0.14s)'}
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                const next = !globalSoundOn;
                pitWallSound.enabled = next;
                setGlobalSoundOn(next);
              }}
              className={`p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                globalSoundOn
                  ? 'bg-[#141925] border-slate-700 text-slate-200 hover:border-slate-500'
                  : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
              }`}
              title={globalSoundOn ? 'Couper les sons Pit Wall' : 'Réactiver les sons Pit Wall'}
              aria-label="Son Pit Wall"
            >
              {globalSoundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            {state.pendingInterview && activeTab !== 'media' && (
              <button
                onClick={() => setActiveTab('media')}
                className="px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-bold cursor-pointer animate-pulse"
              >
                🎙️ Interview en attente
              </button>
            )}

            {state.seasonFinished ? (
              <button
                onClick={onStartNextSeason}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-display font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
              >
                <Award className="w-4 h-4" /> Saison {state.season + 1} (Silly Season)
              </button>
            ) : (
              <>
                <button
                  onClick={onQuickSimWeekend}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-display font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                  title="Simuler instantanément Essais, Qualifs et Course complète avec la physique réelle"
                >
                  <FastForward className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Simu Rapide</span>
                </button>
                <button
                  onClick={onStartWeekend}
                  className="px-3.5 sm:px-4 py-2 rounded-xl f1-glow-btn-red text-white text-xs font-display font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                >
                  <Flag className="w-4 h-4" />
                  {nextCircuit.hasSprint ? '⚡ Sprint : ' : 'Weekend GP : '}
                  <CountryFlag code={nextCircuit.flag} size="xs" /> {nextCircuit.city}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </header>

        {/* Tab Views */}
        <div key={activeTab} className="p-3 sm:p-5 lg:p-6 pb-24 md:pb-6 max-w-7xl w-full mx-auto space-y-4 sm:space-y-6 animate-view-enter">
          {activeTab === 'dashboard' && (
            <>
              {/* Mobile Clean Top Next GP Card + 3 KPIs + Section Switcher */}
              <div className="md:hidden space-y-3">
                <div className="f1-hero-red rounded-2xl p-4 space-y-3 relative overflow-hidden">
                  <div className="h-0.5 w-full absolute top-0 left-0 f1-racing-stripe" />
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono-num font-bold text-[#FF3B30] uppercase">
                        MANCHE {nextCircuit.round}/{calendar.length} {nextCircuit.hasSprint ? '• ⚡ SPRINT' : ''}
                      </div>
                      <h2 className="font-display italic font-black text-xl text-white flex items-center gap-2 truncate">
                        <CountryFlag code={nextCircuit.flag} size="sm" /> {nextCircuit.gpName}
                      </h2>
                    </div>
                    <span className="text-[11px] font-mono-num text-sky-300 bg-[#0B0E15]/80 px-2.5 py-1 rounded-lg border border-sky-500/25 shrink-0">
                      🌧️ {Math.round(nextCircuit.rainChance * 100)}%
                    </span>
                  </div>

                  {!state.seasonFinished ? (
                    <div className="flex gap-2">
                      <button
                        onClick={onStartWeekend}
                        className="flex-1 py-3 rounded-xl f1-glow-btn-red text-white font-display font-black uppercase text-xs tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Flag className="w-4 h-4" /> Jouer le Weekend GP
                      </button>
                      <button
                        onClick={onQuickSimWeekend}
                        className="px-3.5 py-3 rounded-xl bg-slate-800 border border-slate-700 text-amber-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        title="Simu Rapide"
                      >
                        <FastForward className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={onStartNextSeason}
                      className="w-full py-3 rounded-xl bg-emerald-600 text-white font-display font-black uppercase text-xs cursor-pointer"
                    >
                      Saison {state.season + 1} (Silly Season) →
                    </button>
                  )}
                </div>

                {/* 3 Crisp KPIs */}
                <div className="grid grid-cols-3 gap-2 font-mono-num text-center">
                  <div className="bg-[#11151E] border border-slate-800 rounded-xl p-2.5">
                    <div className="text-[9px] text-slate-400 uppercase">Voiture</div>
                    <div className="text-base font-black text-white">{getCarOverall(team.car)}</div>
                  </div>
                  <div className="bg-[#11151E] border border-slate-800 rounded-xl p-2.5">
                    <div className="text-[9px] text-slate-400 uppercase">
                      {state.mode === 'driver' ? 'Note OVR' : 'Budget'}
                    </div>
                    <div className="text-base font-black text-emerald-400">
                      {state.mode === 'driver' && playerDriver
                        ? getDriverOverall(playerDriver.stats)
                        : formatMoney(team.budget)}
                    </div>
                  </div>
                  <div className="bg-[#11151E] border border-slate-800 rounded-xl p-2.5">
                    <div className="text-[9px] text-slate-400 uppercase">Hype</div>
                    <div className="text-base font-black text-amber-400">{state.relations.fanHype}</div>
                  </div>
                </div>

                {state.mode === 'manager' && (
                  <button
                    onClick={() => setActiveTab('lifestyle')}
                    className="w-full f1-card border-sky-400/35 rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs cursor-pointer"
                  >
                    <span className="flex items-center gap-2 font-bold text-white">
                      <Crown className="w-4 h-4 text-amber-400" />
                      Vie Manager & Patrimoine VIP
                    </span>
                    <span className="font-mono-num font-black text-emerald-400">
                      ${state.personalFinances.cash.toFixed(1)}M →
                    </span>
                  </button>
                )}

                {/* Mobile Dashboard Section Pills (shows 1 card at a time so phone stays clean!) */}
                <div className="grid grid-cols-3 bg-[#11151E] p-1 rounded-xl border border-slate-800 text-[11px] font-bold gap-1">
                  <button
                    onClick={() => setMobDashSection('AGENDA')}
                    className={`py-1.5 rounded-lg cursor-pointer ${
                      mobDashSection === 'AGENDA' ? 'bg-slate-800 text-white' : 'text-slate-400'
                    }`}
                  >
                    ⚡ Semaine
                  </button>
                  <button
                    onClick={() => setMobDashSection('TOP5')}
                    className={`py-1.5 rounded-lg cursor-pointer ${
                      mobDashSection === 'TOP5' ? 'bg-slate-800 text-white' : 'text-slate-400'
                    }`}
                  >
                    🏆 Top 5
                  </button>
                  <button
                    onClick={() => setMobDashSection('PRESS')}
                    className={`py-1.5 rounded-lg cursor-pointer ${
                      mobDashSection === 'PRESS' ? 'bg-slate-800 text-white' : 'text-slate-400'
                    }`}
                  >
                    📰 Presse
                  </button>
                </div>
              </div>

              {/* Quick Interactive Pre-GP Checklist (Desktop) */}
              {!state.seasonFinished && (
                <div className="hidden md:flex bg-[#11151E] border border-slate-800/90 rounded-xl px-3.5 py-2.5 flex-wrap items-center gap-2 text-[11px] font-mono-num">
                  <span className="text-slate-400 font-bold uppercase mr-1">📋 Briefing Pré-GP :</span>
                  <button
                    onClick={() => setActiveTab('media')}
                    className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                      state.pendingInterview || state.pendingEvent || state.rivalPressConference
                        ? 'bg-amber-500/15 border-amber-400/50 text-amber-200 font-bold'
                        : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    }`}
                  >
                    {state.pendingInterview || state.pendingEvent || state.rivalPressConference
                      ? '⚠️ Médias / Paddock à traiter'
                      : '✓ Médias à jour'}
                  </button>
                  <button
                    onClick={() => setActiveTab('training')}
                    className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                      state.trainedDrillsThisRound.length < (state.mode === 'driver' ? 2 : 1)
                        ? 'bg-sky-500/15 border-sky-400/40 text-sky-200 font-bold'
                        : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    }`}
                  >
                    {state.mode === 'driver'
                      ? `🎮 Entraîn. Pilotage (${state.trainedDrillsThisRound.filter((d) => d !== 'PITCOMBO').length}/2)`
                      : `🔧 Entraîn. Stands (${state.trainedDrillsThisRound.includes('PITCOMBO') ? '1/1' : '0/1'})`}
                  </button>
                  {state.mode === 'driver' && playerDriver ? (
                    <button
                      onClick={() => setActiveTab('driver_profile')}
                      className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                        (playerDriver.skillPoints ?? 0) > 0
                          ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 font-bold'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      {(playerDriver.skillPoints ?? 0) > 0
                        ? `⚡ +${playerDriver.skillPoints} Pt(s) Compétence`
                        : '✓ Compétences à jour'}
                    </button>
                  ) : (
                    <button
                      onClick={() => setActiveTab('manager_team')}
                      className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                        (state.rookieFp1DoneThisSeason ?? 0) < 2
                          ? 'bg-purple-500/15 border-purple-400/40 text-purple-200 font-bold'
                          : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      }`}
                    >
                      🧪 EL1 Rookie FIA : {state.rookieFp1DoneThisSeason ?? 0}/2
                    </button>
                  )}
                  <span className="ml-auto hidden lg:inline text-slate-400">
                    Météo {nextCircuit.city} : {Math.round(nextCircuit.rainChance * 100)}% pluie
                  </span>
                </div>
              )}
              {/* Pre-Season Winter Testing Banner (Round 1 until completed) */}
              {!state.preSeasonTest.completed && state.currentRound === 1 && !state.seasonFinished && (
                <div
                  onClick={() => setShowTestingModal(true)}
                  className="bg-gradient-to-r from-sky-600/25 via-[#131C2D] to-[#11151E] border-2 border-sky-400/70 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 cursor-pointer hover:border-sky-300"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">🧪</span>
                    <div>
                      <div className="text-xs font-mono-num font-bold text-sky-300 uppercase">
                        ESSAIS HIVERNAUX OFFICIELS — BAHREÏN (JOUR {state.preSeasonTest.day}/3)
                      </div>
                      <div className="text-sm font-bold text-white">
                        Lance tes 3 jours d’essais de pré-saison {state.season} pour booster Aéro, Fiabilité & découvrir la hiérarchie !
                      </div>
                    </div>
                  </div>
                  <span className="px-4 py-2 rounded-lg bg-sky-500 text-slate-950 text-xs font-black uppercase">
                    Ouvrir les Essais →
                  </span>
                </div>
              )}

              {/* Cold Streak Mental Coaching Alert */}
              {state.formStreak === 'COLD' && (
                <div className="bg-gradient-to-r from-sky-900/30 via-[#121826] to-[#11151E] border border-sky-400/60 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono-num font-bold text-sky-300 uppercase">
                      ❄️ SPIRALE DE DOUTE ACTIVE (+0.14s/tour en Qualifs & Course)
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">
                      Derniers résultats : {state.recentFinishes.map((p) => (p >= 20 ? 'DNF' : `P${p}`)).join(' → ')}. Brise la spirale avec un coaching mental !
                    </div>
                  </div>
                  <button
                    disabled={state.personalFinances.cash < 0.2}
                    onClick={onBreakColdStreak}
                    className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold uppercase cursor-pointer disabled:opacity-40"
                  >
                    🧠 Coaching Mental ($200k Perso)
                  </button>
                </div>
              )}

              {/* Pending Rival Face-Off Conference Banner */}
              {state.rivalPressConference && (
                <div
                  onClick={() => setActiveTab('media')}
                  className="bg-gradient-to-r from-rose-600/25 via-[#1B1320] to-[#11151E] border-2 border-rose-500 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 cursor-pointer hover:border-rose-400"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">⚔️</span>
                    <div>
                      <div className="text-xs font-mono-num font-bold text-rose-300 uppercase">
                        CONFÉRENCE FACE-À-FACE FIA — AVANT {state.rivalPressConference.gpName.toUpperCase()}
                      </div>
                      <div className="text-sm font-bold text-white">
                        {state.rivalPressConference.rivalName} t’a lancé une pique en direct ! Réplique devant les caméras !
                      </div>
                    </div>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold uppercase">
                    Répliquer →
                  </span>
                </div>
              )}

              {/* Inter-GP Weekly Agenda (2 slots/week) */}
              {!state.seasonFinished && (
                <div className={`${mobDashSection === 'AGENDA' ? 'block' : 'hidden'} md:block bg-[#11151E] border border-slate-800 rounded-2xl p-4 space-y-3`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono-num uppercase text-sky-400 font-bold">
                        AGENDA INTER-GP • ARBITRAGE DE LA SEMAINE ({state.weeklyActionsRemaining}/2 créneaux restants)
                      </div>
                      <div className="text-xs text-slate-400">
                        Énergie actuelle :{' '}
                        <strong className={state.energy < 45 ? 'text-rose-400' : 'text-emerald-400'}>
                          {state.energy}%
                        </strong>
                        {state.energy < 45 && ' (⚠️ Fatigue active : malus rythme en piste, pense au repos !)'}
                        {state.weekendFormBuff && (
                          <span className="ml-2 text-amber-300 font-mono-num">
                            • ⚡ Forme GP : {state.weekendFormBuff.label}
                          </span>
                        )}
                      </div>
                    </div>
                    {state.weeklyActionsRemaining > 0 && (
                      <button
                        type="button"
                        onClick={onAutoPrepareWeek}
                        className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-black uppercase text-[11px] flex items-center gap-1.5 cursor-pointer shrink-0 shadow"
                      >
                        <Zap className="w-3.5 h-3.5 fill-current" /> Préparer Auto
                      </button>
                    )}
                  </div>

                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {(state.mode === 'manager'
                      ? [
                          {
                            id: 'SIMULATOR' as const,
                            title: '🏭 Briefing Soufflerie & CFD',
                            fx: '+7 Ingénieur • +5% Setup GP • -16% Énergie',
                          },
                          {
                            id: 'FITNESS' as const,
                            title: '🔧 Stage Stands & Cohésion',
                            fx: '+95 XP Équipe • -0.08s/t ce GP • -18% Énergie',
                          },
                          {
                            id: 'SPONSOR_DAY' as const,
                            title: '🥂 Déjeuner Sponsors VIP',
                            fx: '+8 Sponsors • +5 Hype • +Cash Perso • -14% Énergie',
                          },
                          {
                            id: 'REST_LUXURY' as const,
                            title: '✈️ Repos Exécutif & Voyage',
                            fx: '+24% à +44% Énergie (boosté par Villa/Yacht/Cryo)',
                          },
                        ]
                      : [
                          {
                            id: 'SIMULATOR' as const,
                            title: '🎧 Simulateur Ingénieur',
                            fx: '+7 Ingénieur • +5% Setup GP • -16% Énergie',
                          },
                          {
                            id: 'FITNESS' as const,
                            title: '🏋️ Stage Physique Pro',
                            fx: '+95 XP • -0.08s/t ce GP • -18% Énergie',
                          },
                          {
                            id: 'SPONSOR_DAY' as const,
                            title: '📸 Journée Sponsors',
                            fx: '+8 Sponsors • +5 Hype • +Cash Perso • -14% Énergie',
                          },
                          {
                            id: 'REST_LUXURY' as const,
                            title: '🏖️ Repos & Récupération',
                            fx: '+24% à +44% Énergie (boosté par Villa/Yacht/Cryo)',
                          },
                        ]
                    ).map((ag) => {
                      const done = state.weeklyActionsDone.includes(ag.id);
                      const disabled = done || state.weeklyActionsRemaining <= 0;
                      return (
                        <button
                          key={ag.id}
                          disabled={disabled}
                          onClick={() => onPerformAgendaAction(ag.id)}
                          className={`p-3 rounded-xl border text-left transition-all ${
                            done
                              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200 cursor-default'
                              : disabled
                              ? 'bg-[#0B0E15] border-slate-800 opacity-45 cursor-not-allowed'
                              : 'bg-[#0B0E15] hover:bg-slate-800/80 border-slate-700 hover:border-sky-400 cursor-pointer'
                          }`}
                        >
                          <div className="text-xs font-bold text-white flex items-center justify-between">
                            <span>{ag.title}</span>
                            {done && <span className="text-[10px] text-emerald-400">✓</span>}
                          </div>
                          <div className="text-[10px] font-mono-num text-slate-400 mt-1">{ag.fx}</div>
                        </button>
                      );
                    })}
                  </div>

                  {state.lastDecaySummary.length > 0 && (
                    <div className="bg-[#0B0E15] border border-slate-800/80 rounded-lg px-3 py-2 text-[11px] text-slate-400 flex flex-wrap gap-x-4 gap-y-1">
                      {state.lastDecaySummary.slice(0, 3).map((note, idx) => (
                        <span key={idx}>{note}</span>
                      ))}
                    </div>
                  )}

                  {state.rivalry && (() => {
                    const rivDrv = state.drivers.find((d) => d.id === state.rivalry!.rivalDriverId);
                    if (!rivDrv) return null;
                    const totalDuels = Math.max(1, state.rivalry.playerWins + state.rivalry.rivalWins);
                    const myPct = Math.round((state.rivalry.playerWins / totalDuels) * 100);
                    const diff = state.rivalry.playerWins - state.rivalry.rivalWins;
                    const statusBadge =
                      diff > 0
                        ? { text: 'Avantage Net', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' }
                        : diff < 0
                        ? { text: 'Sous Pression !', cls: 'bg-rose-500/20 text-rose-300 border-rose-500/40' }
                        : { text: 'Duel Équilibré', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/40' };
                    return (
                      <div className="bg-[#0B0E15]/90 border border-slate-800 rounded-xl p-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-white flex items-center gap-1.5">
                            ⚔️ Duel Direct vs <CountryFlag code={rivDrv.flag} size="xs" />{' '}
                            {rivDrv.firstName} {rivDrv.lastName}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full border font-mono-num text-[10px] font-bold ${statusBadge.cls}`}>
                            {statusBadge.text} • Tension {state.rivalry.tension}%
                          </span>
                        </div>
                        <div className="flex items-center gap-2 font-mono-num text-xs">
                          <span className="font-black text-emerald-400 w-10">
                            {state.rivalry.playerWins}
                          </span>
                          <div className="flex-1 h-2 bg-rose-500/45 rounded-full overflow-hidden flex">
                            <div
                              className="h-full bg-gradient-to-r from-emerald-500 to-sky-400 transition-all"
                              style={{ width: `${state.rivalry.playerWins + state.rivalry.rivalWins === 0 ? 50 : myPct}%` }}
                            />
                          </div>
                          <span className="font-black text-rose-400 w-10 text-right">
                            {state.rivalry.rivalWins}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400">{state.rivalry.objectiveText}</div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Contract Clause Objective & PU Reliability Alert Cards */}
              {!state.seasonFinished && (
                <div className={`${mobDashSection === 'AGENDA' ? 'grid' : 'hidden'} md:grid md:grid-cols-2 gap-3`}>
                  {state.contractClause && (() => {
                    const clause = state.contractClause;
                    const curPts =
                      state.mode === 'driver' && state.playerDriverId
                        ? state.driverStandings[state.playerDriverId] ?? 0
                        : state.constructorStandings[state.playerTeamId] ?? 0;
                    const target = Math.max(1, clause.midSeasonTargetPts);
                    const pct = Math.min(100, Math.round((curPts / target) * 100));
                    return (
                      <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono-num font-bold uppercase text-amber-300">
                            🎯 Objectif Contrat & Clauses
                          </span>
                          <span className="font-mono-num font-bold text-white">
                            {curPts} / {target} pts
                          </span>
                        </div>
                        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              pct >= 100 ? 'bg-emerald-400' : 'bg-gradient-to-r from-[#E10600] to-amber-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono-num text-slate-400">
                          <span>
                            Win <strong className="text-emerald-400">+${clause.winBonus.toFixed(2)}M</strong> • Pod{' '}
                            <strong className="text-sky-300">+${clause.podiumBonus.toFixed(2)}M</strong>
                          </span>
                          <span>Clause sortie : Top {clause.exitMinTeamRank} WCC</span>
                        </div>
                      </div>
                    );
                  })()}

                  {(() => {
                    const controlled =
                      state.mode === 'driver' && playerDriver
                        ? [playerDriver]
                        : state.drivers.filter((d) => d.teamId === state.playerTeamId);
                    let maxWear = 0;
                    let worstLabel = '';
                    let worstCode = '';
                    for (const drv of controlled) {
                      const pool = drv.puPool;
                      if (!pool) continue;
                      const pairs: [string, number][] = [
                        ['ICE', pool.iceWear ?? 0],
                        ['ERS', pool.ersWear ?? 0],
                        ['Boîte', pool.gearboxWear ?? 0],
                      ];
                      for (const [lbl, w] of pairs) {
                        if (w > maxWear) {
                          maxWear = w;
                          worstLabel = lbl;
                          worstCode = drv.code;
                        }
                      }
                    }
                    if (maxWear < 75) return null;
                    return (
                      <div className="bg-rose-950/35 border border-rose-500/60 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-[11px] font-mono-num font-black uppercase text-rose-300">
                            🔧 Alerte Fiabilité Moteur PU
                          </div>
                          <div className="text-xs text-slate-200 mt-0.5">
                            <strong>{worstCode}</strong> — {worstLabel} usé à{' '}
                            <strong className="text-rose-400">{Math.round(maxWear)}%</strong> (risque DNF !).
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab(state.mode === 'driver' ? 'driver_profile' : 'manager_rd')}
                          className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                        >
                          Moteur PU →
                        </button>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Pending Event Dilemma Quick Banner */}
              {state.pendingEvent && (
                <div
                  onClick={() => setActiveTab('media')}
                  className="bg-gradient-to-r from-amber-500/20 via-[#151B27] to-[#11151E] border border-amber-400/60 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 cursor-pointer hover:border-amber-300"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">📩</span>
                    <div>
                      <div className="text-xs font-mono-num font-bold text-amber-300 uppercase">
                        DÉCISION PADDOCK REQUISE ({state.pendingEvent.category})
                      </div>
                      <div className="text-sm font-bold text-white">{state.pendingEvent.title}</div>
                    </div>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-bold uppercase">
                    Trancher →
                  </span>
                </div>
              )}

              {/* Pending Interview Quick Banner */}
              {state.pendingInterview && (
                <div
                  onClick={() => setActiveTab('media')}
                  className="bg-gradient-to-r from-[#E10600]/20 via-[#151B27] to-[#11151E] border border-[#E10600]/60 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 cursor-pointer hover:border-[#E10600]"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">🎙️</span>
                    <div>
                      <div className="text-xs font-mono-num font-bold text-[#FF4D4D] uppercase">
                        CONFÉRENCE DE PRESSE — {state.pendingInterview.outlet}
                      </div>
                      <div className="text-sm font-bold text-white">
                        {state.pendingInterview.journalist} attend ta réaction après le dernier Grand Prix !
                      </div>
                    </div>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-[#E10600] text-white text-xs font-bold uppercase">
                    Répondre →
                  </span>
                </div>
              )}

              {/* Next Grand Prix Feature Card (Desktop full card; Mobile shows Top 5 or Press separately!) */}
              <div className="grid lg:grid-cols-12 gap-6">
                <div className="hidden md:flex lg:col-span-8 f1-hero-red rounded-2xl p-5 flex-col justify-between gap-4 relative overflow-hidden">
                  <div className="h-0.5 w-full absolute top-0 left-0 f1-racing-stripe" />
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-mono-num text-[#E10600] font-bold uppercase">
                        <span>
                          PROCHAIN GRAND PRIX • {state.category} MANCHE {nextCircuit.round}/{calendar.length}
                        </span>
                        {nextCircuit.hasSprint && (
                          <span className="px-2 py-0.5 rounded bg-orange-500/20 text-orange-300 border border-orange-500/40 inline-flex items-center gap-1">
                            <Zap className="w-3 h-3" /> FORMAT SPRINT
                          </span>
                        )}
                      </div>
                      <h2 className="font-display font-black text-2xl text-white mt-0.5 flex items-center gap-2.5">
                        <CountryFlag code={nextCircuit.flag} size="md" /> {nextCircuit.gpName}
                      </h2>
                      {(() => {
                        const mythic = getMythicCircuitBonus(
                          nextCircuit.id,
                          state.playerTeamId,
                          state.personalFinances.ownedLifestyleIds
                        );
                        if (!mythic) return null;
                        return (
                          <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-400/40 text-[11px] text-indigo-200">
                            <span>{mythic.icon}</span>
                            <strong>{mythic.title}</strong> — <span className="text-slate-300">{mythic.detail}</span>
                          </div>
                        );
                      })()}
                      <p className="text-xs text-slate-400">
                        {nextCircuit.name} — {nextCircuit.laps} tours • {nextCircuit.lengthKm} km • Record :{' '}
                        <span className="font-mono-num text-purple-300">
                          {formatLapTime(state.circuitRecords[nextCircuit.id]?.lapTime)} (
                          {state.circuitRecords[nextCircuit.id]?.driverName})
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 bg-[#0B0E15] px-3 py-1.5 rounded-lg border border-slate-800 text-xs font-mono-num">
                      <CloudRain className="w-4 h-4 text-sky-400" />
                      <span className="text-slate-400">Pluie :</span>
                      <span className="font-bold text-white">{Math.round(nextCircuit.rainChance * 100)}%</span>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-12 gap-4 items-center">
                    <div className="md:col-span-7 bg-[#0B0E15] border border-slate-800/80 rounded-xl p-3">
                      <TrackMap2D circuit={nextCircuit} compact />
                    </div>
                    <div className="md:col-span-5 space-y-2.5 text-xs">
                      <div className="text-[11px] uppercase font-bold text-slate-400">
                        Exigences Techniques du Circuit
                      </div>
                      {[
                        ['Aéro Virages Lents', Math.round(nextCircuit.weights.aeroLow * 240)],
                        ['Aéro Virages Rapides', Math.round(nextCircuit.weights.aeroHigh * 240)],
                        ['Vitesse Pointe / Traînée', Math.round(nextCircuit.weights.dragEfficiency * 240)],
                        ['Stress Pneumatiques', nextCircuit.tireStress * 20],
                        ['Facilité Dépassement', (6 - nextCircuit.overtakingDifficulty) * 20],
                      ].map(([label, pct]) => (
                        <div key={label as string}>
                          <div className="flex justify-between text-[11px] mb-0.5">
                            <span className="text-slate-300">{label}</span>
                            <span className="font-mono-num text-slate-400">{Math.min(100, Number(pct))}%</span>
                          </div>
                          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-sky-500 to-[#E10600]"
                              style={{ width: `${Math.min(100, Number(pct))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
                    <div className="text-xs text-slate-400 flex items-center gap-2">
                      <Gauge className="w-4 h-4 text-amber-400" />
                      <span>
                        {nextCircuit.hasSprint
                          ? 'Format Sprint : EL1 → Parc Fermé → Sprint (8 pts) → Qualifs → Course'
                          : 'Format Classique : Essais (3 relais) → Qualifs Q1-Q3 → Course Live 2D'}
                      </span>
                    </div>
                    {!state.seasonFinished && (
                      <button
                        onClick={onStartWeekend}
                        className="px-5 py-2.5 rounded-xl f1-glow-btn-red text-white font-display font-bold uppercase tracking-wider text-xs flex items-center gap-2 cursor-pointer"
                      >
                        Accéder au Circuit <ChevronRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Right Snapshot Card: Standings Top 5 + Latest Press */}
                <div className={`${mobDashSection === 'TOP5' || mobDashSection === 'PRESS' ? 'block' : 'hidden'} md:block lg:col-span-4 space-y-4`}>
                  <div className={`${mobDashSection === 'TOP5' ? 'block' : 'hidden'} md:block bg-[#11151E] border border-slate-800 rounded-2xl p-4`}>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-display font-bold text-sm uppercase text-white flex items-center gap-1.5">
                        <Trophy className="w-4 h-4 text-amber-400" /> Top 5 Pilotes ({state.category})
                      </h3>
                      <button
                        onClick={() => setActiveTab('standings')}
                        className="text-[11px] text-sky-400 hover:underline cursor-pointer"
                      >
                        Tout voir
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {driverStandings.slice(0, 5).map((row, i) => {
                        const rankCls =
                          i === 0
                            ? 'bg-amber-400 text-slate-950'
                            : i === 1
                            ? 'bg-slate-200 text-slate-950'
                            : i === 2
                            ? 'bg-amber-700 text-white'
                            : 'bg-slate-800 text-slate-300';
                        const isMineRow =
                          row.driver.id === state.playerDriverId || row.team?.id === state.playerTeamId;
                        return (
                          <div
                            key={row.driver.id}
                            className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                              isMineRow
                                ? 'bg-slate-800/95 border border-slate-600/80 shadow-sm'
                                : 'bg-[#0B0E15] border border-transparent'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`font-mono-num text-[10px] font-black w-5 h-5 rounded flex items-center justify-center shrink-0 ${rankCls}`}
                              >
                                {i + 1}
                              </span>
                              <span
                                className="w-1 h-4 rounded-full shrink-0"
                                style={{ backgroundColor: row.team?.color ?? '#64748B' }}
                              />
                              <span className="font-bold text-slate-100 truncate">
                                {row.driver.firstName[0]}. {row.driver.lastName}
                              </span>
                            </div>
                            <span className="font-mono-num text-[11px] font-black text-white px-2 py-0.5 rounded bg-slate-900/90 border border-slate-700/70 shrink-0">
                              {row.points} <span className="text-slate-400 font-semibold text-[9px]">pts</span>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Latest Press Headlines */}
                  <div className={`${mobDashSection === 'PRESS' ? 'block' : 'hidden'} md:block bg-[#11151E] border border-slate-800 rounded-2xl p-4`}>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-display font-bold text-sm uppercase text-white flex items-center gap-1.5">
                        <Newspaper className="w-4 h-4 text-[#E10600]" /> À la Une du Paddock
                      </h3>
                      <button
                        onClick={() => setActiveTab('media')}
                        className="text-[11px] text-sky-400 hover:underline cursor-pointer"
                      >
                        Kiosque
                      </button>
                    </div>
                    <div className="space-y-2.5 max-h-[215px] overflow-y-auto pr-1">
                      {state.pressArticles.slice(0, 4).map((art) => (
                        <div key={art.id} className="bg-[#0B0E15] border border-slate-800/80 rounded-lg p-2.5">
                          <div className="flex items-center justify-between text-[10px] font-mono-num mb-0.5">
                            <span className="text-[#E10600] font-bold">{art.outlet}</span>
                            <span className="text-slate-500">{art.tag}</span>
                          </div>
                          <div className="text-xs font-bold text-white leading-snug">{art.headline}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick KPI Strip (Desktop only — mobile has clean 3-col strip at top) */}
              <div className="hidden md:grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="f1-card f1-card-hover rounded-2xl p-4 relative overflow-hidden">
                  <div className="h-0.5 w-10 absolute top-0 left-4 rounded-b bg-gradient-to-r from-[#E10600] to-transparent" />
                  <div className="text-[10px] uppercase text-slate-400 font-semibold tracking-wider">Indice Monoplace</div>
                  <div className="font-mono-num font-black text-2xl text-white mt-0.5">
                    {getCarOverall(team.car)}<span className="text-sm text-slate-500 font-normal">/100</span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {team.shortName} • {team.engineSupplier}
                  </div>
                </div>
                <div className="f1-card f1-card-hover rounded-2xl p-4 relative overflow-hidden">
                  <div className="h-0.5 w-10 absolute top-0 left-4 rounded-b bg-gradient-to-r from-amber-400 to-transparent" />
                  <div className="text-[10px] uppercase text-slate-400 font-semibold tracking-wider">Hype Médias / Sponsors</div>
                  <div className="font-mono-num font-black text-2xl text-amber-400 mt-0.5">
                    {state.relations.fanHype} <span className="text-slate-600 text-base">/</span> {state.relations.sponsorRating}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Ingénieur : <strong className="text-sky-300">{state.relations.engineerRelation}/100</strong> • Équipier : {state.relations.teammateRelation}
                  </div>
                </div>
                {state.mode === 'driver' && playerDriver ? (
                  <>
                    <div className="bg-[#11151E] border border-slate-800 rounded-xl p-4">
                      <div className="text-[10px] uppercase text-slate-400">Note Pilote / Potentiel</div>
                      <div className="font-mono-num font-black text-2xl text-emerald-400 mt-0.5">
                        {getDriverOverall(playerDriver.stats)} / {playerDriver.potential}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {playerDriver.skillPoints ?? 0} pt(s) compétence • Cote {playerDriver.reputation}
                      </div>
                    </div>
                    <div className="bg-[#11151E] border border-slate-800 rounded-xl p-4">
                      <div className="text-[10px] uppercase text-slate-400">Usure Moteur ICE / Boîte</div>
                      <div className="font-mono-num font-black text-2xl text-white mt-0.5">
                        {100 - (playerDriver.puPool?.iceWear ?? 0)}% / {100 - (playerDriver.puPool?.gearboxWear ?? 0)}%
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Pénalité grille : +{playerDriver.puPool?.pendingGridPenalty ?? 0} pl.
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="bg-[#11151E] border border-slate-800 rounded-xl p-4">
                      <div className="text-[10px] uppercase text-slate-400">Trésorerie / Cost Cap</div>
                      <div className="font-mono-num font-black text-2xl text-emerald-400 mt-0.5">
                        {formatMoney(team.budget)}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Cap : {formatMoney(team.costCapUsed)} / $135M
                      </div>
                    </div>
                    <div className="bg-[#11151E] border border-slate-800 rounded-xl p-4">
                      <div className="text-[10px] uppercase text-slate-400">Soufflerie ATR / Grille</div>
                      <div className="font-mono-num font-black text-2xl text-sky-400 mt-0.5">
                        {team.windTunnelHours}h
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {state.teams.length} écuries • {team.activeUpgrades.length}/3 projets R&D
                      </div>
                    </div>
                  </>
                )}
              </div>
            </>
          )}

          {activeTab === 'driver_profile' && state.mode === 'driver' && (
            <DriverPanels
              state={state}
              tab="profile"
              onInvestSkill={onInvestSkill}
              onAcceptOffer={onAcceptOffer}
              onReplacePuPart={onReplacePuPart}
              onSetDriverRdPref={onSetDriverRdPref}
              onHireAgent={onHireAgent}
              onAgentProbe={onAgentProbe}
              onAgentLeak={onAgentLeak}
            />
          )}

          {activeTab === 'driver_contracts' && state.mode === 'driver' && (
            <DriverPanels
              state={state}
              tab="contracts"
              onInvestSkill={onInvestSkill}
              onAcceptOffer={onAcceptOffer}
              onReplacePuPart={onReplacePuPart}
              onSetDriverRdPref={onSetDriverRdPref}
              onHireAgent={onHireAgent}
              onAgentProbe={onAgentProbe}
              onAgentLeak={onAgentLeak}
            />
          )}

          {activeTab === 'manager_rd' && state.mode === 'manager' && (
            <ManagerPanels
              state={state}
              tab="rd"
              onLaunchUpgrade={onLaunchUpgrade}
              onUpgradeFacility={onUpgradeFacility}
              onSignDriver={onSignDriver}
              onReplacePuPart={onReplacePuPart}
              onRecruitAcademy={onRecruitAcademy}
              onPromoteAcademy={onPromoteAcademy}
              onInvestNextReg={onInvestNextReg}
              onManufactureSpare={onManufactureSpare}
              onAssignPrototype={onAssignPrototype}
              onVoteFia={onVoteFia}
              onFileFiaProtest={onFileFiaProtest}
              onHireStaff={onHireStaff}
              onScoutProspect={onScoutProspect}
              onSignProspect={onSignProspect}
              onSwitchEngine={onSwitchEngine}
              onRushUpgrade={onRushUpgrade}
              onRenewDriver={onRenewDriver}
              onSetTeamPriority={onSetTeamPriority}
              onSetDriverFocus={onSetDriverFocus}
              onGrantMoraleBonus={onGrantMoraleBonus}
              onEmergencyInjection={onEmergencyInjection}
              onSignTeamSponsor={(offerId) => onSignTeamSponsor(offerId, 1)}
              onRunRookieFp1={onRunRookieFp1}
            />
          )}

          {activeTab === 'manager_finances' && state.mode === 'manager' && (
            <ManagerPanels
              state={state}
              tab="finances"
              onLaunchUpgrade={onLaunchUpgrade}
              onUpgradeFacility={onUpgradeFacility}
              onSignDriver={onSignDriver}
              onReplacePuPart={onReplacePuPart}
              onRecruitAcademy={onRecruitAcademy}
              onPromoteAcademy={onPromoteAcademy}
              onInvestNextReg={onInvestNextReg}
              onManufactureSpare={onManufactureSpare}
              onAssignPrototype={onAssignPrototype}
              onVoteFia={onVoteFia}
              onFileFiaProtest={onFileFiaProtest}
              onHireStaff={onHireStaff}
              onScoutProspect={onScoutProspect}
              onSignProspect={onSignProspect}
              onSwitchEngine={onSwitchEngine}
              onRushUpgrade={onRushUpgrade}
              onRenewDriver={onRenewDriver}
              onSetTeamPriority={onSetTeamPriority}
              onSetDriverFocus={onSetDriverFocus}
              onGrantMoraleBonus={onGrantMoraleBonus}
              onEmergencyInjection={onEmergencyInjection}
              onSignTeamSponsor={(offerId) => onSignTeamSponsor(offerId, 1)}
              onRunRookieFp1={onRunRookieFp1}
            />
          )}

          {activeTab === 'manager_team' && state.mode === 'manager' && (
            <ManagerPanels
              state={state}
              tab="team"
              onLaunchUpgrade={onLaunchUpgrade}
              onUpgradeFacility={onUpgradeFacility}
              onSignDriver={onSignDriver}
              onReplacePuPart={onReplacePuPart}
              onRecruitAcademy={onRecruitAcademy}
              onPromoteAcademy={onPromoteAcademy}
              onInvestNextReg={onInvestNextReg}
              onManufactureSpare={onManufactureSpare}
              onAssignPrototype={onAssignPrototype}
              onVoteFia={onVoteFia}
              onFileFiaProtest={onFileFiaProtest}
              onHireStaff={onHireStaff}
              onScoutProspect={onScoutProspect}
              onSignProspect={onSignProspect}
              onSwitchEngine={onSwitchEngine}
              onRushUpgrade={onRushUpgrade}
              onRenewDriver={onRenewDriver}
              onSetTeamPriority={onSetTeamPriority}
              onSetDriverFocus={onSetDriverFocus}
              onGrantMoraleBonus={onGrantMoraleBonus}
              onEmergencyInjection={onEmergencyInjection}
              onSignTeamSponsor={(offerId) => onSignTeamSponsor(offerId, 1)}
              onRunRookieFp1={onRunRookieFp1}
            />
          )}

          {activeTab === 'lifestyle' && (
            <Suspense fallback={<LazyTabFallback />}>
              <LifestyleAndWealthPanel
                state={state}
                onBuyLifestyle={onBuyLifestyle}
                onInvestAsset={onInvestAsset}
                onSellAsset={onSellAsset}
                onTriggerPerk={onTriggerPerk}
                onFoundJuniorTeam={onFoundJuniorTeam}
                onUpgradeJuniorTeam={onUpgradeJuniorTeam}
                onConvertToManager={onConvertToManager}
                onSetRelationship={onSetRelationship}
                onSetResidence={onSetResidence}
                onSetHobby={onSetHobby}
                onSetPet={onSetPet}
                onSetStyle={onSetStyle}
              />
            </Suspense>
          )}

          {activeTab === 'helmet_trophies' && (
            <Suspense fallback={<LazyTabFallback />}>
              <HelmetAndTrophiesPanel
                state={state}
                unlockedAchievements={unlockedAchievements}
                onUpdateHelmet={onUpdateHelmet}
                onUpdateLivery={onUpdateLivery}
                onActivateSpecialLivery={onActivateSpecialLivery}
              />
            </Suspense>
          )}

          {activeTab === 'training' && (
            <Suspense fallback={<LazyTabFallback />}>
              <TrainingMiniGames
                state={state}
                trainedDrills={state.trainedDrillsThisRound}
                onClaimReward={onClaimTrainingReward}
              />
            </Suspense>
          )}

          {activeTab === 'media' && (
            <Suspense fallback={<LazyTabFallback />}>
              <MediaAndRelationsPanel
                state={state}
                onAnswerInterview={onAnswerInterview}
                onResolveEvent={onResolveEvent}
                onResolveRivalConf={onResolveRivalConf}
                onRespondRumor={onRespondRumor}
                onSignTeamSponsor={onSignTeamSponsor}
                onSignPersonalSponsor={onSignPersonalSponsor}
                onPublishSocialPost={onPublishSocialPost}
              />
            </Suspense>
          )}

          {(activeTab === 'standings' || activeTab === 'datalab') && (
            <div className="space-y-5">
              {/* 3-View Unified Saison & Data Lab Switcher */}
              <div className="grid grid-cols-3 gap-1.5 bg-[#11151E] border border-slate-800 rounded-2xl p-1.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('standings');
                    setSeasonSubTab('STANDINGS');
                  }}
                  className={`py-2.5 px-2 rounded-xl cursor-pointer transition-all truncate ${
                    seasonSubTab === 'STANDINGS' ? 'bg-[#E10600] text-white shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  🏆 Classements
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('standings');
                    setSeasonSubTab('TELEMETRY');
                  }}
                  className={`py-2.5 px-2 rounded-xl cursor-pointer transition-all truncate ${
                    seasonSubTab === 'TELEMETRY' ? 'bg-sky-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  📊 Télémétrie & Replay
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('standings');
                    setSeasonSubTab('RECORDS');
                  }}
                  className={`py-2.5 px-2 rounded-xl cursor-pointer transition-all truncate ${
                    seasonSubTab === 'RECORDS' ? 'bg-amber-400 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  👑 Palmarès & Records
                </button>
              </div>

              {seasonSubTab === 'STANDINGS' && (
                <>
              {/* Championship Progression Curve */}
              <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
                    <Activity className="w-4 h-4 text-[#E10600]" /> Courbe d’Évolution du Championnat (Saison {state.season})
                  </h3>
                  <div className="flex bg-[#090B10] p-1 rounded-lg border border-slate-800 text-xs">
                    <button
                      onClick={() => setProgMode('WDC')}
                      className={`px-3 py-1 rounded font-bold cursor-pointer ${
                        progMode === 'WDC' ? 'bg-[#E10600] text-white' : 'text-slate-400'
                      }`}
                    >
                      Pilotes (WDC)
                    </button>
                    <button
                      onClick={() => setProgMode('WCC')}
                      className={`px-3 py-1 rounded font-bold cursor-pointer ${
                        progMode === 'WCC' ? 'bg-sky-500 text-slate-950' : 'text-slate-400'
                      }`}
                    >
                      Constructeurs (WCC)
                    </button>
                  </div>
                </div>
                <ChampionshipProgressionChart
                  progression={state.pointsProgression}
                  drivers={state.drivers}
                  teams={state.teams}
                  mode={progMode}
                  highlightId={progMode === 'WDC' ? state.playerDriverId : state.playerTeamId}
                />
              </div>

              <div className="grid lg:grid-cols-12 gap-6">
                {/* WDC */}
                <div className="lg:col-span-7 bg-[#11151E] border border-slate-800 rounded-xl p-5">
                  <h3 className="font-display font-bold text-base uppercase text-white mb-3 flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-400" /> Classement Pilotes ({state.category})
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="text-[11px] uppercase text-slate-400 border-b border-slate-800">
                        <tr>
                          <th className="py-2 pr-2">Pos</th>
                          <th className="py-2 pr-3">Pilote</th>
                          <th className="py-2 pr-3">Écurie</th>
                          <th className="py-2 pr-2 text-center">V</th>
                          <th className="py-2 pr-2 text-center">Pod</th>
                          <th className="py-2 text-right">Pts</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50">
                        {driverStandings.map((row, idx) => (
                          <tr
                            key={row.driver.id}
                            className={
                              row.driver.id === state.playerDriverId || row.team?.id === state.playerTeamId
                                ? 'bg-slate-800/60'
                                : ''
                            }
                          >
                            <td className="py-2 pr-2 font-mono-num text-slate-400 font-bold">{idx + 1}</td>
                            <td className="py-2 pr-3 font-semibold text-white">
                              <span className="inline-flex items-center gap-1.5">
                                <CountryFlag code={row.driver.flag} size="xs" /> {row.driver.firstName} {row.driver.lastName}
                              </span>
                            </td>
                            <td className="py-2 pr-3">
                              <span className="inline-flex items-center gap-1.5 text-slate-300">
                                <span
                                  className="w-1.5 h-3.5 rounded-full"
                                  style={{ backgroundColor: row.team?.color ?? '#64748B' }}
                                />
                                {row.team?.shortName ?? 'Libre'}
                              </span>
                            </td>
                            <td className="py-2 pr-2 text-center font-mono-num text-slate-300">
                              {row.driver.careerStats.wins}
                            </td>
                            <td className="py-2 pr-2 text-center font-mono-num text-slate-300">
                              {row.driver.careerStats.podiums}
                            </td>
                            <td className="py-2 text-right font-mono-num font-bold text-white">
                              {row.points}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* WCC */}
                <div className="lg:col-span-5 bg-[#11151E] border border-slate-800 rounded-xl p-5">
                  <h3 className="font-display font-bold text-base uppercase text-white mb-3 flex items-center gap-2">
                    <Award className="w-4 h-4 text-sky-400" /> Classement Constructeurs ({state.teams.length})
                  </h3>
                  <div className="space-y-2">
                    {constructorStandings.map((row, idx) => (
                      <div
                        key={row.team.id}
                        className={`flex items-center justify-between p-2.5 rounded-lg border text-xs ${
                          row.team.id === state.playerTeamId
                            ? 'bg-slate-800/80 border-slate-600'
                            : 'bg-[#0B0E15] border-slate-800/80'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono-num font-bold text-slate-400 w-5">{idx + 1}</span>
                          <span
                            className="w-1.5 h-6 rounded-full"
                            style={{ backgroundColor: row.team.color }}
                          />
                          <div>
                            <div className="font-bold text-white">{row.team.shortName}</div>
                            <div className="text-[10px] text-slate-400">
                              Car {getCarOverall(row.team.car)} • {row.team.engineSupplier}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono-num font-black text-base text-white">
                          {row.points} <span className="text-[10px] text-slate-400">pts</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Calendar with Sprint badges & Circuit Records */}
              <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5">
                <h3 className="font-display font-bold text-base uppercase text-white mb-3 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#E10600]" /> Calendrier {state.category} & Records de Piste — Saison {state.season}
                </h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {calendar.map((c) => {
                    const done = state.completedRaces.find((r) => r.round === c.round && r.season === state.season);
                    const isNext = !state.seasonFinished && c.round === state.currentRound;
                    const winner = done ? state.drivers.find((d) => d.id === done.results[0]?.driverId) : null;
                    const rec = state.circuitRecords[c.id];

                    return (
                      <div
                        key={c.id}
                        className={`p-3 rounded-xl border text-xs ${
                          isNext
                            ? 'bg-[#E10600]/10 border-[#E10600]'
                            : done
                            ? 'bg-[#0B0E15] border-slate-800'
                            : 'bg-[#0B0E15]/60 border-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center justify-between font-mono-num text-[10px] mb-1">
                          <span className="text-slate-400">
                            R{c.round} {c.hasSprint ? '⚡ SPRINT' : ''}
                          </span>
                          {isNext ? (
                            <span className="text-[#E10600] font-bold">PROCHAIN</span>
                          ) : done ? (
                            <span className="text-emerald-400">TERMINÉ</span>
                          ) : (
                            <span className="text-slate-500">{c.laps} tours</span>
                          )}
                        </div>
                        <div className="font-bold text-white flex items-center gap-1.5">
                          <CountryFlag code={c.flag} size="xs" /> {c.city}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">{c.gpName}</div>
                        {rec && (
                          <div className="mt-1.5 text-[10px] font-mono-num text-purple-300 flex items-center gap-1">
                            <Timer className="w-3 h-3" /> {formatLapTime(rec.lapTime)} ({rec.driverName})
                          </div>
                        )}
                        {winner && (
                          <div className="mt-1 pt-1 border-t border-slate-800 flex items-center justify-between gap-2 text-[11px] text-amber-300 font-semibold">
                            <span className="truncate">🏆 {winner.firstName[0]}. {winner.lastName}</span>
                            {done && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedRaceRound(c.round);
                                  setActiveTab('standings');
                                  setSeasonSubTab('TELEMETRY');
                                }}
                                className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-500/40 text-sky-300 hover:bg-sky-500/30 cursor-pointer shrink-0"
                              >
                                📊 Replay
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
                </>
              )}

              {seasonSubTab === 'RECORDS' && (
                <>
              {/* Official F1 All-Time Historical Record Book */}
              <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-3">
                <div>
                  <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-[#E10600]" /> Livre des Records Historiques Formule 1
                  </h3>
                  <p className="text-xs text-slate-400">
                    Les plus grands records officiels de l’histoire de la F1 à chasser au fil de ta carrière.
                  </p>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {HISTORICAL_F1_RECORDS.map((rec) => (
                    <div key={rec.id} className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3 text-xs space-y-1">
                      <div className="flex justify-between font-mono-num text-[10px]">
                        <span className="text-[#E10600] font-bold">{rec.category}</span>
                        <span className="text-slate-500">{rec.yearNote}</span>
                      </div>
                      <div className="font-bold text-slate-200">{rec.title}</div>
                      <div className="font-mono-num font-black text-lg text-amber-300">
                        {rec.value} <span className="text-[11px] font-normal text-slate-400">{rec.unit}</span>
                      </div>
                      <div className="text-[11px] text-slate-400">{rec.holder}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* All-Time F1 Legends Panthéon + Retired Veterans */}
              <div className="grid lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
                    <Crown className="w-4 h-4 text-amber-400" /> Panthéon Historique All-Time F1
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left font-mono-num">
                      <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-800">
                        <tr>
                          <th className="py-1.5 pr-2">Légende</th>
                          <th className="py-1.5 pr-2 text-center">Titres</th>
                          <th className="py-1.5 pr-2 text-center">Victoires</th>
                          <th className="py-1.5 text-center">Podiums</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50">
                        {[
                          { name: 'Lewis Hamilton', titles: 7, wins: 105, podiums: 202, me: false },
                          { name: 'Michael Schumacher', titles: 7, wins: 91, podiums: 155, me: false },
                          { name: 'Max Verstappen', titles: 4, wins: 63, podiums: 112, me: false },
                          { name: 'Sebastian Vettel', titles: 4, wins: 53, podiums: 122, me: false },
                          { name: 'Alain Prost', titles: 4, wins: 51, podiums: 106, me: false },
                          { name: 'Ayrton Senna', titles: 3, wins: 41, podiums: 80, me: false },
                          {
                            name: `${state.managerName} (TOI)`,
                            titles: state.trophies.filter((t) => t.type === 'TITLE').length,
                            wins: playerDriver?.careerStats.wins ?? state.trophies.filter((t) => t.type === 'WIN').length,
                            podiums: playerDriver?.careerStats.podiums ?? state.trophies.filter((t) => t.type === 'WIN' || t.type === 'PODIUM').length,
                            me: true,
                          },
                        ]
                          .sort((a, b) => b.wins - a.wins)
                          .map((row) => (
                            <tr key={row.name} className={row.me ? 'bg-[#E10600]/20 text-white font-bold' : 'text-slate-300'}>
                              <td className="py-1.5 pr-2 font-sans">{row.name}</td>
                              <td className="py-1.5 pr-2 text-center text-amber-300">{row.titles}</td>
                              <td className="py-1.5 pr-2 text-center text-white font-bold">{row.wins}</td>
                              <td className="py-1.5 text-center text-sky-300">{row.podiums}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-3">
                  <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
                    <Award className="w-4 h-4 text-purple-400" /> Vétérans Retraités ({state.retiredLegends.length})
                  </h3>
                  {state.retiredLegends.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Les pilotes historiques qui raccrochent le casque au fil des saisons (ou toi-même lors d’une reconversion Team Principal) seront honorés ici !
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-[210px] overflow-y-auto pr-1">
                      {state.retiredLegends.map((leg) => (
                        <div key={leg.id} className="bg-[#0B0E15] border border-slate-800 rounded-lg p-2.5 flex items-center justify-between text-xs">
                          <div>
                            <div className="font-bold text-white flex items-center gap-1.5">
                              <CountryFlag code={leg.flag} size="xs" /> {leg.name}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Retraite S{leg.retiredSeason} ({leg.age} ans) • {leg.lastTeam}
                            </div>
                          </div>
                          <div className="text-right font-mono-num text-[10px] text-amber-300">
                            {leg.wins}V • {leg.podiums} Pod • {leg.titles} Titre(s)
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Career Profile & Season-by-Season Chart ("Palmarès") */}
              {(() => {
                const wins = state.trophies.filter((t) => t.type === 'WIN').length;
                const podiums = state.trophies.filter((t) => t.type === 'PODIUM' || t.type === 'WIN').length;
                const poles = state.trophies.filter((t) => t.type === 'POLE').length;
                const titles = state.trophies.filter((t) => t.type === 'TITLE').length;
                const racesCount =
                  state.mode === 'driver' && playerDriver
                    ? playerDriver.careerStats.races
                    : state.completedRaces.length;
                const podiumRate = racesCount > 0 ? Math.round((podiums / racesCount) * 100) : 0;
                const currentSeasonPts =
                  state.mode === 'driver' && state.playerDriverId
                    ? state.driverStandings[state.playerDriverId] ?? 0
                    : state.constructorStandings[state.playerTeamId] ?? 0;
                const seasonBars = [
                  ...state.seasonHistory.map((h) => ({
                    label: `S${h.season}`,
                    cat: h.category,
                    pts: h.playerPoints,
                  })),
                  { label: `S${state.season}*`, cat: state.category, pts: currentSeasonPts },
                ];
                const maxPts = Math.max(25, ...seasonBars.map((b) => b.pts));
                return (
                  <div className="f1-card rounded-2xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-sky-400" /> Palmarès & Évolution de Carrière
                      </h3>
                      <span className="text-[10px] font-mono-num px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-bold">
                        {titles} Titre(s) • {state.trophies.length} Trophée(s)
                      </span>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 font-mono-num text-center">
                      {[
                        ['GP', racesCount, 'text-white'],
                        ['Victoires', wins, 'text-yellow-300'],
                        ['Podiums', podiums, 'text-sky-300'],
                        ['Poles', poles, 'text-purple-300'],
                        ['Taux Pod.', `${podiumRate}%`, 'text-emerald-400'],
                        ['Pts Saison', currentSeasonPts, 'text-amber-300'],
                      ].map(([lbl, val, cls]) => (
                        <div key={lbl as string} className="bg-[#0B0E15] border border-slate-800 rounded-xl p-2.5">
                          <div className="text-[9px] uppercase text-slate-400">{lbl}</div>
                          <div className={`text-lg font-black ${cls}`}>{val}</div>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-end gap-3 h-24 pt-2 border-t border-slate-800/80">
                      {seasonBars.map((b) => (
                        <div key={b.label} className="flex-1 flex flex-col items-center justify-end gap-1 h-full min-w-0">
                          <span className="text-[10px] font-mono-num font-bold text-white">{b.pts} pts</span>
                          <div
                            className="w-full max-w-[64px] rounded-t-lg bg-gradient-to-t from-[#E10600] to-amber-400 transition-all"
                            style={{ height: `${Math.max(8, Math.round((b.pts / maxPts) * 100))}%` }}
                          />
                          <span className="text-[10px] font-mono-num text-slate-400 truncate">
                            {b.label} ({b.cat})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Multi-Season Hall of Fame */}
              <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5">
                <h3 className="font-display font-bold text-base uppercase text-white mb-3 flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-400" /> Archives Multi-Saisons & Hall of Fame
                </h3>
                {state.seasonHistory.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Les palmarès complets de chaque saison (Champions Pilotes, Constructeurs et ton classement) seront archivés ici à l’issue de la saison {state.season}.
                  </p>
                ) : (
                  <div className="grid md:grid-cols-2 gap-3">
                    {state.seasonHistory.map((arch) => (
                      <div key={`${arch.season}-${arch.category}`} className="bg-[#0B0E15] border border-slate-800 rounded-xl p-4 text-xs space-y-1.5">
                        <div className="flex justify-between font-mono-num">
                          <span className="font-bold text-amber-300">
                            SAISON {arch.season} ({arch.category})
                          </span>
                          <span className="text-slate-400">{arch.playerSummary} ({arch.playerPoints} pts)</span>
                        </div>
                        <div className="text-white font-semibold">
                          🏆 Champion Pilotes : {arch.wdcChampion.name} ({arch.wdcChampion.team} — {arch.wdcChampion.points} pts)
                        </div>
                        <div className="text-slate-300">
                          🏗️ Champion Constructeurs : {arch.wccChampion.name} ({arch.wccChampion.points} pts)
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
                </>
              )}

              {seasonSubTab === 'TELEMETRY' && (
                <div className="space-y-6">
              {/* Brand-New Corner-by-Corner Lap Telemetry Trace! */}
              <CornerTelemetryTraceChart
                circuits={calendar}
                drivers={state.drivers}
                teams={state.teams}
                defaultCircuitId={nextCircuit.id}
                defaultDriverAId={defaultTraceA}
                defaultDriverBId={defaultTraceB}
              />

              <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-lg text-white">
                    Analyse des Grands Prix Disputés
                  </h2>
                  <p className="text-xs text-slate-400">
                    Explore les courbes de rythme, écarts, usure pneumatique et stratégies de chaque manche.
                  </p>
                </div>
                {state.completedRaces.length > 0 && (
                  <select
                    value={inspectedRace?.round ?? 1}
                    onChange={(e) => setSelectedRaceRound(Number(e.target.value))}
                    className="bg-[#090B10] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    {state.completedRaces.map((r) => (
                      <option key={`${r.season}-${r.round}`} value={r.round}>
                        S{r.season} R{r.round} ({r.category}) — {r.gpName}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {inspectedRace ? (
                <>
                  <Suspense fallback={<LazyTabFallback />}>
                    <RaceReplay2D
                      circuit={CIRCUITS.find((c) => c.id === inspectedRace.circuitId) ?? CIRCUITS[0]}
                      summary={inspectedRace}
                      drivers={state.drivers}
                      teams={state.teams}
                      highlightedDriverIds={
                        state.playerDriverId
                          ? [state.playerDriverId]
                          : state.drivers.filter((d) => d.teamId === state.playerTeamId).map((d) => d.id)
                      }
                    />
                  </Suspense>
                  <RaceTelemetrySuite
                    lapHistory={inspectedRace.lapHistory}
                    totalLaps={CIRCUITS.find((c) => c.id === inspectedRace.circuitId)?.laps ?? 55}
                    drivers={state.drivers}
                    teams={state.teams}
                    defaultDriverIds={
                      state.playerDriverId
                        ? [
                            state.playerDriverId,
                            ...inspectedRace.results.slice(0, 3).map((r) => r.driverId),
                          ].filter((v, i, arr) => arr.indexOf(v) === i)
                        : [
                            ...state.drivers.filter((d) => d.teamId === state.playerTeamId).map((d) => d.id),
                            ...inspectedRace.results.slice(0, 2).map((r) => r.driverId),
                          ].filter((v, i, arr) => arr.indexOf(v) === i)
                    }
                    summary={inspectedRace}
                  />
                </>
              ) : (
                <div className="bg-[#11151E] border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">
                  Dispute ta première course pour débloquer les courbes tour par tour & frises stratégiques post-GP.
                </div>
              )}

              <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5">
                <h3 className="font-display font-bold text-base uppercase text-white mb-2">
                  Benchmark Performance Monoplaces ({state.teams.length} Écuries)
                </h3>
                <GridPerformanceBarChart teams={state.teams} playerTeamId={team.id} />
              </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Mobile Fixed Thumb Navigation Bar (Android & Mobile Web) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 f1-glass-bar border-t border-slate-800/90 px-2 pt-1.5 safe-bottom grid grid-cols-5 gap-1">
        {(
          state.mode === 'manager'
            ? [
                { id: 'dashboard' as HubTab, label: 'QG', icon: LayoutDashboard },
                { id: 'manager_rd' as HubTab, label: 'Écurie', icon: FlaskConical },
                { id: 'media' as HubTab, label: 'Médias', icon: Newspaper, alert: Boolean(state.pendingInterview || state.pendingEvent || state.rivalPressConference) },
                { id: 'standings' as HubTab, label: 'Saison', icon: Trophy },
              ]
            : [
                { id: 'dashboard' as HubTab, label: 'QG', icon: LayoutDashboard },
                { id: 'driver_profile' as HubTab, label: 'Pilote', icon: User },
                { id: 'media' as HubTab, label: 'Médias', icon: Newspaper, alert: Boolean(state.pendingInterview || state.pendingEvent || state.rivalPressConference) },
                { id: 'standings' as HubTab, label: 'Saison', icon: Trophy },
              ]
        ).map((item) => {
          const Ic = item.icon;
          const active = isNavActive(item.id);
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                if (item.id === 'standings') setSeasonSubTab('STANDINGS');
              }}
              className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-bold cursor-pointer ${
                active ? 'text-white bg-[#1A2130]' : 'text-slate-400'
              }`}
            >
              {'alert' in item && item.alert && (
                <span className="w-2 h-2 rounded-full bg-[#E10600] absolute top-1 right-3 animate-pulse" />
              )}
              <Ic className={`w-4 h-4 mb-0.5 ${active ? 'text-[#E10600]' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          onClick={state.seasonFinished ? onStartNextSeason : onStartWeekend}
          className="flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-black text-white f1-glow-btn-red cursor-pointer"
        >
          <Flag className="w-4 h-4 mb-0.5" />
          <span>{state.seasonFinished ? 'Saison+' : 'GP !'}</span>
        </button>
      </nav>
    </div>
  );
};
