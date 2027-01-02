import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronRight,
  Gauge,
  Headphones,
  Lock,
  MessageSquare,
  Sliders,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import { formatLapTime, TIRE_SPECS } from '../data/constants';
import { evaluateSetup } from '../engine/practiceQualiEngine';
import {
  CareerMode,
  CarSetup,
  Circuit,
  Driver,
  PracticeFeedback,
  Team,
  TireAllocation,
} from '../types/f1';
import { CountryFlag } from './CountryFlag';
import { TrackMap2D } from './TrackMap2D';

interface PracticeViewProps {
  mode?: CareerMode;
  teamDrivers?: Driver[];
  circuit: Circuit;
  team: Team;
  driver: Driver;
  setup: CarSetup;
  feedback: PracticeFeedback | null;
  tireAllocation?: TireAllocation;
  engineerRelation: number;
  onChangeSetup: (next: CarSetup) => void;
  onRunPracticeSession: (nextFeedback: PracticeFeedback) => void;
  onAdjustEngineerRelation: (delta: number) => void;
  onProceedNext: () => void;
  onBackToHub: () => void;
}

const SLIDERS: {
  key: keyof CarSetup;
  hintKey: keyof Pick<
    PracticeFeedback,
    'frontWingHint' | 'rearWingHint' | 'suspensionHint' | 'rideHeightHint' | 'brakeBiasHint'
  >;
  label: string;
  min: number;
  max: number;
  leftLabel: string;
  rightLabel: string;
  unit: string;
}[] = [
  { key: 'frontWing', hintKey: 'frontWingHint', label: 'Aileron Avant', min: 10, max: 100, leftLabel: 'V. Pointe', rightLabel: 'Train Avant', unit: '' },
  { key: 'rearWing', hintKey: 'rearWingHint', label: 'Aileron Arrière', min: 10, max: 100, leftLabel: 'Faible Traînée', rightLabel: 'Max Appui', unit: '' },
  { key: 'suspension', hintKey: 'suspensionHint', label: 'Rigidité Suspensions', min: 20, max: 95, leftLabel: 'Souple / Vibreurs', rightLabel: 'Rigide / Rapide', unit: '' },
  { key: 'rideHeight', hintKey: 'rideHeightHint', label: 'Hauteur de Caisse', min: 25, max: 75, leftLabel: 'Bas (Effet Sol)', rightLabel: 'Haut (Bosses)', unit: 'mm' },
  { key: 'brakeBias', hintKey: 'brakeBiasHint', label: 'Répartition Freinage', min: 50, max: 65, leftLabel: 'Arrière (50%)', rightLabel: 'Avant (65%)', unit: '%' },
];

