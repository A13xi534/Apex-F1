import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Briefcase,
  ChevronRight,
  Download,
  Flag,
  Gauge,
  HelpCircle,
  Newspaper,
  Play,
  RotateCcw,
  Shield,
  Smartphone,
  Sparkles,
  Trash2,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { ARCHETYPE_PRESETS, DRIVER_STAT_LABELS, getCarOverall, getDriverOverall } from '../data/constants';
import {
  CATEGORY_META,
  createFeederTeamsAndDrivers,
  MY_TEAM_ENGINE_SUPPLIERS,
} from '../data/feederSeries';
import { createInitialDrivers, createInitialTeams } from '../data/teamsAndDrivers';
import { MyTeamConfig } from '../engine/careerEngine';
import {
  AiDifficulty,
  CareerMode,
  CareerState,
  DriverArchetype,
  RaceChaosMode,
  SaveSlotId,
  SeriesCategory,
} from '../types/f1';
import { CountryFlag } from './CountryFlag';

interface CareerSetupModalProps {
  saveSlots: Record<SaveSlotId, CareerState | null>;
  onContinueSlot: (slotId: SaveSlotId) => void;
  onDeleteSlot: (slotId: SaveSlotId) => void;
  onStartDriverCareer: (params: {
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
  }) => void;
  onStartManagerCareer: (params: {
    managerName: string;
    teamId: string;
    seasonLength: 10 | 16 | 24;
    myTeam?: MyTeamConfig;
    saveSlotId: SaveSlotId;
    aiDifficulty: AiDifficulty;
    chaosMode: RaceChaosMode;
  }) => void;
}

const NATIONALITIES = [
  { name: 'France', flag: '🇫🇷' },
  { name: 'Monaco', flag: '🇲🇨' },
  { name: 'Belgique', flag: '🇧🇪' },
  { name: 'Suisse', flag: '🇨🇭' },
  { name: 'Canada', flag: '🇨🇦' },
  { name: 'Royaume-Uni', flag: '🇬🇧' },
  { name: 'Italie', flag: '🇮🇹' },
  { name: 'Espagne', flag: '🇪🇸' },
  { name: 'Pays-Bas', flag: '🇳🇱' },
  { name: 'Allemagne', flag: '🇩🇪' },
  { name: 'Brésil', flag: '🇧🇷' },
  { name: 'Japon', flag: '🇯🇵' },
];

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const LIVERY_SWATCHES = ['#F43F5E', '#8B5CF6', '#10B981', '#F59E0B', '#06B6D4', '#EC4899', '#84CC16', '#E10600'];

