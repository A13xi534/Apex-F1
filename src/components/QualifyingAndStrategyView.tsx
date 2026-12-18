import React, { useMemo, useState } from 'react';
import { AlertTriangle, CloudRain, Flag, Lock, Play, Timer, Zap } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatLapTime, TIRE_SPECS, WEATHER_LABELS } from '../data/constants';
import { buildStrategyProjections, StrategyProjection } from '../engine/practiceQualiEngine';
import {
  CareerMode,
  Circuit,
  Driver,
  QualifyingResult,
  RaceTacticalPlan,
  Team,
  TireAllocation,
  TireCompound,
  WeatherForecastPoint,
} from '../types/f1';
import { CountryFlag } from './CountryFlag';

export type QualiRunTiming = 'EARLY' | 'MID' | 'LATE';

interface QualifyingAndStrategyViewProps {
  mode: CareerMode;
  circuit: Circuit;
  teams: Team[];
  drivers: Driver[];
  playerTeamId: string;
  playerDriverId: string | null;
  qualifying: QualifyingResult[] | null;
  weatherForecast: WeatherForecastPoint[];
  brokeParcFerme: boolean;
  weekendTireAllocation: Record<string, TireAllocation>;
  selectedTacticalPlan: RaceTacticalPlan;
  onSelectTacticalPlan: (plan: RaceTacticalPlan) => void;
  onBreakParcFerme: () => void;
  onRunQualifying: (timingBonusSec: number, timingNote: string, usedTow: boolean) => void;
  onStartRace: (startCompounds: Record<string, TireCompound>) => void;
}

