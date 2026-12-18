import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Briefcase,
  ChevronRight,
  Flag,
  Gauge,
  Newspaper,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
  User,
  Wrench,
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
  const [showAllSlots, setShowAllSlots] = useState(false);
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
  const chosenDriverTeammate = activeCategoryDrivers.find(
    (d) => d.teamId === chosenDriverTeam.id && d.seat === 1
  );

  const chosenManagerTeam = f1Teams.find((t) => t.id === managerTeamId) ?? f1Teams[1];
  const chosenManagerDrivers = f1Drivers.filter((d) => d.teamId === managerTeamId);

  const handleCategoryChange = (cat: SeriesCategory) => {
    setStartCategory(cat);
    const list = cat === 'F1' ? f1Teams : cat === 'F2' ? f2Pool.teams : f3Pool.teams;
    setDriverTeamId(list[1]?.id ?? list[0].id);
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
          <div className="f1-racing-stripe h-1 w-full absolute top-0 left-0 right-0" />
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono-num font-black uppercase tracking-widest f1-glow-btn-red text-white rounded">
                  ● SAISON F1 2026
                </span>
                <span className="hidden sm:inline text-[10px] font-mono-num text-slate-400 uppercase tracking-widest">
                  Carrière & Télémétrie
                </span>
              </div>
              <h1 className="font-display italic font-black text-3xl sm:text-5xl tracking-tight text-white leading-none drop-shadow-[0_2px_18px_rgba(225,6,0,0.35)]">
                APEX <span className="text-[#FF2A1F]">F1</span>
              </h1>
            </div>

            <button
              onClick={() => setShowOptionsDrawer((o) => !o)}
              className={`px-3 py-2 rounded-xl border text-xs font-mono-num flex items-center gap-1.5 cursor-pointer transition-all ${
                showOptionsDrawer
                  ? 'bg-slate-800 border-sky-400/60 text-white'
                  : 'bg-[#0B0E16]/80 hover:bg-[#171D2A] border-slate-700/80 text-slate-200'
              }`}
            >
              <span>⚙️</span>
              <span>Options</span>
              <span className="hidden sm:inline text-slate-400">
                ({aiDifficulty === 'STANDARD' ? 'Std' : aiDifficulty === 'PRO' ? 'Pro' : 'Lég.'} • S{targetSlot.slice(-1)})
              </span>
            </button>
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
                <div className="flex items-center justify-between mb-3">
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
                <div className="flex items-center justify-between mb-3">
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
                        onClick={() => setDriverTeamId(team.id)}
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

                {chosenDriverTeammate && (
                  <div className="text-xs bg-[#0B0E15] rounded-xl px-3.5 py-2.5 border border-slate-800 flex items-center justify-between">
                    <span className="text-slate-400">
                      Coéquipier : <strong className="text-white">{chosenDriverTeammate.firstName} {chosenDriverTeammate.lastName}</strong>
                    </span>
                    <span className="font-mono-num font-bold text-amber-400">
                      OVR {getDriverOverall(chosenDriverTeammate.stats)}
                    </span>
                  </div>
                )}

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
    </div>
  );
};