export const CareerSetupModal: React.FC<CareerSetupModalProps> = ({
  saveSlots,
  onContinueSlot,
  onDeleteSlot,
  onStartDriverCareer,
  onStartManagerCareer,
}) => {
  const [selectedMode, setSelectedMode] = useState<CareerMode | null>(null);
  const [wizardStep, setWizardStep] = useState<1 | 2>(1);
  const [showOptionsDrawer, setShowOptionsDrawer] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installDoneMsg, setInstallDoneMsg] = useState<string | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showAllSlots, setShowAllSlots] = useState(false);

  useEffect(() => {
    const checkStandalone = () =>
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone);
    setIsStandalone(checkStandalone());

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
      setInstallDoneMsg('Application installée avec succès !');
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const handleNativeInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const res = await deferredPrompt.userChoice;
    if (res.outcome === 'accepted') {
      setInstallDoneMsg('Installation lancée ! Retrouvez APEX F1 sur votre écran.');
      setDeferredPrompt(null);
    }
  };
  const [targetSlot, setTargetSlot] = useState<SaveSlotId>(() => {
    if (!saveSlots['slot-1']) return 'slot-1';
    if (!saveSlots['slot-2']) return 'slot-2';
    if (!saveSlots['slot-3']) return 'slot-3';
    return 'slot-1';
  });
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficulty>('PRO');
  const [chaosMode, setChaosMode] = useState<RaceChaosMode>('REALISTIC');
  const f1Teams = useMemo(() => createInitialTeams(), []);
  const f1Drivers = useMemo(() => createInitialDrivers(), []);
  const f2Pool = useMemo(() => createFeederTeamsAndDrivers('F2'), []);
  const f3Pool = useMemo(() => createFeederTeamsAndDrivers('F3'), []);
  const freeAgents = useMemo(() => f1Drivers.filter((d) => d.teamId === null), [f1Drivers]);

  // Driver Career Form
  const [firstName, setFirstName] = useState('Alex');
  const [lastName, setLastName] = useState('Moreau');
  const [code, setCode] = useState('MOR');
  const [number, setNumber] = useState(21);
  const [natIdx, setNatIdx] = useState(0);
  const [archetype, setArchetype] = useState<DriverArchetype>('BALANCED');
  const [startCategory, setStartCategory] = useState<SeriesCategory>('F2');
  const [driverTeamId, setDriverTeamId] = useState('f2-art');
  const [selectedTeammateId, setSelectedTeammateId] = useState<string>('');

  // Manager Career Form
  const [managerName, setManagerName] = useState('Alex Moreau');
  const [managerSubMode, setManagerSubMode] = useState<'OFFICIAL' | 'MY_TEAM'>('OFFICIAL');
  const [managerTeamId, setManagerTeamId] = useState('ferrari');
  const [seasonLength, setSeasonLength] = useState<10 | 16 | 24>(24);

  // My Team (11th Team) Form
  const [mtName, setMtName] = useState('Apex Racing F1 Team');
  const [mtShort, setMtShort] = useState('Apex F1');
  const [mtColor, setMtColor] = useState('#F43F5E');
  const [mtEngine, setMtEngine] = useState('Mercedes');
  const [mtNatIdx, setMtNatIdx] = useState(0);
  const [mtDriver1, setMtDriver1] = useState(freeAgents[0]?.id ?? 'tsunoda');
  const [mtDriver2, setMtDriver2] = useState(freeAgents[2]?.id ?? 'pourchaire');

  const activeCategoryTeams =
    startCategory === 'F1' ? f1Teams : startCategory === 'F2' ? f2Pool.teams : f3Pool.teams;
  const activeCategoryDrivers =
    startCategory === 'F1' ? f1Drivers : startCategory === 'F2' ? f2Pool.drivers : f3Pool.drivers;

  const chosenDriverTeam =
    activeCategoryTeams.find((t) => t.id === driverTeamId) ?? activeCategoryTeams[0];
  const chosenTeamDrivers = activeCategoryDrivers
    .filter((d) => d.teamId === chosenDriverTeam.id)
    .sort((a, b) => (a.seat ?? 9) - (b.seat ?? 9));
  const otherCategoryDrivers = activeCategoryDrivers
    .filter((d) => d.teamId !== chosenDriverTeam.id)
    .sort((a, b) => getDriverOverall(b.stats) - getDriverOverall(a.stats));
  const effectiveTeammate =
    (selectedTeammateId
      ? activeCategoryDrivers.find((d) => d.id === selectedTeammateId)
      : null) ?? chosenTeamDrivers[0];

  const chosenManagerTeam = f1Teams.find((t) => t.id === managerTeamId) ?? f1Teams[1];
  const chosenManagerDrivers = f1Drivers.filter((d) => d.teamId === managerTeamId);

  const handleCategoryChange = (cat: SeriesCategory) => {
    setStartCategory(cat);
    const list = cat === 'F1' ? f1Teams : cat === 'F2' ? f2Pool.teams : f3Pool.teams;
    setDriverTeamId(list[1]?.id ?? list[0].id);
    setSelectedTeammateId('');
  };

  const occupiedSlots = (['slot-1', 'slot-2', 'slot-3'] as SaveSlotId[])
    .map((id, i) => ({ id, index: i + 1, data: saveSlots[id] }))
    .filter((s): s is { id: SaveSlotId; index: number; data: CareerState } => Boolean(s.data));
  const latestResume = occupiedSlots[0] ?? null;

  return (
    <div className="min-h-screen pitwall-grid flex flex-col items-center justify-start md:justify-center px-3.5 sm:px-4 py-5 sm:py-8 safe-top safe-bottom animate-view-enter">
      <div className="w-full max-w-4xl space-y-5">
        {/* Elevated Broadcast Hero Header */}
        <div className="f1-hero-red rounded-2xl p-4 sm:p-5 relative overflow-hidden">
          <div className="f1-racing-stripe h-1 w-full absolute top-0 left-0 right-0 z-10" />
          {/* Decorative F1 2026 side-profile silhouette + glowing speed lines */}
          <svg
            viewBox="0 0 640 160"
            className="pointer-events-none absolute right-0 top-0 h-full w-auto opacity-25 sm:opacity-40 select-none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="heroSpeedRed" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#E10600" stopOpacity="0" />
                <stop offset="65%" stopColor="#FF3B30" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.95" />
              </linearGradient>
              <linearGradient id="heroCarFill" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#0F172A" stopOpacity="0.1" />
                <stop offset="50%" stopColor="#E10600" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#F8FAFC" stopOpacity="0.5" />
              </linearGradient>
            </defs>
            <line x1="40" y1="36" x2="540" y2="36" stroke="url(#heroSpeedRed)" strokeWidth="1.5" strokeDasharray="48 14" />
            <line x1="120" y1="62" x2="620" y2="62" stroke="url(#heroSpeedRed)" strokeWidth="1" strokeOpacity="0.7" />
            <line x1="80" y1="128" x2="610" y2="128" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="1.5" />
            <path
              d="M150 112 L195 104 L218 76 L246 76 L246 98 L330 88 L374 74 C398 70 426 78 446 94 L535 104 L590 110 L590 118 L512 120 L150 120 Z"
              fill="url(#heroCarFill)"
            />
            <circle cx="242" cy="116" r="19" fill="#090B10" stroke="#94A3B8" strokeOpacity="0.55" strokeWidth="3" />
            <circle cx="242" cy="116" r="8" fill="#E10600" fillOpacity="0.65" />
            <circle cx="496" cy="116" r="18" fill="#090B10" stroke="#94A3B8" strokeOpacity="0.55" strokeWidth="3" />
            <circle cx="496" cy="116" r="7" fill="#38BDF8" fillOpacity="0.7" />
            <path d="M180 76 L216 74 L212 96 L184 96 Z" fill="#E10600" fillOpacity="0.45" />
            <path d="M384 74 C404 68 424 72 440 84" fill="none" stroke="#F8FAFC" strokeOpacity="0.5" strokeWidth="2.5" />
          </svg>
          <div className="relative z-10 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <img
                  src="./icon-192.png"
                  alt="APEX F1"
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border border-white/15 shadow-lg shadow-red-950/60 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono-num font-black uppercase tracking-widest f1-glow-btn-red text-white rounded">
                      ● SAISON F1 2026
                    </span>
                    <span className="hidden sm:inline text-[10px] font-mono-num text-slate-300 uppercase tracking-widest">
                      Carrière & Télémétrie
                    </span>
                  </div>
                  <h1 className="font-display italic font-black text-3xl sm:text-5xl tracking-tight text-white leading-none drop-shadow-[0_2px_18px_rgba(225,6,0,0.45)]">
                    APEX <span className="text-[#FF2A1F]">F1</span>
                  </h1>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] font-mono-num text-slate-300/90">
                <span className="px-2 py-0.5 rounded-full bg-black/35 border border-white/10">11 Écuries 2026</span>
                <span className="px-2 py-0.5 rounded-full bg-black/35 border border-white/10">22 Pilotes</span>
                <span className="px-2 py-0.5 rounded-full bg-black/35 border border-white/10">5 Motoristes</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300">Live 2D</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => setShowInstallModal(true)}
                className="px-2.5 py-2 rounded-xl border text-xs font-mono-num flex items-center gap-1.5 cursor-pointer transition-all bg-emerald-600/20 hover:bg-emerald-500/30 border-emerald-400/50 text-emerald-200 font-bold"
                title="Installer APEX F1 (Web/PWA ou APK Android)"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Installer</span>
              </button>

              <button
                onClick={() => setShowGuideModal(true)}
                className="p-2 rounded-xl border text-xs font-mono-num flex items-center justify-center cursor-pointer transition-all bg-[#0B0E16]/85 hover:bg-[#171D2A] border-slate-700/80 text-sky-300"
                title="Guide rapide & raccourcis clavier"
                aria-label="Guide rapide"
              >
                <HelpCircle className="w-4 h-4" />
              </button>

              <button
                onClick={() => setShowOptionsDrawer((o) => !o)}
                className={`px-2.5 sm:px-3 py-2 rounded-xl border text-xs font-mono-num flex items-center gap-1.5 cursor-pointer transition-all shrink-0 ${
                  showOptionsDrawer
                    ? 'bg-slate-800 border-sky-400/60 text-white'
                    : 'bg-[#0B0E16]/85 hover:bg-[#171D2A] border-slate-700/80 text-slate-200'
                }`}
              >
                <span>⚙️</span>
                <span className="hidden xs:inline sm:inline">Options</span>
                <span className="hidden md:inline text-slate-400">
                  ({aiDifficulty === 'STANDARD' ? 'Std' : aiDifficulty === 'PRO' ? 'Pro' : 'Lég.'} • S{targetSlot.slice(-1)})
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Collapsible Clean Options Panel */}
        {showOptionsDrawer && (
          <div className="bg-[#11151E] border border-slate-700 rounded-2xl p-4 space-y-3 animate-modal-pop text-xs font-mono-num">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400">Niveau IA :</span>
                {(['STANDARD', 'PRO', 'LEGEND'] as AiDifficulty[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => setAiDifficulty(d)}
                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                      aiDifficulty === d ? 'bg-[#E10600] text-white' : 'bg-[#090B10] text-slate-400 hover:text-white'
                    }`}
                  >
                    {d === 'STANDARD' ? 'Standard' : d === 'PRO' ? 'Pro' : 'Légende'}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-slate-400">Incidents :</span>
                {(['REALISTIC', 'CHAOS'] as RaceChaosMode[]).map((cm) => (
                  <button
                    key={cm}
                    onClick={() => setChaosMode(cm)}
                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                      chaosMode === cm
                        ? cm === 'CHAOS'
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-sky-500 text-slate-950'
                        : 'bg-[#090B10] text-slate-400 hover:text-white'
                    }`}
                  >
                    {cm === 'REALISTIC' ? 'Réaliste' : '🔥 Chaos'}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-slate-400">Slot :</span>
                {(['slot-1', 'slot-2', 'slot-3'] as SaveSlotId[]).map((sid, idx) => (
                  <button
                    key={sid}
                    onClick={() => setTargetSlot(sid)}
                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                      targetSlot === sid ? 'bg-sky-500 text-slate-950' : 'bg-[#090B10] text-slate-400'
                    }`}
                  >
                    #{idx + 1}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 0: Ultra-Simple Home Screen */}
        {!selectedMode ? (
          <div className="space-y-4">
            {/* Compact Resume Card (only if at least 1 saved career exists) */}
            {latestResume && (
              <div className="f1-card rounded-2xl p-4 space-y-3 border-emerald-500/45 shadow-[0_14px_34px_-20px_rgba(16,185,129,0.5)] relative overflow-hidden">
                <div className="h-0.5 w-full absolute top-0 left-0 bg-gradient-to-r from-emerald-400 via-sky-400 to-transparent" />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-mono-num uppercase text-emerald-400 font-bold flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      REPRENDRE MA CARRIÈRE (SLOT {latestResume.index})
                    </div>
                    <div className="font-display font-bold text-base sm:text-lg text-white truncate">
                      {latestResume.data.managerName} •{' '}
                      {latestResume.data.mode === 'driver'
                        ? `Pilote ${latestResume.data.category}`
                        : 'Manager F1'}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="text-[11px] font-mono-num text-slate-400 shrink-0">
                        S{latestResume.data.season} • GP {latestResume.data.currentRound}/
                        {latestResume.data.calendarCircuitIds.length}
                      </div>
                      <div className="h-1.5 flex-1 max-w-[140px] bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-400 to-sky-400 rounded-full"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.round(
                                (latestResume.data.currentRound /
                                  Math.max(1, latestResume.data.calendarCircuitIds.length)) *
                                  100
                              )
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowAllSlots((s) => !s)}
                      className="px-2.5 py-2 rounded-xl bg-[#090B10]/80 border border-slate-700 hover:border-slate-500 text-[11px] font-mono-num text-slate-300 cursor-pointer"
                    >
                      Slots ({occupiedSlots.length}/3)
                    </button>
                    <button
                      onClick={() => onContinueSlot(latestResume.id)}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-400 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-950/60"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" /> Jouer
                    </button>
                  </div>
                </div>

                {showAllSlots && (
                  <div className="grid sm:grid-cols-3 gap-2 pt-2 border-t border-slate-800">
                    {(['slot-1', 'slot-2', 'slot-3'] as SaveSlotId[]).map((slotId, idx) => {
                      const sv = saveSlots[slotId];
                      return (
                        <div
                          key={slotId}
                          onClick={() => setTargetSlot(slotId)}
                          className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 cursor-pointer ${
                            targetSlot === slotId
                              ? 'bg-[#161D2C] border-sky-400/70'
                              : 'bg-[#090B10] border-slate-800'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[10px] font-mono-num font-bold text-sky-400">
                              SLOT {idx + 1}
                            </div>
                            {sv ? (
                              <div className="text-[11px] text-white font-semibold truncate">
                                {sv.managerName} (GP {sv.currentRound})
                              </div>
                            ) : (
                              <div className="text-[11px] text-slate-500">Libre</div>
                            )}
                          </div>
                          {sv && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onContinueSlot(slotId);
                                }}
                                className="p-1.5 rounded-lg bg-emerald-600 text-white cursor-pointer"
                                title="Jouer"
                              >
                                <Play className="w-3 h-3 fill-current" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteSlot(slotId);
                                }}
                                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-rose-400 cursor-pointer"
                                title="Supprimer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 2 Clean Career Mode Cards */}
            <div className="grid md:grid-cols-2 gap-4">
              {/* Driver Mode Card */}
              <div
                onClick={() => {
                  setSelectedMode('driver');
                  setWizardStep(1);
                }}
                className="group relative f1-card f1-card-hover hover:border-[#E10600]/80 rounded-2xl p-5 sm:p-6 cursor-pointer overflow-hidden"
              >
                <div className="h-1 w-full absolute top-0 left-0 bg-gradient-to-r from-[#E10600] via-orange-500 to-transparent" />
                {/* Decorative helmet contour watermark */}
                <svg
                  viewBox="0 0 220 180"
                  className="pointer-events-none absolute -right-4 -bottom-5 w-44 h-36 opacity-[0.07] group-hover:opacity-[0.14] transition-opacity"
                  aria-hidden="true"
                >
                  <path
                    d="M36 122 C22 90 36 32 108 20 C168 12 198 48 202 98 C204 130 186 148 152 152 L66 152 C48 150 40 138 36 122 Z"
                    fill="#FF3B30"
                  />
                  <path d="M120 68 C156 66 186 72 198 88 C199 104 190 114 174 118 L122 114 Z" fill="#080A0F" />
                </svg>
                <div className="relative z-10 flex items-center justify-between mb-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#E10600]/25 to-rose-900/20 border border-[#E10600]/50 flex items-center justify-center text-[#FF3B30] shadow-inner">
                    <User className="w-6 h-6" />
                  </div>
                  <span className="text-[10px] font-mono-num px-2.5 py-1 rounded-full bg-[#E10600]/15 border border-[#E10600]/40 text-red-200 font-bold">
                    F3 → F2 → F1
                  </span>
                </div>
                <h2 className="font-display italic font-black text-2xl text-white mb-1.5">
                  Carrière Pilote
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 mb-4 leading-relaxed">
                  Monte en puissance sur la piste, règle ta F1 avec ton ingénieur, personnalise ton casque et vis une vraie vie de star F1.
                </p>

                <div className="space-y-1.5 text-xs mb-4">
                  {[
                    [Gauge, 'Débute en F3, F2 ou F1'],
                    [Wrench, 'Setup au volant & Relation Ingénieur'],
                    [Award, 'Casque, Couple, Animal, Style & Business'],
                  ].map(([Icon, label], i) => {
                    const Ic = Icon as React.FC<{ className?: string }>;
                    return (
                      <div key={i} className="flex items-center gap-2 text-slate-200">
                        <Ic className="w-3.5 h-3.5 text-[#FF3B30] shrink-0" />
                        <span>{label as string}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-800/80 text-sm font-bold text-white group-hover:text-[#FF3B30]">
                  <span>Nouvelle Carrière Pilote</span>
                  <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>

              {/* Manager Mode Card */}
              <div
                onClick={() => {
                  setSelectedMode('manager');
                  setWizardStep(1);
                }}
                className="group relative f1-card f1-card-hover hover:border-sky-400/80 rounded-2xl p-5 sm:p-6 cursor-pointer overflow-hidden"
              >
                <div className="h-1 w-full absolute top-0 left-0 bg-gradient-to-r from-sky-400 via-cyan-300 to-transparent" />
                {/* Decorative top-down F1 chassis watermark */}
                <svg
                  viewBox="0 0 280 130"
                  className="pointer-events-none absolute -right-5 -bottom-2 w-52 h-24 opacity-[0.07] group-hover:opacity-[0.14] transition-opacity"
                  aria-hidden="true"
                >
                  <rect x="18" y="30" width="20" height="70" rx="3" fill="#38BDF8" />
                  <path d="M262 65 L226 54 L182 50 L150 34 L94 34 L62 46 L38 52 L38 78 L62 84 L94 96 L150 96 L182 80 L226 76 Z" fill="#38BDF8" />
                  <rect x="52" y="18" width="32" height="16" rx="4" fill="#38BDF8" />
                  <rect x="52" y="96" width="32" height="16" rx="4" fill="#38BDF8" />
                  <rect x="192" y="22" width="30" height="14" rx="4" fill="#38BDF8" />
                  <rect x="192" y="94" width="30" height="14" rx="4" fill="#38BDF8" />
                  <ellipse cx="144" cy="65" rx="20" ry="9" fill="#080A0F" />
                </svg>
                <div className="relative z-10 flex items-center justify-between mb-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500/25 to-indigo-900/20 border border-sky-400/50 flex items-center justify-center text-sky-300 shadow-inner">
                    <Briefcase className="w-6 h-6" />
                  </div>
                  <span className="text-[10px] font-mono-num px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-400/40 text-sky-200 font-bold">
                    11 ÉCURIES OU MY TEAM
                  </span>
                </div>
                <h2 className="font-display italic font-black text-2xl text-white mb-1.5">
                  Carrière Manager
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 mb-4 leading-relaxed">
                  Dirige une écurie 2026 ou fonde la 12e équipe. Pilote la R&D usine, le mercato pilotes, la livrée et les finances P&L.
                </p>

                <div className="space-y-1.5 text-xs mb-4">
                  {[
                    [Sparkles, '11 écuries 2026 ou 12e Écurie (24 voitures)'],
                    [Shield, 'R&D, Moteurs 2026, EL1 Rookie & Mercato'],
                    [Newspaper, 'Livrée Voiture, Stratégie & Finances P&L'],
                  ].map(([Icon, label], i) => {
                    const Ic = Icon as React.FC<{ className?: string }>;
                    return (
                      <div key={i} className="flex items-center gap-2 text-slate-200">
                        <Ic className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        <span>{label as string}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-800/80 text-sm font-bold text-white group-hover:text-sky-300">
                  <span>Nouvelle Carrière Manager</span>
                  <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
          </div>
        ) : selectedMode === 'driver' ? (
          /* Clean 2-Step Driver Wizard */
          <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3.5 gap-2">
              <div>
                <span className="text-[10px] font-mono-num text-[#E10600] uppercase font-bold">
                  CARRIÈRE PILOTE • ÉTAPE {wizardStep}/2
                </span>
                <h2 className="font-display font-extrabold text-xl text-white">
                  {wizardStep === 1 ? 'Identité & Style de Pilotage' : 'Catégorie & Écurie de Départ'}
                </h2>
              </div>
              <button
                onClick={() => {
                  if (wizardStep === 2) setWizardStep(1);
                  else setSelectedMode(null);
                }}
                className="flex items-center gap-1 text-xs text-slate-300 hover:text-white px-3 py-1.5 rounded-lg bg-slate-800 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" /> {wizardStep === 2 ? 'Étape 1' : 'Accueil'}
              </button>
            </div>

            {wizardStep === 1 ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Prénom</label>
                    <input
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full bg-[#090B10] border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#E10600]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Nom</label>
                    <input
                      value={lastName}
                      onChange={(e) => {
                        setLastName(e.target.value);
                        if (e.target.value.length >= 3) {
                          setCode(e.target.value.slice(0, 3).toUpperCase());
                        }
                      }}
                      className="w-full bg-[#090B10] border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#E10600]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Code</label>
                    <input
                      maxLength={3}
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      className="w-full bg-[#090B10] border border-slate-700 rounded-xl px-3 py-2.5 text-sm font-mono-num uppercase text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">N°</label>
                    <input
                      type="number"
                      min={2}
                      max={99}
                      value={number}
                      onChange={(e) => setNumber(Number(e.target.value))}
                      className="w-full bg-[#090B10] border border-slate-700 rounded-xl px-3 py-2.5 text-sm font-mono-num text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Pays</label>
                    <select
                      value={natIdx}
                      onChange={(e) => setNatIdx(Number(e.target.value))}
                      className="w-full bg-[#090B10] border border-slate-700 rounded-xl px-2.5 py-2.5 text-sm text-white"
                    >
                      {NATIONALITIES.map((n, i) => (
                        <option key={n.name} value={i}>
                          {n.flag} {n.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-2">Profil de Pilotage</label>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {(Object.keys(ARCHETYPE_PRESETS) as DriverArchetype[]).map((key) => {
                      const preset = ARCHETYPE_PRESETS[key];
                      const active = archetype === key;
                      return (
                        <button
                          key={key}
                          onClick={() => setArchetype(key)}
                          className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                            active
                              ? 'bg-[#E10600]/15 border-[#E10600] text-white'
                              : 'bg-[#0B0E15] border-slate-800 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs">{preset.label}</span>
                            <span className="font-mono-num text-[11px] text-amber-400 font-bold">
                              POT {preset.potential}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">{preset.tagline}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  onClick={() => setWizardStep(2)}
                  className="w-full py-3.5 rounded-xl bg-[#E10600] hover:bg-red-600 text-white font-display font-bold uppercase tracking-wider text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  Continuer : Choisir ma Catégorie <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  {(['F3', 'F2', 'F1'] as SeriesCategory[]).map((cat) => {
                    const meta = CATEGORY_META[cat];
                    const active = startCategory === cat;
                    return (
                      <button
                        key={cat}
                        onClick={() => handleCategoryChange(cat)}
                        className={`p-3 rounded-xl border text-center cursor-pointer ${
                          active
                            ? 'bg-[#E10600]/15 border-[#E10600] text-white'
                            : 'bg-[#0B0E15] border-slate-800 text-slate-400'
                        }`}
                      >
                        <div className="font-display font-black text-base">{meta.shortName}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {cat === 'F3' ? '6 GP' : cat === 'F2' ? '8 GP' : `${seasonLength} GP`}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid sm:grid-cols-2 gap-2 max-h-[260px] overflow-y-auto pr-1">
                  {activeCategoryTeams.map((team) => {
                    const active = chosenDriverTeam.id === team.id;
                    return (
                      <button
                        key={team.id}
                        onClick={() => {
                          setDriverTeamId(team.id);
                          setSelectedTeammateId('');
                        }}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-slate-800/90 border-white text-white'
                            : 'bg-[#0B0E15] border-slate-800 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-1.5 h-6 rounded-full shrink-0" style={{ backgroundColor: team.color }} />
                            <div className="truncate">
                              <div className="font-bold text-xs truncate flex items-center gap-1.5">
                                <CountryFlag code={team.flag} size="xs" /> {team.shortName}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">{team.engineSupplier}</div>
                            </div>
                          </div>
                          <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                            {getCarOverall(team.car)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Teammate Picker: quick-select team drivers OR any grid/free-agent driver */}
                <div className="bg-[#0B0E15] rounded-xl p-3 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-bold text-slate-200 uppercase text-[10px] tracking-wider font-mono-num">
                      🤝 Choisir ton Coéquipier
                    </span>
                    {effectiveTeammate && (
                      <span className="text-[11px] font-mono-num text-amber-400 font-bold truncate">
                        {effectiveTeammate.firstName} {effectiveTeammate.lastName} • OVR{' '}
                        {getDriverOverall(effectiveTeammate.stats)}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {chosenTeamDrivers.map((drv) => {
                      const active = effectiveTeammate?.id === drv.id;
                      return (
                        <button
                          key={drv.id}
                          type="button"
                          onClick={() => setSelectedTeammateId(drv.id)}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer min-w-0 ${
                            active
                              ? 'bg-[#E10600]/15 border-[#E10600] text-white'
                              : 'bg-[#11151E] border-slate-800 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="font-bold text-xs truncate flex items-center gap-1.5 min-w-0">
                              <CountryFlag code={drv.flag} size="xs" />
                              <span className="truncate">
                                {drv.firstName} {drv.lastName}
                              </span>
                            </span>
                            <span className="font-mono-num text-[10px] font-bold text-amber-400 shrink-0">
                              {getDriverOverall(drv.stats)}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5 font-mono-num">
                            Baquet #{drv.seat ?? 1} • {chosenDriverTeam.shortName}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <select
                    value={
                      effectiveTeammate && effectiveTeammate.teamId !== chosenDriverTeam.id
                        ? effectiveTeammate.id
                        : ''
                    }
                    onChange={(e) => setSelectedTeammateId(e.target.value)}
                    className="w-full bg-[#11151E] border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-[#E10600]"
                  >
                    <option value="">
                      Ou choisir un autre pilote de la grille / agent libre...
                    </option>
                    {otherCategoryDrivers.map((drv) => {
                      const dTeam = drv.teamId
                        ? activeCategoryTeams.find((t) => t.id === drv.teamId)?.shortName ?? 'Écurie'
                        : 'Agent libre';
                      return (
                        <option key={drv.id} value={drv.id}>
                          {drv.firstName} {drv.lastName} — {dTeam} • OVR {getDriverOverall(drv.stats)}
                        </option>
                      );
                    })}
                  </select>

                  {effectiveTeammate &&
                    effectiveTeammate.teamId &&
                    effectiveTeammate.teamId !== chosenDriverTeam.id && (
                      <div className="text-[10px] font-mono-num text-sky-300">
                        🔄 Échange automatique avec l’autre écurie pour garder une grille complète
                      </div>
                    )}
                </div>

                {startCategory === 'F1' && (
                  <div className="flex items-center justify-between bg-[#0B0E15] border border-slate-800 rounded-xl px-3.5 py-2 text-xs">
                    <span className="text-slate-400">Durée Saison :</span>
                    <div className="flex gap-1.5 font-mono-num">
                      {([10, 16, 24] as const).map((len) => (
                        <button
                          key={len}
                          onClick={() => setSeasonLength(len)}
                          className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                            seasonLength === len ? 'bg-[#E10600] text-white' : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {len} GP
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  onClick={() =>
                    onStartDriverCareer({
                      firstName,
                      lastName,
                      code,
                      number,
                      nationality: NATIONALITIES[natIdx].name,
                      flag: NATIONALITIES[natIdx].flag,
                      archetype,
                      category: startCategory,
                      teamId: chosenDriverTeam.id,
                      teammateDriverId: effectiveTeammate?.id,
                      seasonLength,
                      saveSlotId: targetSlot,
                      aiDifficulty,
                      chaosMode,
                    })
                  }
                  className="w-full py-3.5 rounded-xl bg-[#E10600] hover:bg-red-600 text-white font-display font-bold uppercase tracking-wider text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-red-900/30"
                >
                  <Flag className="w-4 h-4" /> Démarrer en {startCategory} ({chosenDriverTeam.shortName})
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Clean 2-Step Manager Wizard */
          <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3.5">
              <div>
                <span className="text-[10px] font-mono-num text-sky-400 uppercase font-bold">
                  CARRIÈRE MANAGER • ÉTAPE {wizardStep}/2
                </span>
                <h2 className="font-display font-extrabold text-xl text-white">
                  {wizardStep === 1 ? 'Team Principal & Format' : managerSubMode === 'OFFICIAL' ? 'Choisir une Écurie 2026' : 'Fonder la 12e Écurie (My Team)'}
                </h2>
              </div>
              <button
                onClick={() => {
                  if (wizardStep === 2) setWizardStep(1);
                  else setSelectedMode(null);
                }}
                className="flex items-center gap-1 text-xs text-slate-300 hover:text-white px-3 py-1.5 rounded-lg bg-slate-800 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" /> {wizardStep === 2 ? 'Étape 1' : 'Accueil'}
              </button>
            </div>

            {wizardStep === 1 ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Nom du Team Principal</label>
                  <input
                    value={managerName}
                    onChange={(e) => setManagerName(e.target.value)}
                    className="w-full bg-[#090B10] border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Format de Projet</label>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    <button
                      onClick={() => setManagerSubMode('OFFICIAL')}
                      className={`p-3.5 rounded-xl border text-left cursor-pointer ${
                        managerSubMode === 'OFFICIAL'
                          ? 'bg-sky-500/15 border-sky-400 text-white'
                          : 'bg-[#090B10] border-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="font-bold text-sm">Écurie Officielle 2026</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Prends les commandes d’une des 11 équipes officielles F1.
                      </div>
                    </button>
                    <button
                      onClick={() => setManagerSubMode('MY_TEAM')}
                      className={`p-3.5 rounded-xl border text-left cursor-pointer ${
                        managerSubMode === 'MY_TEAM'
                          ? 'bg-[#E10600]/15 border-[#E10600] text-white'
                          : 'bg-[#090B10] border-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="font-bold text-sm flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-[#E10600]" /> Créer ma 12e Écurie
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Grille étendue à 24 voitures : choisis moteur, livrée et tes 2 pilotes.
                      </div>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between bg-[#090B10] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs">
                  <span className="text-slate-400 font-semibold">Durée de Saison F1 :</span>
                  <div className="flex gap-1.5 font-mono-num">
                    {([10, 16, 24] as const).map((len) => (
                      <button
                        key={len}
                        onClick={() => setSeasonLength(len)}
                        className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                          seasonLength === len ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {len} GP
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => setWizardStep(2)}
                  className="w-full py-3.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-extrabold uppercase tracking-wider text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  Continuer <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ) : managerSubMode === 'OFFICIAL' ? (
              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 grid sm:grid-cols-2 gap-2.5">
                  {f1Teams.map((team) => {
                    const active = managerTeamId === team.id;
                    return (
                      <button
                        key={team.id}
                        onClick={() => setManagerTeamId(team.id)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-slate-800/90 border-sky-400 text-white'
                            : 'bg-[#0B0E15] border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2 h-6 rounded-full"
                              style={{ backgroundColor: team.color }}
                            />
                            <div>
                              <div className="font-bold text-xs flex items-center gap-1.5">
                                <CountryFlag code={team.flag} size="xs" /> {team.shortName}
                              </div>
                              <div className="text-[10px] text-slate-400">Moteur {team.engineSupplier}</div>
                            </div>
                          </div>
                          <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                            CAR {getCarOverall(team.car)}
                          </span>
                        </div>
                        <div className="flex justify-between text-[11px] font-mono-num text-slate-400 pt-1 border-t border-slate-800/70">
                          <span>Budget ${team.budget.toFixed(0)}M</span>
                          <span>ATR {team.windTunnelHours}h</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="lg:col-span-5 bg-[#0B0E15] border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3.5">
                    <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
                      <span
                        className="w-2.5 h-12 rounded-full"
                        style={{ backgroundColor: chosenManagerTeam.color }}
                      />
                      <div>
                        <h3 className="font-display font-extrabold text-xl text-white">
                          {chosenManagerTeam.name}
                        </h3>
                        <p className="text-xs text-amber-300">{chosenManagerTeam.objective.label}</p>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      {chosenManagerDrivers.map((d) => (
                        <div
                          key={d.id}
                          className="flex items-center justify-between text-xs bg-[#11151E] px-3 py-2 rounded-lg border border-slate-800"
                        >
                          <span className="text-slate-200 font-semibold flex items-center gap-1.5">
                            <CountryFlag code={d.flag} size="xs" /> {d.firstName} {d.lastName}
                          </span>
                          <span className="font-mono-num text-amber-400 font-bold">
                            OVR {getDriverOverall(d.stats)} • ${d.salary}M
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() =>
                      onStartManagerCareer({
                        managerName,
                        teamId: managerTeamId,
                        seasonLength,
                        saveSlotId: targetSlot,
                        aiDifficulty,
                        chaosMode,
                      })
                    }
                    className="w-full py-3.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-extrabold uppercase tracking-wider text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Briefcase className="w-4 h-4" /> Prendre la direction de {chosenManagerTeam.shortName}
                  </button>
                </div>
              </div>
            ) : (
              /* MY TEAM (11th Team) BUILDER */
              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-4">
                  <div className="grid sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs text-slate-400 mb-1">Nom Officiel de la 12e Écurie</label>
                      <input
                        value={mtName}
                        onChange={(e) => setMtName(e.target.value)}
                        className="w-full bg-[#090B10] border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Nom Court</label>
                      <input
                        value={mtShort}
                        onChange={(e) => setMtShort(e.target.value)}
                        className="w-full bg-[#090B10] border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">Couleur Livrée</label>
                      <div className="flex items-center gap-2 flex-wrap">
                        {LIVERY_SWATCHES.map((col) => (
                          <button
                            key={col}
                            onClick={() => setMtColor(col)}
                            className={`w-7 h-7 rounded-lg border-2 cursor-pointer ${
                              mtColor === col ? 'border-white scale-110' : 'border-transparent'
                            }`}
                            style={{ backgroundColor: col }}
                          />
                        ))}
                        <input
                          type="color"
                          value={mtColor}
                          onChange={(e) => setMtColor(e.target.value)}
                          className="w-8 h-7 bg-transparent cursor-pointer"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1.5">Licence / Pays</label>
                      <select
                        value={mtNatIdx}
                        onChange={(e) => setMtNatIdx(Number(e.target.value))}
                        className="w-full bg-[#090B10] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                      >
                        {NATIONALITIES.map((n, i) => (
                          <option key={n.name} value={i}>
                            {n.flag} {n.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Engine Supplier Picker */}
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">Contrat Motoriste (Power Unit)</label>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {MY_TEAM_ENGINE_SUPPLIERS.map((eng) => {
                        const active = mtEngine === eng.id;
                        return (
                          <button
                            key={eng.id}
                            onClick={() => setMtEngine(eng.id)}
                            className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                              active
                                ? 'bg-slate-800 border-white text-white'
                                : 'bg-[#0B0E15] border-slate-800 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex justify-between items-center text-xs font-bold">
                              <span>{eng.name}</span>
                              <span className="font-mono-num text-amber-300">${eng.annualFee}M</span>
                            </div>
                            <div className="text-[10px] font-mono-num text-slate-400 mt-0.5">
                              PU {eng.powerUnit} • Fiab {eng.reliability} — {eng.tagline}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right: Starting Drivers + Live Preview + Real Financial Breakdown */}
                {(() => {
                  const engObj =
                    MY_TEAM_ENGINE_SUPPLIERS.find((e) => e.id === mtEngine) ??
                    MY_TEAM_ENGINE_SUPPLIERS[0];
                  const resolvedD1 = freeAgents.find((d) => d.id === mtDriver1) ?? freeAgents[0];
                  const resolvedD2 =
                    freeAgents.find((d) => d.id === mtDriver2 && d.id !== resolvedD1?.id) ??
                    freeAgents.find((d) => d.id !== resolvedD1?.id) ??
                    freeAgents[1];
                  const initialFunding = 55.0;
                  const engineUpfront = +(engObj.annualFee * 0.65).toFixed(2);
                  const d1Upfront = +((resolvedD1?.salary ?? 2.0) * 0.65).toFixed(2);
                  const d2Upfront = +((resolvedD2?.salary ?? 2.0) * 0.65).toFixed(2);
                  const staffLaunchFee = 5.0;
                  const netStartBudget = +(
                    initialFunding -
                    engineUpfront -
                    d1Upfront -
                    d2Upfront -
                    staffLaunchFee
                  ).toFixed(1);
                  const totalAnnualPayroll = +(
                    (resolvedD1?.salary ?? 0) +
                    (resolvedD2?.salary ?? 0) +
                    6.9
                  ).toFixed(1);

                  return (
                    <div className="lg:col-span-5 bg-[#0B0E15] border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
                      <div className="space-y-4">
                        <div
                          className="rounded-xl p-4 border relative overflow-hidden"
                          style={{
                            borderColor: mtColor,
                            background: `linear-gradient(135deg, ${mtColor}28 0%, #090B10 75%)`,
                          }}
                        >
                          <div className="text-[10px] font-mono-num uppercase text-slate-300">
                            12E ÉCURIE F1 • GRILLE 24 VOITURES • 116H ATR
                          </div>
                          <div className="font-display font-black text-2xl text-white mt-0.5 flex items-center gap-2">
                            <CountryFlag code={NATIONALITIES[mtNatIdx].flag} size="md" /> {mtName || 'Apex Racing F1'}
                          </div>
                          <div className="text-xs text-slate-300 mt-1">
                            Moteur <strong>{engObj.name}</strong> (PU {engObj.powerUnit} / Fiab {engObj.reliability})
                          </div>
                        </div>

                        <div className="space-y-2.5">
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">
                              Pilote Titulaire #1 (Salaire déduit du budget)
                            </label>
                            <select
                              value={mtDriver1}
                              onChange={(e) => {
                                const next1 = e.target.value;
                                setMtDriver1(next1);
                                if (next1 === mtDriver2) {
                                  const alt = freeAgents.find((d) => d.id !== next1);
                                  if (alt) setMtDriver2(alt.id);
                                }
                              }}
                              className="w-full bg-[#11151E] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                            >
                              {freeAgents.map((d) => (
                                <option key={d.id} value={d.id}>
                                  {d.firstName} {d.lastName} — OVR {getDriverOverall(d.stats)} (POT {d.potential}) • ${d.salary.toFixed(1)}M/an
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">
                              Pilote Titulaire #2 (Salaire déduit du budget)
                            </label>
                            <select
                              value={mtDriver2}
                              onChange={(e) => setMtDriver2(e.target.value)}
                              className="w-full bg-[#11151E] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                            >
                              {freeAgents
                                .filter((d) => d.id !== mtDriver1)
                                .map((d) => (
                                  <option key={d.id} value={d.id}>
                                    {d.firstName} {d.lastName} — OVR {getDriverOverall(d.stats)} (POT {d.potential}) • ${d.salary.toFixed(1)}M/an
                                  </option>
                                ))}
                            </select>
                          </div>
                        </div>

                        {/* Bilan Financier de Fondation */}
                        <div className="bg-[#11151E] border border-slate-800 rounded-xl p-3 space-y-1.5 text-[11px] font-mono-num">
                          <div className="text-[10px] uppercase text-slate-400 font-bold mb-1">
                            💼 Bilan Financier de Fondation (Déduit Jour 1)
                          </div>
                          <div className="flex justify-between text-slate-300">
                            <span>Dotation Investisseurs Initiale</span>
                            <span className="text-emerald-400 font-bold">+${initialFunding.toFixed(1)}M</span>
                          </div>
                          <div className="flex justify-between text-slate-400">
                            <span>Acompte Moteur ({engObj.id}, 65%)</span>
                            <span className="text-rose-400">-${engineUpfront.toFixed(2)}M</span>
                          </div>
                          <div className="flex justify-between text-slate-400">
                            <span>Salaires {resolvedD1?.code} + {resolvedD2?.code} (65% signature)</span>
                            <span className="text-rose-400">-${(d1Upfront + d2Upfront).toFixed(2)}M</span>
                          </div>
                          <div className="flex justify-between text-slate-400">
                            <span>Licence FIA & Staff Usine</span>
                            <span className="text-rose-400">-${staffLaunchFee.toFixed(1)}M</span>
                          </div>
                          <div className="flex justify-between pt-1.5 border-t border-slate-800 text-xs font-black">
                            <span className="text-white">TRÉSORERIE NETTE DÉPART</span>
                            <span
                              className={
                                netStartBudget >= 30
                                  ? 'text-emerald-400'
                                  : netStartBudget >= 20
                                  ? 'text-amber-300'
                                  : 'text-rose-400'
                              }
                            >
                              ${netStartBudget.toFixed(1)}M
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500">
                            Masse salariale annuelle estimée (Pilotes + Staff) : ${totalAnnualPayroll}M/an
                          </div>
                        </div>
                      </div>

                      <button
                        disabled={netStartBudget < 5}
                        onClick={() =>
                          onStartManagerCareer({
                            managerName,
                            teamId: 'myteam-custom',
                            seasonLength,
                            saveSlotId: targetSlot,
                            aiDifficulty,
                            chaosMode,
                            myTeam: {
                              name: mtName,
                              shortName: mtShort,
                              color: mtColor,
                              secondaryColor: '#0F172A',
                              country: NATIONALITIES[mtNatIdx].name,
                              flag: NATIONALITIES[mtNatIdx].flag,
                              engineSupplierId: mtEngine,
                              driver1Id: resolvedD1?.id ?? mtDriver1,
                              driver2Id: resolvedD2?.id ?? mtDriver2,
                            },
                          })
                        }
                        className="w-full py-3.5 rounded-xl bg-[#E10600] hover:bg-red-600 disabled:bg-slate-800 disabled:text-slate-500 text-white font-display font-black uppercase tracking-wider text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-red-900/40"
                      >
                        <Sparkles className="w-4 h-4" /> Fonder {mtShort || 'Mon Écurie'} (${netStartBudget.toFixed(1)}M)
                      </button>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal: Installer l'application (PWA + APK Android) */}
      {showInstallModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3.5"
          onClick={() => setShowInstallModal(false)}
        >
          <div
            className="w-full max-w-lg bg-[#11151E] border border-emerald-500/40 rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xl animate-modal-pop max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-300">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display italic font-black text-lg text-white leading-tight">
                    Installer APEX F1
                  </h3>
                  <div className="text-[11px] font-mono-num text-emerald-300">
                    Version 1.6.0 • Web/PWA & Android APK
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowInstallModal(false)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isStandalone ? (
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 p-3 text-xs text-emerald-200 font-semibold">
                ✅ Application déjà installée et lancée en mode autonome !
              </div>
            ) : deferredPrompt ? (
              <button
                onClick={handleNativeInstall}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-display font-black uppercase tracking-wider text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-950/60"
              >
                <Download className="w-4 h-4" /> Installer en 1 clic (PWA)
              </button>
            ) : null}

            {installDoneMsg && (
              <div className="rounded-xl bg-sky-500/15 border border-sky-400/40 p-2.5 text-xs text-sky-200">
                {installDoneMsg}
              </div>
            )}

            <div className="space-y-3 text-xs text-slate-300">
              <div className="bg-[#090B10] border border-slate-800 rounded-xl p-3 space-y-1.5">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <span>🌐</span> Application Web (PWA) — PC, Android & iPhone
                </div>
                <ul className="space-y-1 text-[11px] text-slate-400 list-disc pl-4">
                  <li>
                    <strong className="text-slate-200">Android (Chrome) :</strong> menu <span className="font-mono-num text-white">⋮</span> → <em>Installer l&apos;application</em> ou <em>Ajouter à l&apos;écran d&apos;accueil</em>.
                  </li>
                  <li>
                    <strong className="text-slate-200">PC (Chrome / Edge) :</strong> icône <span className="font-mono-num text-white">⊕</span> à droite de la barre d&apos;adresse → <em>Installer</em>.
                  </li>
                  <li>
                    <strong className="text-slate-200">iPhone / iPad (Safari) :</strong> bouton <em>Partager</em> → <em>Sur l&apos;écran d&apos;accueil</em>.
                  </li>
                </ul>
              </div>

              <div className="bg-[#090B10] border border-slate-800 rounded-xl p-3 space-y-2">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <span>🤖</span> APK Android Signé (v1.6.0 Release)
                </div>
                <div className="rounded-lg bg-amber-500/15 border border-amber-400/40 p-2 text-[11px] text-amber-200 leading-relaxed space-y-1">
                  <div>
                    <strong>Identifiant unique (<code className="text-amber-100">com.apexf1.simulator</code>)</strong> + clé Release permanente (2024–2053) : toutes les futures mises à jour s&apos;installent directement par-dessus.
                  </div>
                  <div>
                    Si vous venez d&apos;une ancienne version <em>debug</em> (avant v1.5.1), exportez votre sauvegarde JSON depuis le Hub, désinstallez l&apos;ancienne appli (sans cocher <em>Conserver les données</em>), puis installez <code className="text-amber-100">apex-f1-sim-2026.apk</code>. Si Samsung (<em>Bloqueur auto</em>) ou <em>Play Protect</em> avertit, touchez <strong>Plus de détails → Installer quand même</strong>.
                  </div>
                </div>
                <p className="text-[11px] text-slate-400">
                  Téléchargez <code className="text-slate-200">apex-f1-sim-2026.apk</code> depuis les Releases GitHub, autorisez <em>Sources inconnues</em> si Android le demande, puis ouvrez le fichier.
                </p>
                <a
                  href="https://github.com/A13xi534/Apex-F1/releases"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E10600] hover:bg-red-600 text-white font-bold text-[11px]"
                >
                  <Download className="w-3.5 h-3.5" /> Ouvrir les Releases GitHub
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Guide Rapide & Raccourcis */}
      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3.5"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-lg bg-[#11151E] border border-sky-500/40 rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xl animate-modal-pop max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center text-sky-300">
                  <HelpCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display italic font-black text-lg text-white leading-tight">
                    Guide Rapide APEX F1
                  </h3>
                  <div className="text-[11px] font-mono-num text-sky-300">
                    Raccourcis PC, Contrôles Mobile & Sauvegardes
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-300">
              <div className="bg-[#090B10] border border-slate-800 rounded-xl p-3 space-y-2">
                <div className="font-bold text-white">⌨️ Raccourcis Clavier (PC)</div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <div className="flex items-center justify-between bg-[#11151E] px-2 py-1.5 rounded border border-slate-800">
                    <span className="text-slate-400">Play / Pause GP</span>
                    <kbd className="font-mono-num font-bold text-sky-300">Espace</kbd>
                  </div>
                  <div className="flex items-center justify-between bg-[#11151E] px-2 py-1.5 rounded border border-slate-800">
                    <span className="text-slate-400">Vitesse course</span>
                    <kbd className="font-mono-num font-bold text-sky-300">1 / 2 / 3</kbd>
                  </div>
                  <div className="flex items-center justify-between bg-[#11151E] px-2 py-1.5 rounded border border-slate-800">
                    <span className="text-slate-400">Fermer menu</span>
                    <kbd className="font-mono-num font-bold text-sky-300">Échap</kbd>
                  </div>
                  <div className="flex items-center justify-between bg-[#11151E] px-2 py-1.5 rounded border border-slate-800">
                    <span className="text-slate-400">Aller au GP</span>
                    <kbd className="font-mono-num font-bold text-sky-300">Alt + G</kbd>
                  </div>
                </div>
              </div>

              <div className="bg-[#090B10] border border-slate-800 rounded-xl p-3 space-y-1.5">
                <div className="font-bold text-white">📱 Contrôles Android / Tactile</div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Boutons agrandis en course (<span className="text-slate-200">Pit</span>, <span className="text-slate-200">Auto</span>, vitesses <span className="text-slate-200">1x–15x</span>) sans débordement latéral. Mini-jeux entièrement adaptés à l&apos;écran mobile avec boutons tactiles dédiés.
                </p>
              </div>

              <div className="bg-[#090B10] border border-slate-800 rounded-xl p-3 space-y-1.5">
                <div className="font-bold text-white">🏎️ Pilote vs 💼 Manager</div>
                <ul className="space-y-1 text-[11px] text-slate-400 list-disc pl-4">
                  <li><strong className="text-red-300">Pilote :</strong> réglage setup avec votre ingénieur, mini-jeux de pilotage, Studio Casque, choix du coéquipier et vie personnelle complète.</li>
                  <li><strong className="text-sky-300">Manager :</strong> tactiques indépendantes pour vos 2 pilotes (#1/#2), Studio Livrée, moteur, recrutement et Vie Manager & VIP.</li>
                </ul>
              </div>

              <div className="bg-[#090B10] border border-slate-800 rounded-xl p-3 space-y-1.5">
                <div className="font-bold text-white">💾 Sauvegarde Auto & Transfert PC ↔ Android</div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Votre carrière est sauvegardée automatiquement après chaque Grand Prix. Dans la barre latérale du Hub, utilisez <strong className="text-slate-200">Exporter JSON</strong> et <strong className="text-slate-200">Importer JSON</strong> pour transférer votre progression entre votre PC et votre téléphone.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