export const QualifyingAndStrategyView: React.FC<QualifyingAndStrategyViewProps> = ({
  mode,
  circuit,
  teams,
  drivers,
  playerTeamId,
  playerDriverId,
  qualifying,
  weatherForecast,
  brokeParcFerme,
  weekendTireAllocation,
  selectedTacticalPlan,
  onSelectTacticalPlan,
  onBreakParcFerme,
  onRunQualifying,
  onStartRace,
}) => {
  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const driverMap = useMemo(() => new Map(drivers.map((d) => [d.id, d])), [drivers]);
  const playerTeam = teamMap.get(playerTeamId)!;

  const controlledDrivers = useMemo(() => {
    if (mode === 'driver' && playerDriverId) {
      const d = driverMap.get(playerDriverId);
      return d ? [d] : [];
    }
    return drivers
      .filter((d) => d.teamId === playerTeamId)
      .sort((a, b) => (a.seat ?? 9) - (b.seat ?? 9));
  }, [mode, playerDriverId, drivers, playerTeamId, driverMap]);

  const strategies: StrategyProjection[] = useMemo(() => {
    const refDriver = controlledDrivers[0] ?? drivers[0];
    return buildStrategyProjections(circuit, playerTeam, refDriver, weatherForecast);
  }, [circuit, playerTeam, controlledDrivers, drivers, weatherForecast]);

  const [startCompounds, setStartCompounds] = useState<Record<string, TireCompound>>(() => {
    const initial: Record<string, TireCompound> = {};
    const def = strategies[0]?.startCompound ?? 'MEDIUM';
    controlledDrivers.forEach((d) => (initial[d.id] = def));
    return initial;
  });
  const [runTiming, setRunTiming] = useState<QualiRunTiming>('MID');
  const [outLapMode, setOutLapMode] = useState<'CONSERVE' | 'OPTIMAL' | 'AGGRESSIVE'>('OPTIMAL');
  const [useTow, setUseTow] = useState(false);
  const [qualiRevealStage, setQualiRevealStage] = useState<'Q1' | 'Q2' | 'FINAL'>('FINAL');
  const [timingReport, setTimingReport] = useState<string | null>(null);

  const isHighSpeedTrack = circuit.weights.dragEfficiency >= 0.24 || ['monza', 'spa', 'baku', 'lasvegas', 'jeddah', 'canada'].includes(circuit.id);
  const towGainSec = isHighSpeedTrack ? 0.25 : 0.14;

  const handleLaunchQuali = (stepByStep: boolean) => {
    let bonus = 0;
    const notes: string[] = [];

    if (runTiming === 'MID') {
      if (Math.random() < 0.08) {
        bonus += 0.28;
        notes.push('⚠️ Trafic S3 (+0.28s)');
      } else {
        bonus -= 0.18;
        notes.push('✅ Grip piste idéal (-0.18s)');
      }
    } else if (runTiming === 'LATE') {
      if (Math.random() < 0.18) {
        bonus += 0.55;
        notes.push('⚠️ Drapeau jaune / trafic tardif (+0.55s)');
      } else {
        bonus -= 0.38;
        notes.push('🔥 Dernier tour all-in (-0.38s)');
      }
    } else {
      notes.push('Air libre (+0.00s)');
    }

    // Out-lap tire preparation
    if (outLapMode === 'OPTIMAL') {
      bonus -= 0.12;
      notes.push('🛞 Chauffe pneus parfaite (-0.12s)');
    } else if (outLapMode === 'AGGRESSIVE') {
      if (Math.random() < 0.16) {
        bonus += 0.22;
        notes.push('🔥 Surchauffe gommes en S3 (+0.22s)');
      } else {
        bonus -= 0.24;
        notes.push('⚡ Pneus à température max (-0.24s)');
      }
    }

    // Q3 Teammate Tow (Slipstream)
    if (useTow) {
      bonus -= towGainSec;
      notes.push(`💨 Aspiration coéquipier réussie (-${towGainSec.toFixed(2)}s !${mode === 'driver' ? ' • -5 Rel. Coéquipier' : ''})`);
    }

    const note = notes.join(' • ');
    setTimingReport(note);
    setQualiRevealStage(stepByStep ? 'Q1' : 'FINAL');
    onRunQualifying(+bonus.toFixed(3), note, useTow);
  };

  const bestS1 = qualifying ? Math.min(...qualifying.map((q) => q.sector1)) : Infinity;
  const bestS2 = qualifying ? Math.min(...qualifying.map((q) => q.sector2)) : Infinity;
  const bestS3 = qualifying ? Math.min(...qualifying.map((q) => q.sector3)) : Infinity;
  const poleTime = qualifying?.[0]?.bestTime ?? 0;

  const startWeather = weatherForecast[0];
  const hasRain = weatherForecast.some((w) => w.waterLevel >= 18);

  return (
    <div className="min-h-screen bg-[#090B10] text-slate-100 p-4 lg:p-6">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Header */}
        <div className="bg-[#11151E] border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-mono-num text-[#E10600] font-bold uppercase">
              MANCHE {circuit.round} • PHASE 2 / 3 : QUALIFICATIONS Q1–Q3 & STRATÉGIE DÉPART
            </div>
            <h1 className="font-display font-black text-xl text-white flex items-center gap-2">
              <CountryFlag code={circuit.flag} size="md" /> {circuit.gpName}
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono-num">
            <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300">1. Essais ✓</span>
            <span className="text-slate-600">→</span>
            <span className="px-2.5 py-1 rounded bg-[#E10600] text-white font-bold">2. Qualifs Q1-Q3</span>
            <span className="text-slate-600">→</span>
            <span className="px-2.5 py-1 rounded bg-slate-800/70 text-slate-400">3. Grand Prix</span>
          </div>
        </div>

        {!qualifying ? (
          <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-[#E10600]/15 border border-[#E10600]/40 text-[#E10600] flex items-center justify-center mx-auto">
                <Timer className="w-7 h-7" />
              </div>
              <h2 className="font-display font-black text-2xl text-white">
                Qualifications Interactives (Q1 → Q2 → Q3)
              </h2>
              <p className="text-sm text-slate-400 max-w-2xl mx-auto">
                Choisis ta fenêtre de sortie en piste pour gérer l’évolution du grip face au risque de trafic et de drapeau jaune ({drivers.filter((d) => d.teamId !== null).length} monoplaces).
              </p>
            </div>

            {/* Track Evolution (Gommage) Live Indicator */}
            <div className="max-w-3xl mx-auto bg-[#0B0E15] border border-emerald-500/30 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num">
              <span className="text-emerald-300 font-bold">
                🛣️ Évolution Piste (Gommage) : Q1 (+0.0s) → Q2 (-0.32s) → Q3 (-0.52s)
              </span>
              <span className="text-slate-400">
                Sortie Tardive = grip optimal mais risque trafic/drapeau jaune
              </span>
            </div>

            {/* Interactive Run Timing Choice */}
            <div className="grid md:grid-cols-3 gap-3 max-w-4xl mx-auto">
              {(
                [
                  ['EARLY', 'Sortie Tôt — Air Libre', '0% risque trafic • Grip standard (+0.00s)', 'Sécurité'],
                  ['MID', 'Milieu de Séance — Équilibré', '8% risque trafic • Évolution piste (-0.18s)', 'Recommandé'],
                  ['LATE', 'Dernier Tour — All-In Grip Max', '18% risque trafic/jaune • Grip max (-0.38s)', 'Risque/Gain'],
                ] as [QualiRunTiming, string, string, string][]
              ).map(([key, title, desc, badge]) => (
                <button
                  key={key}
                  onClick={() => setRunTiming(key)}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    runTiming === key
                      ? 'bg-[#E10600]/15 border-[#E10600] text-white'
                      : 'bg-[#0B0E15] border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs">{title}</span>
                    <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">
                      {badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">{desc}</p>
                </button>
              ))}
            </div>

            {/* Out-Lap Tire Warmup & Q3 Teammate Tow (Slipstream) */}
            <div className="grid md:grid-cols-12 gap-3 max-w-4xl mx-auto">
              <div className="md:col-span-7 bg-[#0B0E15] border border-slate-800 rounded-xl p-3.5 space-y-2">
                <div className="text-[11px] font-mono-num uppercase text-amber-300 font-bold">
                  🔥 Tour de Chauffe Pneus (Out-Lap)
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['CONSERVE', 'Prudent', '+0.00s • 0% risque'],
                      ['OPTIMAL', 'Push S3', '-0.12s • Idéal'],
                      ['AGGRESSIVE', 'Chauffe Max', '-0.24s • 16% surchauffe'],
                    ] as const
                  ).map(([id, title, desc]) => (
                    <button
                      key={id}
                      onClick={() => setOutLapMode(id)}
                      className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all ${
                        outLapMode === id
                          ? 'bg-amber-500/20 border-amber-400 text-white'
                          : 'bg-[#11151E] border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <div className="text-xs font-bold">{title}</div>
                      <div className="text-[10px] font-mono-num text-slate-400 mt-0.5">{desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-5 bg-[#0B0E15] border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between gap-2">
                <div>
                  <div className="text-[11px] font-mono-num uppercase text-sky-300 font-bold flex items-center justify-between">
                    <span>💨 Aspiration Coéquipier (Tow Q3)</span>
                    {isHighSpeedTrack && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300">
                        CIRCUIT RAPIDE !
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Utilise ton coéquipier dans la ligne droite pour gagner{' '}
                    <strong className="text-emerald-400">-{towGainSec.toFixed(2)}s</strong>{' '}
                    {mode === 'driver' ? '(-5 Relation Coéquipier).' : '(sacrifie un peu le #2).'}
                  </p>
                </div>
                <button
                  onClick={() => setUseTow((v) => !v)}
                  className={`w-full py-2 rounded-lg text-xs font-bold uppercase border cursor-pointer transition-colors ${
                    useTow
                      ? 'bg-sky-500 border-sky-300 text-slate-950'
                      : 'bg-[#11151E] border-slate-700 text-slate-300 hover:border-sky-400'
                  }`}
                >
                  {useTow ? `✓ Aspiration Activée (-${towGainSec.toFixed(2)}s)` : 'Activer l’Aspiration (Tow)'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono-num px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300">
                <Lock className="w-3.5 h-3.5" /> Parc Fermé FIA : {brokeParcFerme ? 'BRISÉ (Départ Stands, Setup 100%)' : 'VERROUILLÉ'}
              </span>
              {!brokeParcFerme && (
                <button
                  onClick={onBreakParcFerme}
                  className="text-xs px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-semibold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <AlertTriangle className="w-3.5 h-3.5" /> Briser le Parc Fermé (Setup 100% / Stands)
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => handleLaunchQuali(true)}
                className="px-7 py-3.5 rounded-xl bg-[#E10600] hover:bg-red-600 text-white font-display font-bold uppercase tracking-wider text-sm inline-flex items-center gap-2 cursor-pointer shadow-lg shadow-red-900/30"
              >
                <Zap className="w-4 h-4" /> Vivre Q1 → Q2 → Q3 étape par étape
              </button>
              <button
                onClick={() => handleLaunchQuali(false)}
                className="px-5 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-display font-bold uppercase tracking-wider text-xs inline-flex items-center gap-2 cursor-pointer"
              >
                Simuler Q1–Q3 d’un coup
              </button>
            </div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Qualifying Grid Table */}
            <div className="lg:col-span-7 bg-[#11151E] border border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display font-bold text-base uppercase text-white">
                    {qualiRevealStage === 'Q1'
                      ? 'Résultats Q1 — Élimination en cours'
                      : qualiRevealStage === 'Q2'
                      ? 'Résultats Q2 — Lutte pour le Top 10'
                      : 'Grille de Départ Officielle & Secteurs (Q3)'}
                  </h2>
                  {timingReport && <p className="text-[11px] text-amber-300 mt-0.5">{timingReport}</p>}
                </div>
                <div className="flex items-center gap-2">
                  {qualiRevealStage === 'Q1' && (
                    <button
                      onClick={() => setQualiRevealStage('Q2')}
                      className="px-3.5 py-1.5 rounded-lg bg-[#E10600] hover:bg-red-600 text-white text-xs font-bold cursor-pointer animate-pulse"
                    >
                      Passer en Q2 →
                    </button>
                  )}
                  {qualiRevealStage === 'Q2' && (
                    <button
                      onClick={() => setQualiRevealStage('FINAL')}
                      className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold cursor-pointer animate-pulse"
                    >
                      Lancer Q3 (Pole Shootout) →
                    </button>
                  )}
                  {qualiRevealStage === 'FINAL' && (
                    <span className="text-xs font-mono-num text-purple-400">Violet = Record Secteur</span>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left font-mono-num">
                  <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-2 pr-2">Pos</th>
                      <th className="py-2 pr-3 font-sans">Pilote</th>
                      <th className="py-2 pr-2">Q1</th>
                      <th className="py-2 pr-2">Q2</th>
                      <th className="py-2 pr-2">Q3</th>
                      <th className="py-2 pr-2 text-right">Écart</th>
                      <th className="py-2 text-right hidden sm:table-cell">S1 / S2 / S3</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {qualifying.map((q) => {
                      const d = driverMap.get(q.driverId);
                      const t = teamMap.get(q.teamId);
                      const isMine =
                        mode === 'driver' ? q.driverId === playerDriverId : q.teamId === playerTeamId;
                      const gap = q.bestTime - poleTime;

                      return (
                        <tr
                          key={q.driverId}
                          className={`${
                            isMine ? 'bg-[#E10600]/15 font-bold' : ''
                          } ${q.gridPosition === 10 || q.gridPosition === 15 ? 'border-b-2 border-slate-700' : ''}`}
                        >
                          <td className="py-1.5 pr-2 text-slate-300 font-bold">
                            P{q.gridPosition}
                            {q.gridPenalty > 0 && (
                              <span
                                className="ml-1 text-[9px] px-1 rounded bg-rose-500/25 text-rose-300"
                                title={`Qualifié P${q.rawPosition}, pénalité +${q.gridPenalty} places`}
                              >
                                {q.gridPenalty >= 20 ? 'PIT' : `+${q.gridPenalty}`}
                              </span>
                            )}
                          </td>
                          <td className="py-1.5 pr-3 font-sans">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="w-1 h-4 rounded-full"
                                style={{ backgroundColor: t?.color ?? '#fff' }}
                              />
                              <span className="text-white">{d?.code}</span>
                              <span className="text-slate-400 text-[11px] hidden md:inline">
                                {d?.lastName}
                              </span>
                            </div>
                          </td>
                          <td className="py-1.5 pr-2 text-slate-400">{formatLapTime(q.q1Time)}</td>
                          <td className="py-1.5 pr-2 text-slate-300">
                            {qualiRevealStage === 'Q1' ? '—' : q.q2Time ? formatLapTime(q.q2Time) : '—'}
                          </td>
                          <td className="py-1.5 pr-2 text-white font-semibold">
                            {qualiRevealStage !== 'FINAL' ? '—' : q.q3Time ? formatLapTime(q.q3Time) : '—'}
                          </td>
                          <td className="py-1.5 pr-2 text-right text-amber-300">
                            {q.gridPosition === 1 ? 'POLE' : `+${gap.toFixed(3)}s`}
                          </td>
                          <td className="py-1.5 text-right hidden sm:table-cell text-[10px]">
                            <span className={q.sector1 <= bestS1 ? 'text-purple-400 font-bold' : 'text-slate-400'}>
                              {q.sector1.toFixed(2)}
                            </span>
                            {' / '}
                            <span className={q.sector2 <= bestS2 ? 'text-purple-400 font-bold' : 'text-slate-400'}>
                              {q.sector2.toFixed(2)}
                            </span>
                            {' / '}
                            <span className={q.sector3 <= bestS3 ? 'text-purple-400 font-bold' : 'text-slate-400'}>
                              {q.sector3.toFixed(2)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right: Weather Radar + Engineer Tactical Briefing + Strategy Picker */}
            <div className="lg:col-span-5 space-y-5">
              {/* Pre-Race Engineer Tactical Briefing */}
              <div className="bg-[#11151E] border border-cyan-500/35 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-display font-bold uppercase text-white flex items-center gap-1.5">
                    🎧 Briefing Tactique — {playerTeam.staff.raceEngineer?.name ?? 'Ingénieur'}
                  </span>
                  <span className="font-mono-num text-[10px] text-emerald-400">
                    +4 Complicité si réussi
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-left">
                  {(
                    [
                      ['UNDERCUT', '⚡ Undercut', 'Rentrer tôt & air libre'],
                      ['OVERCUT', '🛡️ Overcut', 'Allonger le 1er relais'],
                      ['ONE_STOP_ECO', '♻️ 1 Arrêt Éco', 'Préserver les gommes'],
                    ] as [RaceTacticalPlan, string, string][]
                  ).map(([id, title, sub]) => (
                    <button
                      key={id}
                      onClick={() => onSelectTacticalPlan(id)}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                        selectedTacticalPlan === id
                          ? 'bg-cyan-500/15 border-cyan-400 text-white'
                          : 'bg-[#0B0E15] border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <div className="text-[11px] font-bold">{title}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Weather Forecast Chart */}
              <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-sm uppercase text-white flex items-center gap-2">
                    <CloudRain className="w-4 h-4 text-sky-400" /> Radar Météo Course ({circuit.laps} tours)
                  </h3>
                  <span className={`text-xs font-semibold ${WEATHER_LABELS[startWeather.condition].color}`}>
                    Départ : {WEATHER_LABELS[startWeather.condition].icon}{' '}
                    {WEATHER_LABELS[startWeather.condition].label}
                  </span>
                </div>

                <div className="h-[130px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={weatherForecast} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis dataKey="lap" tick={{ fill: '#94A3B8', fontSize: 10 }} />
                      <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0B0E15', borderColor: '#334155', fontSize: 11 }}
                        labelFormatter={(l) => `Tour ${l}`}
                        formatter={(v) => [`${v}%`, 'Eau sur piste']}
                      />
                      <Area
                        type="monotone"
                        dataKey="waterLevel"
                        stroke="#38BDF8"
                        fill="#38BDF8"
                        fillOpacity={0.28}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <p className="text-[11px] text-slate-400">
                  {hasRain
                    ? '⚠️ De la pluie est attendue pendant la course ! Reste prêt à basculer sur Intermédiaires (20-60% eau) ou Full Wet (>60%).'
                    : '☀️ Course prévue sur piste sèche. Pense à utiliser au moins 2 gommes slick différentes !'}
                </p>
              </div>

              {/* Strategy Projections */}
              <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-4 space-y-3">
                <h3 className="font-display font-bold text-sm uppercase text-white">
                  Simulations Stratégiques Ingénieur
                </h3>
                <div className="space-y-2">
                  {strategies.map((st, idx) => {
                    // Build visual stint segments for the timeline bar
                    const segments: { comp: TireCompound; laps: number; endLap: number }[] = [];
                    let prevLap = 0;
                    let curComp = st.startCompound;
                    st.stops.forEach((stop) => {
                      segments.push({ comp: curComp, laps: Math.max(1, stop.lap - prevLap), endLap: stop.lap });
                      prevLap = stop.lap;
                      curComp = stop.compound;
                    });
                    segments.push({ comp: curComp, laps: Math.max(1, circuit.laps - prevLap), endLap: circuit.laps });

                    return (
                      <div
                        key={st.id}
                        onClick={() => {
                          const updated: Record<string, TireCompound> = {};
                          controlledDrivers.forEach((d) => (updated[d.id] = st.startCompound));
                          setStartCompounds(updated);
                        }}
                        className="bg-[#0B0E15] hover:bg-slate-800/60 border border-slate-800 rounded-xl p-3 cursor-pointer transition-colors space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-white">{st.name}</span>
                          <span
                            className={`text-[10px] font-mono-num px-2 py-0.5 rounded font-bold ${
                              idx === 0
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {st.tag}
                          </span>
                        </div>
                        {/* Visual Stint Timeline Bar */}
                        <div className="h-4 bg-[#090B10] rounded overflow-hidden flex border border-slate-800/80">
                          {segments.map((seg, sIdx) => {
                            const sp = TIRE_SPECS[seg.comp];
                            return (
                              <div
                                key={sIdx}
                                style={{
                                  width: `${(seg.laps / circuit.laps) * 100}%`,
                                  backgroundColor: `${sp.color}30`,
                                  borderBottom: `2px solid ${sp.color}`,
                                  borderRight: sIdx < segments.length - 1 ? '2px solid #090B10' : undefined,
                                }}
                                className="h-full flex items-center justify-center font-mono-num text-[9px] font-bold text-slate-100 truncate"
                              >
                                {sp.short} T{seg.endLap}
                              </div>
                            );
                          })}
                        </div>
                        <p className="text-[11px] text-slate-400">{st.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Starting Tire Selector per controlled car */}
              <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-4 space-y-3">
                <h3 className="font-display font-bold text-sm uppercase text-white">
                  Gomme de Départ — {mode === 'manager' ? 'Tes 2 Monoplaces' : 'Ta Monoplace'}
                </h3>
                {controlledDrivers.map((d) => {
                  const chosen = startCompounds[d.id] ?? 'MEDIUM';
                  const qPos = qualifying.find((q) => q.driverId === d.id)?.gridPosition ?? 10;
                  return (
                    <div key={d.id} className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white flex items-center gap-1.5">
                          <CountryFlag code={d.flag} size="xs" /> {d.firstName} {d.lastName}
                        </span>
                        <span className="font-mono-num text-amber-300 font-bold">Grille P{qPos}</span>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        {(['SOFT', 'MEDIUM', 'HARD', 'INTER', 'WET'] as TireCompound[]).map((c) => {
                          const spec = TIRE_SPECS[c];
                          const active = chosen === c;
                          const setsLeft = weekendTireAllocation[d.id]?.[c];
                          return (
                            <button
                              key={c}
                              onClick={() => setStartCompounds((prev) => ({ ...prev, [d.id]: c }))}
                              className={`py-1.5 rounded-lg text-xs font-mono-num font-bold border transition-all cursor-pointer flex flex-col items-center ${
                                active
                                  ? spec.bgClass
                                  : 'bg-[#11151E] border-slate-800 text-slate-400 hover:text-white'
                              }`}
                            >
                              <span>{spec.short}</span>
                              {setsLeft !== undefined && (
                                <span className="text-[9px] opacity-80">{setsLeft} n.</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                <button
                  onClick={() => onStartRace(startCompounds)}
                  className="w-full py-3.5 rounded-xl bg-[#E10600] hover:bg-red-600 text-white font-display font-black uppercase tracking-wider text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-red-900/40"
                >
                  <Flag className="w-4 h-4" /> Mise en Grille & Départ du Grand Prix <Play className="w-4 h-4 fill-current" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