export const PracticeView: React.FC<PracticeViewProps> = ({
  mode = 'driver',
  teamDrivers,
  circuit,
  team,
  driver,
  setup,
  feedback,
  tireAllocation,
  engineerRelation,
  onChangeSetup,
  onRunPracticeSession,
  onAdjustEngineerRelation,
  onProceedNext,
  onBackToHub,
}) => {
  const maxSessions = circuit.hasSprint ? 1 : 3;
  const sessionsDone = feedback?.sessionsCompleted ?? 0;
  const [dialogueUsedForRun, setDialogueUsedForRun] = useState<number>(0);
  const [engineerNote, setEngineerNote] = useState<string | null>(null);
  const [mgrPrograms, setMgrPrograms] = useState<[string, string]>(['Corrélation Aéro', 'Long Relais Pneus']);
  const [mgrAeroBias, setMgrAeroBias] = useState<'CORNERS' | 'BALANCED' | 'TOPSPEED'>('BALANCED');

  const engineer = team.staff.raceEngineer ?? {
    name: `Ingénieur ${team.shortName}`,
    nickname: 'Ingénieur',
    rating: 85,
  };

  // Show green optimal bracket on sliders once EL1 is completed AND engineerRelation >= 70 (tighter when >= 85!)
  const showGreenZones = sessionsDone >= 1 && engineerRelation >= 68;
  const greenBandHalfWidth = engineerRelation >= 88 ? 4 : engineerRelation >= 78 ? 7 : 11;

  // Live 4 Car Balance Indicators computed directly from sliders!
  const balanceTelemetry = useMemo(() => {
    // 1. Oversteer / Understeer balance (-50 oversteer .. 0 neutral .. +50 understeer)
    const aeroBias = setup.rearWing - setup.frontWing + (setup.brakeBias - 57) * 2.2;
    const balancePct = Math.max(5, Math.min(95, 50 + aeroBias * 1.4));
    const balanceLabel =
      Math.abs(aeroBias) <= 6 ? 'Neutre (Équilibré)' : aeroBias > 6 ? 'Sous-vireur' : 'Survireur';

    // 2. Downforce vs Top Speed
    const avgWing = (setup.frontWing + setup.rearWing) / 2;
    const idealAvgWing = (circuit.idealSetup.frontWing + circuit.idealSetup.rearWing) / 2;
    const wingDiff = avgWing - idealAvgWing;
    const dfLabel =
      Math.abs(wingDiff) <= 8
        ? 'Adapté au tracé'
        : wingDiff > 8
        ? 'Trop chargé (Traînée)'
        : 'Trop déchargé (Glisse)';

    // 3. Tire Thermal Window (suspension stiffness vs track stress)
    const thermalDelta = setup.suspension - circuit.idealSetup.suspension;
    const thermalLabel =
      Math.abs(thermalDelta) <= 9
        ? 'Fenêtre Optimale'
        : thermalDelta > 9
        ? 'Risque Surchauffe'
        : 'Sous-température';

    // 4. Ground Effect / Porpoising
    const rhDelta = setup.rideHeight - circuit.idealSetup.rideHeight;
    const rhLabel =
      rhDelta < -9
        ? '⚠️ Marsouinage / Talonnage'
        : rhDelta > 9
        ? 'Perte Effet de Sol'
        : 'Appui Plancher Optimal';

    return { balancePct, balanceLabel, avgWing, dfLabel, thermalLabel, rhLabel, wingDiff, thermalDelta, rhDelta };
  }, [setup, circuit.idealSetup]);

  const handleRunStint = () => {
    const next = evaluateSetup(setup, circuit, team, driver, Math.min(maxSessions, sessionsDone + 1));
    onRunPracticeSession(next);
    setEngineerNote(
      `« Télémétrie EL${next.sessionsCompleted} analysée (${next.setupConfidence}%). Donne-moi ton ressenti au volant ci-dessous pour affiner ensemble ! »`
    );
  };

  const handleEngineerAssist = () => {
    const jitterScale = engineerRelation >= 85 ? 3 : 6;
    const jitter = () => Math.round((Math.random() - 0.5) * jitterScale * 2);
    const tuned: CarSetup = {
      frontWing: Math.max(10, Math.min(100, circuit.idealSetup.frontWing + jitter())),
      rearWing: Math.max(10, Math.min(100, circuit.idealSetup.rearWing + jitter())),
      suspension: Math.max(20, Math.min(95, circuit.idealSetup.suspension + jitter())),
      rideHeight: Math.max(25, Math.min(75, circuit.idealSetup.rideHeight + jitter())),
      brakeBias: Math.max(50, Math.min(65, circuit.idealSetup.brakeBias + Math.round((Math.random() - 0.5) * 2))),
    };
    onChangeSetup(tuned);
    const next = evaluateSetup(tuned, circuit, team, driver, Math.max(1, Math.min(maxSessions, sessionsDone + 1)));
    onRunPracticeSession(next);
    onAdjustEngineerRelation(1);
    setEngineerNote(`« Base simulateur chargée par ${engineer.nickname} — ${next.setupConfidence}% de confiance ! »`);
  };

  const handleEngineerDialogue = (choice: 'COLLAB' | 'TRUST' | 'PRESSURE') => {
    if (sessionsDone === 0 || dialogueUsedForRun >= sessionsDone) return;
    setDialogueUsedForRun(sessionsDone);

    const ideal = circuit.idealSetup;
    const nudge = (cur: number, target: number, factor: number, min: number, max: number) =>
      Math.max(min, Math.min(max, Math.round(cur + (target - cur) * factor)));

    if (choice === 'COLLAB') {
      // Nudge all sliders 55% closer + +4 engineer relation!
      const nextSetup: CarSetup = {
        frontWing: nudge(setup.frontWing, ideal.frontWing, 0.58, 10, 100),
        rearWing: nudge(setup.rearWing, ideal.rearWing, 0.58, 10, 100),
        suspension: nudge(setup.suspension, ideal.suspension, 0.55, 20, 95),
        rideHeight: nudge(setup.rideHeight, ideal.rideHeight, 0.55, 25, 75),
        brakeBias: nudge(setup.brakeBias, ideal.brakeBias, 0.65, 50, 65),
      };
      onChangeSetup(nextSetup);
      onAdjustEngineerRelation(4);
      setEngineerNote(
        `« Reçu 5/5 ! Ton retour précis confirme la télémétrie. On a corrigé les réglages ensemble (+4 Complicité). Lance le relais suivant pour valider ! »`
      );
    } else if (choice === 'TRUST') {
      const nextSetup: CarSetup = {
        frontWing: nudge(setup.frontWing, ideal.frontWing, 0.45, 10, 100),
        rearWing: nudge(setup.rearWing, ideal.rearWing, 0.45, 10, 100),
        suspension: nudge(setup.suspension, ideal.suspension, 0.45, 20, 95),
        rideHeight: nudge(setup.rideHeight, ideal.rideHeight, 0.45, 25, 75),
        brakeBias: nudge(setup.brakeBias, ideal.brakeBias, 0.5, 50, 65),
      };
      onChangeSetup(nextSetup);
      onAdjustEngineerRelation(5);
      setEngineerNote(
        `« Merci pour ta confiance ! J’ajuste la balance globale selon nos modèles CFD (+5 Complicité). »`
      );
    } else {
      const nextSetup: CarSetup = {
        frontWing: nudge(setup.frontWing, ideal.frontWing, 0.72, 10, 100),
        rearWing: nudge(setup.rearWing, ideal.rearWing, 0.72, 10, 100),
        suspension: nudge(setup.suspension, ideal.suspension, 0.4, 20, 95),
        rideHeight: nudge(setup.rideHeight, ideal.rideHeight, 0.4, 25, 75),
        brakeBias: nudge(setup.brakeBias, ideal.brakeBias, 0.5, 50, 65),
      };
      onChangeSetup(nextSetup);
      onAdjustEngineerRelation(-3);
      setEngineerNote(
        `« Compris, on change agressivement l’aéro maintenant… mais évite de crier à la radio (-3 Complicité). »`
      );
    }
  };

  const renderHint = (hint?: 'LOW' | 'OPTIMAL' | 'HIGH') => {
    if (!hint) return <span className="text-[11px] text-slate-500 font-mono-num">Non testé</span>;
    if (hint === 'OPTIMAL') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-mono-num font-bold text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded">
          <Check className="w-3 h-3" /> OPTIMAL
        </span>
      );
    }
    if (hint === 'LOW') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-mono-num font-bold text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded">
          <ArrowUp className="w-3 h-3" /> AUGMENTER
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-mono-num font-bold text-rose-400 bg-rose-500/15 px-2 py-0.5 rounded">
        <ArrowDown className="w-3 h-3" /> RÉDUIRE
      </span>
    );
  };

  const canDialogue = sessionsDone > 0 && dialogueUsedForRun < sessionsDone;

  const handleExpressPracticeToQuali = () => {
    if (mode === 'manager') {
      const wingShift = mgrAeroBias === 'CORNERS' ? 6 : mgrAeroBias === 'TOPSPEED' ? -6 : 0;
      const tdRating = team.staff.technicalDirector.rating;
      const simLevel = team.facilities.simulator;
      const noiseRange = Math.max(2, Math.round((100 - tdRating) * 0.22 + (5 - simLevel)));
      const offset = () => Math.round((Math.random() - 0.5) * noiseRange);
      const tuned: CarSetup = {
        frontWing: Math.max(10, Math.min(100, circuit.idealSetup.frontWing + wingShift + offset())),
        rearWing: Math.max(10, Math.min(100, circuit.idealSetup.rearWing + wingShift + offset())),
        suspension: Math.max(20, Math.min(95, circuit.idealSetup.suspension + offset())),
        rideHeight: Math.max(25, Math.min(75, circuit.idealSetup.rideHeight + offset())),
        brakeBias: circuit.idealSetup.brakeBias,
      };
      onChangeSetup(tuned);
      const next = evaluateSetup(tuned, circuit, team, driver, maxSessions);
      const boostedConf = Math.min(
        99,
        Math.max(next.setupConfidence, Math.round(82 + (tdRating - 75) * 0.45 + simLevel * 2))
      );
      onRunPracticeSession({ ...next, setupConfidence: boostedConf });
      onProceedNext();
      return;
    }

    const jitterScale = engineerRelation >= 85 ? 2 : 4;
    const jitter = () => Math.round((Math.random() - 0.5) * jitterScale * 2);
    const tuned: CarSetup = {
      frontWing: Math.max(10, Math.min(100, circuit.idealSetup.frontWing + jitter())),
      rearWing: Math.max(10, Math.min(100, circuit.idealSetup.rearWing + jitter())),
      suspension: Math.max(20, Math.min(95, circuit.idealSetup.suspension + jitter())),
      rideHeight: Math.max(25, Math.min(75, circuit.idealSetup.rideHeight + jitter())),
      brakeBias: Math.max(50, Math.min(65, circuit.idealSetup.brakeBias + Math.round((Math.random() - 0.5) * 2))),
    };
    onChangeSetup(tuned);
    const finalFb = evaluateSetup(tuned, circuit, team, driver, maxSessions);
    onRunPracticeSession(finalFb);
    onAdjustEngineerRelation(2);
    onProceedNext();
  };

  // === MANAGER TECHNICAL DIRECTOR PRACTICE VIEW ===
  if (mode === 'manager') {
    const lineUp = (teamDrivers && teamDrivers.length > 0 ? teamDrivers : [driver]).slice(0, 2);
    const tdRating = team.staff.technicalDirector.rating;
    const simLevel = team.facilities.simulator;

    const applyTeamOrientation = (bias: 'CORNERS' | 'BALANCED' | 'TOPSPEED') => {
      setMgrAeroBias(bias);
      const wingShift = bias === 'CORNERS' ? 6 : bias === 'TOPSPEED' ? -6 : 0;
      const noiseRange = Math.max(2, Math.round((100 - tdRating) * 0.25 + (5 - simLevel) * 1.2));
      const offset = () => Math.round((Math.random() - 0.5) * noiseRange);
      const nextSetup: CarSetup = {
        frontWing: Math.max(10, Math.min(100, circuit.idealSetup.frontWing + wingShift + offset())),
        rearWing: Math.max(10, Math.min(100, circuit.idealSetup.rearWing + wingShift + offset())),
        suspension: Math.max(20, Math.min(95, circuit.idealSetup.suspension + offset())),
        rideHeight: Math.max(25, Math.min(75, circuit.idealSetup.rideHeight + offset())),
        brakeBias: circuit.idealSetup.brakeBias,
      };
      onChangeSetup(nextSetup);
    };

    const runManagerPractice = () => {
      const next = evaluateSetup(setup, circuit, team, driver, Math.min(maxSessions, sessionsDone + 1));
      // Technical Director + Simulator boost final setup confidence automatically
      const boostedConf = Math.min(
        99,
        Math.max(next.setupConfidence, Math.round(78 + (tdRating - 75) * 0.45 + simLevel * 2 + sessionsDone * 3))
      );
      onRunPracticeSession({ ...next, setupConfidence: boostedConf });
    };

    const PROGRAMS = ['Corrélation Aéro', 'Simulation Qualifs', 'Long Relais Pneus', 'Collecte Data Usine'];

    return (
      <div className="min-h-screen bg-[#090B10] text-slate-100 p-3.5 sm:p-4 lg:p-6 safe-top safe-bottom">
        <div className="max-w-5xl mx-auto space-y-4">
          <div className="bg-[#11151E] border border-slate-800 rounded-xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                onClick={onBackToHub}
                className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                ← QG
              </button>
              <div>
                <div className="text-[10px] font-mono-num text-sky-400 font-bold uppercase">
                  MANCHE {circuit.round} • ESSAIS LIBRES DIRECTION TECHNIQUE
                </div>
                <h1 className="font-display font-black text-lg sm:text-xl text-white flex items-center gap-2">
                  <CountryFlag code={circuit.flag} size="sm" /> {circuit.gpName}
                </h1>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono-num px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-300 font-bold">
                Dir. Tech. {team.staff.technicalDirector.name} ({tdRating})
              </span>
              <button
                onClick={handleExpressPracticeToQuali}
                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-black uppercase text-xs flex items-center gap-1.5 cursor-pointer shadow"
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
                Essais Express → {circuit.hasSprint ? 'Sprint' : 'Qualifs'}
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-3.5">
            {lineUp.map((drv, idx) => (
              <div key={drv.id} className="bg-[#11151E] border border-slate-800 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="font-display font-bold text-base text-white flex items-center gap-2">
                    <span className="text-xs font-mono-num px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      #{drv.seat ?? idx + 1}
                    </span>
                    <CountryFlag code={drv.flag} size="xs" />
                    <span>{drv.firstName} {drv.lastName}</span>
                  </div>
                  <span className="text-[11px] font-mono-num text-amber-300 font-bold">
                    {mgrPrograms[idx]}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {PROGRAMS.map((prog) => (
                    <button
                      key={prog}
                      onClick={() =>
                        setMgrPrograms((prev) => (idx === 0 ? [prog, prev[1]] : [prev[0], prog]))
                      }
                      className={`py-2 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                        mgrPrograms[idx] === prog
                          ? 'bg-sky-500/20 border-sky-400 text-white'
                          : 'bg-[#0B0E15] border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {prog}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-white uppercase">Orientation Réglage Équipe (Auto-CFD)</div>
                <div className="text-[11px] text-slate-400">
                  Tes ingénieurs ajustent les 2 voitures selon la stratégie aérodynamique choisie.
                </div>
              </div>
              <div className="text-right font-mono-num">
                <span className="text-[10px] text-slate-400 block">DATA VALIDÉE</span>
                <span className="text-lg font-black text-emerald-400">
                  {feedback ? `${feedback.setupConfidence}%` : '--%'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['CORNERS', 'Appui Virages', 'Motricité & S2/S3'],
                  ['BALANCED', 'Équilibré', 'Compromis circuit'],
                  ['TOPSPEED', 'Vitesse Pointe', 'Ligne droite & DRS'],
                ] as const
              ).map(([key, title, sub]) => (
                <button
                  key={key}
                  onClick={() => applyTeamOrientation(key)}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                    mgrAeroBias === key
                      ? 'bg-slate-800 border-sky-400 text-white'
                      : 'bg-[#0B0E15] border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="text-xs font-bold">{title}</div>
                  <div className="text-[10px] text-slate-500">{sub}</div>
                </button>
              ))}
            </div>

            {feedback && (
              <div className="grid grid-cols-3 gap-2 font-mono-num pt-1">
                {(['SOFT', 'MEDIUM', 'HARD'] as const).map((comp) => {
                  const deg =
                    comp === 'SOFT'
                      ? feedback.softDegPerLap
                      : comp === 'MEDIUM'
                      ? feedback.mediumDegPerLap
                      : feedback.hardDegPerLap;
                  const spec = TIRE_SPECS[comp];
                  return (
                    <div key={comp} className="bg-[#0B0E15] border border-slate-800 rounded-xl p-2 text-center">
                      <span className="text-[10px] font-black" style={{ color: spec.color }}>
                        {spec.label}
                      </span>
                      <div className="text-xs font-bold text-white">-{deg}% / tour</div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
              <button
                disabled={sessionsDone >= maxSessions}
                onClick={runManagerPractice}
                className={`px-4 py-2.5 rounded-xl font-display font-bold uppercase text-xs flex items-center gap-2 ${
                  sessionsDone >= maxSessions
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                }`}
              >
                <Wrench className="w-4 h-4" />
                {sessionsDone >= maxSessions
                  ? `${maxSessions}/${maxSessions} Séances simulées`
                  : `Simuler Séance EL${sessionsDone + 1} (${sessionsDone}/${maxSessions})`}
              </button>

              <button
                onClick={() => {
                  if (!feedback) runManagerPractice();
                  onProceedNext();
                }}
                className="px-5 py-2.5 rounded-xl bg-[#E10600] hover:bg-red-600 text-white font-display font-bold uppercase text-xs flex items-center gap-2 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                {circuit.hasSprint ? 'Parc Fermé → Sprint ⚡' : 'Parc Fermé → Qualifs Q1-Q3'}
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090B10] text-slate-100 p-3.5 sm:p-4 lg:p-6 safe-top safe-bottom">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Weekend Stepper Header */}
        <div className="bg-[#11151E] border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={onBackToHub}
              className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              ← QG
            </button>
            <div>
              <div className="text-[11px] font-mono-num text-[#E10600] font-bold uppercase">
                MANCHE {circuit.round} • PHASE 1 / 3 : ESSAIS LIBRES & SETUP INGÉNIEUR
              </div>
              <h1 className="font-display font-black text-xl text-white flex items-center gap-2">
                <CountryFlag code={circuit.flag} size="md" /> {circuit.gpName} — {circuit.name}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num">
            <span className="px-2.5 py-1 rounded bg-[#E10600] text-white font-bold">1. Essais & Setup</span>
            <span className="text-slate-600 hidden sm:inline">→</span>
            <span className="px-2.5 py-1 rounded bg-slate-800/70 text-slate-400 hidden sm:inline">
              {circuit.hasSprint ? '2. Sprint ⚡' : '2. Qualifs Q1-Q3'}
            </span>
            <span className="text-slate-600 hidden sm:inline">→</span>
            <span className="px-2.5 py-1 rounded bg-slate-800/70 text-slate-400 hidden sm:inline">3. Grand Prix</span>
            <button
              onClick={handleExpressPracticeToQuali}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-black uppercase text-xs flex items-center gap-1.5 cursor-pointer shadow"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              Essais Express → {circuit.hasSprint ? 'Sprint' : 'Qualifs'}
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* LEFT: Setup Sliders with Green Engineer Target Zones + Radio Dialogue */}
          <div className="lg:col-span-7 space-y-5">
            {/* Race Engineer Banner */}
            <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center border"
                  style={{ backgroundColor: `${team.color}22`, borderColor: `${team.color}70` }}
                >
                  <Headphones className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-[10px] font-mono-num uppercase text-sky-400 font-bold">
                    INGÉNIEUR DE COURSE • {team.shortName}
                  </div>
                  <div className="font-display font-bold text-base text-white">
                    {engineer.name}{' '}
                    <span className="text-xs font-normal text-slate-400">(Note {engineer.rating})</span>
                  </div>
                </div>
              </div>

              <div className="w-52 space-y-1">
                <div className="flex justify-between text-[11px] font-mono-num">
                  <span className="text-slate-400">Complicité Ingénieur</span>
                  <span className="font-bold text-emerald-400">{engineerRelation}/100</span>
                </div>
                <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all"
                    style={{ width: `${engineerRelation}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-400">
                  {engineerRelation >= 68
                    ? '✓ Zones vertes cibles débloquées après EL1 !'
                    : 'Atteins 68/100 pour voir les zones vertes cibles.'}
                </div>
              </div>
            </div>

            {/* Sliders Card */}
            <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-[#E10600]" /> Réglages Monoplace ({team.shortName})
                  </h2>
                  <p className="text-xs text-slate-400">
                    {circuit.hasSprint
                      ? '⚡ Weekend Sprint : 1 seule séance EL1 avant le verrouillage Parc Fermé FIA !'
                      : 'Ajuste les 5 curseurs, lance un relais (EL1→EL3) et dialogue avec ton ingénieur.'}
                  </p>
                </div>
                <button
                  onClick={handleEngineerAssist}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 font-semibold cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Préset {engineer.nickname}
                </button>
              </div>

              <div className="space-y-3.5">
                {SLIDERS.map((s) => {
                  const val = setup[s.key];
                  const hint = feedback?.[s.hintKey];
                  const idealVal = circuit.idealSetup[s.key];
                  const span = s.max - s.min;
                  const halfW = s.key === 'brakeBias' ? Math.max(1.2, greenBandHalfWidth * 0.2) : greenBandHalfWidth;
                  const zoneLeft = Math.max(0, ((idealVal - halfW - s.min) / span) * 100);
                  const zoneRight = Math.min(100, ((idealVal + halfW - s.min) / span) * 100);

                  return (
                    <div key={s.key} className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3.5">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-white">{s.label}</span>
                        <div className="flex items-center gap-3">
                          {renderHint(hint)}
                          <span className="font-mono-num text-sm font-black text-white w-12 text-right">
                            {val}
                            {s.unit}
                          </span>
                        </div>
                      </div>

                      {/* Slider with optional Green Engineer Optimal Target Bracket! */}
                      <div className="relative py-1">
                        {showGreenZones && (
                          <div
                            className="absolute top-1/2 -translate-y-1/2 h-3 rounded bg-emerald-500/25 border border-emerald-400/70 pointer-events-none"
                            style={{ left: `${zoneLeft}%`, width: `${Math.max(4, zoneRight - zoneLeft)}%` }}
                            title={`Zone optimale estimée par ${engineer.nickname}`}
                          />
                        )}
                        <input
                          type="range"
                          min={s.min}
                          max={s.max}
                          value={val}
                          onChange={(e) => onChangeSetup({ ...setup, [s.key]: Number(e.target.value) })}
                          className="relative z-10 w-full accent-[#E10600] cursor-pointer"
                        />
                      </div>

                      <div className="flex justify-between text-[10px] text-slate-500 mt-0.5">
                        <span>{s.leftLabel}</span>
                        <span>{s.rightLabel}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Interactive Race Engineer Debrief Dialogue after FP run! */}
              {(engineerNote || canDialogue) && (
                <div className="bg-gradient-to-r from-sky-950/50 to-[#0B0E15] border border-sky-500/40 rounded-xl p-3.5 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <MessageSquare className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                    <div className="text-xs text-slate-200 leading-relaxed">
                      <strong className="text-sky-300">[{engineer.nickname} — Radio Stand]</strong>{' '}
                      {engineerNote}
                    </div>
                  </div>

                  {canDialogue && (
                    <div className="grid sm:grid-cols-3 gap-2">
                      <button
                        onClick={() => handleEngineerDialogue('COLLAB')}
                        className="p-2.5 rounded-lg bg-[#11151E] hover:bg-slate-800 border border-emerald-500/40 text-left cursor-pointer"
                      >
                        <div className="text-[11px] font-bold text-white">🎯 Retour Précis</div>
                        <div className="text-[10px] text-emerald-400 font-mono-num mt-0.5">
                          +4 Complicité • Affine 58%
                        </div>
                      </button>
                      <button
                        onClick={() => handleEngineerDialogue('TRUST')}
                        className="p-2.5 rounded-lg bg-[#11151E] hover:bg-slate-800 border border-sky-500/40 text-left cursor-pointer"
                      >
                        <div className="text-[11px] font-bold text-white">🤝 Confiance CFD</div>
                        <div className="text-[10px] text-sky-300 font-mono-num mt-0.5">
                          +5 Complicité • Affine 45%
                        </div>
                      </button>
                      <button
                        onClick={() => handleEngineerDialogue('PRESSURE')}
                        className="p-2.5 rounded-lg bg-[#11151E] hover:bg-slate-800 border border-amber-500/40 text-left cursor-pointer"
                      >
                        <div className="text-[11px] font-bold text-white">🔥 Exiger + d’Aéro</div>
                        <div className="text-[10px] text-amber-300 font-mono-num mt-0.5">
                          -3 Complicité • Aéro 72%
                        </div>
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  disabled={sessionsDone >= maxSessions}
                  onClick={handleRunStint}
                  className={`px-5 py-2.5 rounded-xl font-display font-bold uppercase tracking-wider text-xs flex items-center gap-2 transition-colors ${
                    sessionsDone >= maxSessions
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                  }`}
                >
                  <Wrench className="w-4 h-4" />
                  {sessionsDone >= maxSessions
                    ? `${maxSessions}/${maxSessions} Relais effectués`
                    : `Lancer Relais EL${sessionsDone + 1} (${sessionsDone}/${maxSessions})`}
                </button>

                <button
                  onClick={() => {
                    if (!feedback) {
                      const autoFb = evaluateSetup(setup, circuit, team, driver, 1);
                      onRunPracticeSession(autoFb);
                    }
                    onProceedNext();
                  }}
                  className="px-6 py-2.5 rounded-xl bg-[#E10600] hover:bg-red-600 text-white font-display font-bold uppercase tracking-wider text-xs flex items-center gap-2 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  {circuit.hasSprint ? (
                    <>
                      Parc Fermé → Course Sprint <Zap className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      Parc Fermé → Qualifications Q1-Q3 <ChevronRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: Live Car Balance Telemetry + Confidence + Tires + Circuit */}
          <div className="lg:col-span-5 space-y-5">
            {/* Live 4-Gauge Car Balance Simulator */}
            <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-amber-400" /> Balance Monoplace en Direct
                </h3>
                <span className="text-xs font-mono-num text-slate-400">
                  Sim. Niv.{team.facilities.simulator}
                </span>
              </div>

              {/* Oversteer / Neutral / Understeer Needle */}
              <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3.5 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Équilibre Châssis</span>
                  <span
                    className={`font-mono-num font-bold ${
                      balanceTelemetry.balanceLabel.includes('Neutre') ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {balanceTelemetry.balanceLabel}
                  </span>
                </div>
                <div className="relative h-2.5 bg-slate-800 rounded-full overflow-hidden">
                  <div className="absolute top-0 bottom-0 left-[42%] w-[16%] bg-emerald-500/30" />
                  <div
                    className="absolute top-0 bottom-0 w-2.5 -ml-1 rounded-full bg-white shadow"
                    style={{ left: `${balanceTelemetry.balancePct}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>Survireur (Train AR vif)</span>
                  <span>Neutre</span>
                  <span>Sous-vireur</span>
                </div>
              </div>

              {/* 3 Live Diagnostic Pills */}
              <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-mono-num">
                <div className="bg-[#0B0E15] border border-slate-800 rounded-lg p-2">
                  <div className="text-slate-500 mb-0.5">APPUI / V-MAX</div>
                  <div
                    className={`font-bold ${
                      Math.abs(balanceTelemetry.wingDiff) <= 8 ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {balanceTelemetry.dfLabel}
                  </div>
                </div>
                <div className="bg-[#0B0E15] border border-slate-800 rounded-lg p-2">
                  <div className="text-slate-500 mb-0.5">TEMP. PNEUS</div>
                  <div
                    className={`font-bold ${
                      Math.abs(balanceTelemetry.thermalDelta) <= 9 ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {balanceTelemetry.thermalLabel}
                  </div>
                </div>
                <div className="bg-[#0B0E15] border border-slate-800 rounded-lg p-2">
                  <div className="text-slate-500 mb-0.5">PLANCHER</div>
                  <div
                    className={`font-bold ${
                      Math.abs(balanceTelemetry.rhDelta) <= 9
                        ? 'text-emerald-400'
                        : balanceTelemetry.rhDelta < -9
                        ? 'text-rose-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {balanceTelemetry.rhLabel}
                  </div>
                </div>
              </div>

              {/* Confidence Gauge */}
              <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-4">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-slate-400">Confiance Setup Validée</span>
                  <span
                    className={`font-mono-num text-2xl font-black ${
                      (feedback?.setupConfidence ?? 0) >= 90
                        ? 'text-emerald-400'
                        : (feedback?.setupConfidence ?? 0) >= 75
                        ? 'text-amber-300'
                        : 'text-slate-300'
                    }`}
                  >
                    {feedback ? `${feedback.setupConfidence}%` : '--%'}
                  </span>
                </div>
                <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 transition-all duration-150"
                    style={{ width: `${feedback?.setupConfidence ?? 0}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-2">
                  95–100% de confiance = jusqu’à <strong className="text-emerald-400">-0.35s/tour</strong> en qualifs et en course.
                </p>
              </div>

              {/* Tire Degradation Estimates */}
              <div className="grid grid-cols-3 gap-2 font-mono-num">
                {(
                  [
                    ['SOFT', feedback?.softDegPerLap],
                    ['MEDIUM', feedback?.mediumDegPerLap],
                    ['HARD', feedback?.hardDegPerLap],
                  ] as const
                ).map(([comp, deg]) => {
                  const spec = TIRE_SPECS[comp];
                  const estLaps = deg ? Math.round((100 - spec.cliffThreshold) / deg) : null;
                  return (
                    <div key={comp} className="bg-[#0B0E15] border border-slate-800 rounded-xl p-2 text-center">
                      <span
                        className="inline-block w-5 h-5 rounded-full leading-5 font-black text-[10px] border-2 mb-0.5"
                        style={{ borderColor: spec.color, color: spec.color }}
                      >
                        {spec.short}
                      </span>
                      <div className="text-xs font-bold text-white">{deg ? `-${deg}%/t` : '--'}</div>
                      <div className="text-[10px] text-slate-400">{estLaps ? `~${estLaps}t` : 'Test EL'}</div>
                    </div>
                  );
                })}
              </div>

              {tireAllocation && (
                <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3 flex items-center justify-between text-xs font-mono-num">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Trains Pirelli :</span>
                  <div className="flex gap-3">
                    {(['SOFT', 'MEDIUM', 'HARD', 'INTER', 'WET'] as const).map((c) => (
                      <span key={c} style={{ color: TIRE_SPECS[c].color }} className="font-bold">
                        {TIRE_SPECS[c].short}:{tireAllocation[c]}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {feedback && (
                <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-2.5 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Rythme Course Estimé (Medium)</span>
                  <span className="font-mono-num font-bold text-white">
                    {formatLapTime(feedback.estimatedRacePace)}
                  </span>
                </div>
              )}
            </div>

            {/* Circuit Map Card */}
            <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-4">
              <div className="flex justify-between text-xs text-slate-400 mb-2">
                <span className="font-bold text-white">{circuit.name}</span>
                <span className="font-mono-num">
                  {circuit.laps} tours • {circuit.drsZones.length} zone(s) DRS
                </span>
              </div>
              <TrackMap2D circuit={circuit} compact />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
