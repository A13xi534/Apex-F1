import React, { useMemo } from 'react';
import { Award, ChevronRight, Flag, Mic, Star, Trophy, Zap } from 'lucide-react';
import { CIRCUITS } from '../data/circuits';
import { formatGap, formatLapTime, TIRE_SPECS } from '../data/constants';
import { computeRacePressGrades } from '../engine/ratingEngine';
import { CareerState, CompletedRaceSummary } from '../types/f1';
import { CountryFlag } from './CountryFlag';
import { RaceReplay2D } from './RaceReplay2D';
import { RaceTelemetrySuite } from './TelemetryCharts';

interface PostRaceDebriefProps {
  state: CareerState;
  summary: CompletedRaceSummary;
  onAnswerInterview: (optionId: string) => void;
  onContinueToHub: () => void;
}

export const PostRaceDebrief: React.FC<PostRaceDebriefProps> = ({
  state,
  summary,
  onAnswerInterview,
  onContinueToHub,
}) => {
  const driverMap = useMemo(() => new Map(state.drivers.map((d) => [d.id, d])), [state.drivers]);
  const teamMap = useMemo(() => new Map(state.teams.map((t) => [t.id, t])), [state.teams]);
  const circuit = CIRCUITS.find((c) => c.id === summary.circuitId) ?? CIRCUITS[0];

  const podium = summary.results.slice(0, 3);
  const flDriver = summary.fastestLapDriverId ? driverMap.get(summary.fastestLapDriverId) : null;
  const pressGrades = useMemo(
    () => computeRacePressGrades(summary, state.drivers, state.teams),
    [summary, state.drivers, state.teams]
  );
  const myGrades = useMemo(() => {
    if (state.mode === 'driver' && state.playerDriverId) {
      return pressGrades.filter((g) => g.driverId === state.playerDriverId);
    }
    return pressGrades.filter((g) => g.teamId === state.playerTeamId);
  }, [pressGrades, state.mode, state.playerDriverId, state.playerTeamId]);

  const defaultTelemetryDrivers = useMemo(() => {
    const ids: string[] = [];
    if (state.playerDriverId) ids.push(state.playerDriverId);
    else {
      state.drivers
        .filter((d) => d.teamId === state.playerTeamId)
        .forEach((d) => ids.push(d.id));
    }
    summary.results.slice(0, 3).forEach((r) => {
      if (!ids.includes(r.driverId)) ids.push(r.driverId);
    });
    return ids.slice(0, 4);
  }, [state.playerDriverId, state.playerTeamId, state.drivers, summary.results]);

  return (
    <div className="min-h-screen bg-[#090B10] text-slate-100 p-4 lg:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Banner Header */}
        <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-mono-num text-emerald-400 font-bold uppercase flex items-center gap-1.5">
              <Flag className="w-3.5 h-3.5" /> DRAPEAU À DAMIER • RÉSULTATS OFFICIELS & TÉLÉMÉTRIE
            </div>
            <h1 className="font-display font-black text-2xl sm:text-3xl text-white mt-0.5 flex items-center gap-2.5">
              <CountryFlag code={circuit.flag} size="lg" /> {summary.gpName} — Saison {summary.season}
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Météo : {summary.weatherSummary} • {summary.safetyCarCount} Safety Car
              {flDriver && summary.fastestLapTime
                ? ` • Meilleur Tour : ${flDriver.code} (${formatLapTime(summary.fastestLapTime)})`
                : ''}
              {summary.brokenRecord && (
                <span className="ml-2 px-2 py-0.5 rounded bg-purple-500/25 text-purple-300 font-mono-num font-bold">
                  🏆 NOUVEAU RECORD DU CIRCUIT !
                </span>
              )}
            </p>
          </div>

          <button
            onClick={onContinueToHub}
            className="px-6 py-3 rounded-xl bg-[#E10600] hover:bg-red-600 text-white font-display font-bold uppercase tracking-wider text-xs flex items-center gap-2 cursor-pointer shadow-lg shadow-red-900/30"
          >
            Retour au QG Écurie <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Post-Race Live Journalist Interview Card */}
        {state.pendingInterview && (
          <div className="bg-gradient-to-br from-[#161B28] to-[#0E121B] border-2 border-[#E10600]/65 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#E10600] text-white flex items-center justify-center">
                  <Mic className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[11px] font-mono-num font-bold uppercase text-[#FF4D4D]">
                    INTERVIEW ZONE MIXTE • {state.pendingInterview.outlet}
                  </div>
                  <div className="text-xs text-slate-400">
                    {state.pendingInterview.journalist} vous tend le micro à chaud :
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-mono-num px-2.5 py-1 rounded bg-slate-800 text-amber-300 font-bold">
                {state.pendingInterview.contextBadge}
              </span>
            </div>
            <blockquote className="text-sm font-semibold text-white bg-[#090B10]/80 border-l-4 border-[#E10600] px-4 py-2.5 rounded-r-xl">
              « {state.pendingInterview.question} »
            </blockquote>
            <div className="grid md:grid-cols-2 gap-2.5">
              {state.pendingInterview.options.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => onAnswerInterview(opt.id)}
                  className="text-left bg-[#0B0E15] hover:bg-[#1A2132] border border-slate-700 hover:border-white rounded-xl p-3 transition-all cursor-pointer flex flex-col justify-between gap-2"
                >
                  <div>
                    <span className="text-[10px] font-mono-num uppercase font-bold px-2 py-0.5 rounded bg-slate-800 text-sky-300">
                      {opt.toneLabel}
                    </span>
                    <p className="text-xs text-slate-200 mt-1.5">{opt.text}</p>
                  </div>
                  <div className="text-[10px] font-mono-num text-emerald-400 pt-1.5 border-t border-slate-800">
                    {opt.effectsSummary}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Podium Cards */}
        <div className="grid md:grid-cols-3 gap-4">
          {podium.map((res, idx) => {
            const drv = driverMap.get(res.driverId)!;
            const tm = teamMap.get(res.teamId)!;
            const medals = ['🥇 VAINQUEUR', '🥈 2ÈME PLACE', '🥉 3ÈME PLACE'];
            return (
              <div
                key={res.driverId}
                className="bg-[#11151E] border border-slate-800 rounded-2xl p-4 relative overflow-hidden"
              >
                <div
                  className="absolute top-0 left-0 right-0 h-1"
                  style={{ backgroundColor: tm.color }}
                />
                <div className="flex items-center justify-between text-xs font-mono-num mb-2">
                  <span className="font-bold text-amber-300">{medals[idx]}</span>
                  <span className="text-emerald-400 font-bold">+{res.points} pts</span>
                </div>
                <div className="font-display font-black text-xl text-white flex items-center gap-2">
                  <CountryFlag code={drv.flag} size="sm" /> {drv.firstName} {drv.lastName}
                </div>
                <div className="text-xs text-slate-400">{tm.name}</div>
                <div className="flex items-center justify-between text-xs font-mono-num mt-3 pt-2.5 border-t border-slate-800">
                  <span className="text-slate-300">
                    {idx === 0 ? `${circuit.laps} tours` : formatGap(res.gapToLeader)}
                  </span>
                  <span className="text-slate-400">
                    Grille P{res.gridPosition} ({res.positionsGained >= 0 ? `+${res.positionsGained}` : res.positionsGained})
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Press GP Ratings (/10) Breakdown Card */}
        <div className="grid lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-[#11151E] border border-slate-800 rounded-2xl p-5 space-y-3">
            <h2 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" /> Notes Presse du GP (/10) — Tes Pilotes
            </h2>
            <div className="space-y-3">
              {myGrades.map((g) => {
                const drv = driverMap.get(g.driverId)!;
                const tm = teamMap.get(g.teamId)!;
                return (
                  <div key={g.driverId} className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-6 rounded-full" style={{ backgroundColor: tm.color }} />
                        <div>
                          <div className="font-bold text-sm text-white flex items-center gap-1.5">
                            <CountryFlag code={drv.flag} size="xs" /> {drv.firstName} {drv.lastName}
                          </div>
                          <div className="text-[11px] text-slate-400">{g.verdict}</div>
                        </div>
                      </div>
                      <div
                        className={`font-mono-num font-black text-2xl px-3 py-1 rounded-lg border ${
                          g.overall >= 8.5
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : g.overall >= 7.0
                            ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                            : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                        }`}
                      >
                        {g.overall.toFixed(1)}<span className="text-xs opacity-70">/10</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 text-center font-mono-num text-[10px]">
                      {[
                        ['Qualif', g.qualiScore],
                        ['Course', g.raceScore],
                        ['Racecraft', g.racecraftScore],
                        ['Propreté', g.cleanScore],
                        ['Coéquipier', g.teammateScore],
                      ].map(([lbl, val]) => (
                        <div key={lbl as string} className="bg-[#11151E] py-1.5 rounded border border-slate-800">
                          <div className="text-slate-500">{lbl}</div>
                          <div className="font-bold text-white">{Number(val).toFixed(1)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#11151E] border border-slate-800 rounded-2xl p-5 space-y-3">
            <h2 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" /> Top 5 Notes Presse & Pilote du Jour
            </h2>
            <div className="space-y-1.5">
              {pressGrades.slice(0, 5).map((g, idx) => {
                const drv = driverMap.get(g.driverId)!;
                const tm = teamMap.get(g.teamId)!;
                return (
                  <div
                    key={g.driverId}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs ${
                      idx === 0
                        ? 'bg-amber-500/10 border-amber-400/50'
                        : 'bg-[#0B0E15] border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-slate-400 font-bold w-4">#{idx + 1}</span>
                      <span className="w-1 h-4 rounded-full" style={{ backgroundColor: tm.color }} />
                      <span className="font-bold text-white">
                        {drv.firstName} {drv.lastName}
                      </span>
                      {idx === 0 && (
                        <span className="text-[9px] font-mono-num px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black">
                          DOTD
                        </span>
                      )}
                    </div>
                    <span className="font-mono-num font-black text-emerald-400">
                      {g.overall.toFixed(1)}/10
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Full Telemetry Suite (Chronos, Gaps, Tire Wear, 20-car Stint Gantt!) */}
        <RaceTelemetrySuite
          lapHistory={summary.lapHistory}
          totalLaps={circuit.laps}
          drivers={state.drivers}
          teams={state.teams}
          defaultDriverIds={defaultTelemetryDrivers}
          summary={summary}
        />

        {/* Full Official Classification Table */}
        <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-5">
          <h2 className="font-display font-bold text-base uppercase text-white mb-3 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" /> Classement Complet & Relais
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left font-mono-num">
              <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-2">Pos</th>
                  <th className="py-2 pr-3 font-sans">Pilote</th>
                  <th className="py-2 pr-2 text-center">Grille</th>
                  <th className="py-2 pr-3">Écart / Statut</th>
                  <th className="py-2 pr-3">Meill. Tour</th>
                  <th className="py-2 pr-3">Rythme Moy.</th>
                  <th className="py-2 pr-3">Stratégie</th>
                  <th className="py-2 pr-2 text-center">Dépas.</th>
                  <th className="py-2 text-right">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {summary.results.map((res) => {
                  const drv = driverMap.get(res.driverId)!;
                  const tm = teamMap.get(res.teamId)!;
                  const isMine =
                    state.mode === 'driver'
                      ? res.driverId === state.playerDriverId
                      : res.teamId === state.playerTeamId;

                  return (
                    <tr key={res.driverId} className={isMine ? 'bg-[#E10600]/12 font-bold' : ''}>
                      <td className="py-2 pr-2 text-white font-bold">
                        {res.dnf ? 'DNF' : `P${res.position}`}
                      </td>
                      <td className="py-2 pr-3 font-sans">
                        <div className="flex items-center gap-2">
                          <span className="w-1 h-4 rounded-full" style={{ backgroundColor: tm.color }} />
                          <span className="text-white">
                            {drv.firstName} {drv.lastName}
                          </span>
                          <span className="text-[10px] text-slate-500 hidden sm:inline">
                            {tm.shortName}
                          </span>
                        </div>
                      </td>
                      <td className="py-2 pr-2 text-center">
                        <span className="text-slate-400">P{res.gridPosition}</span>{' '}
                        <span
                          className={`text-[10px] ${
                            res.positionsGained > 0
                              ? 'text-emerald-400'
                              : res.positionsGained < 0
                              ? 'text-rose-400'
                              : 'text-slate-500'
                          }`}
                        >
                          ({res.positionsGained > 0 ? `+${res.positionsGained}` : res.positionsGained})
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-slate-300">
                        {res.dnf ? (
                          <span className="text-rose-400">{res.dnfReason}</span>
                        ) : res.position === 1 ? (
                          'VAINQUEUR'
                        ) : (
                          formatGap(res.gapToLeader)
                        )}
                        {res.timePenaltySec && res.timePenaltySec > 0 ? (
                          <span className="ml-1.5 text-[10px] px-1 rounded bg-rose-500/25 text-rose-300">
                            +{res.timePenaltySec}s FIA
                          </span>
                        ) : null}
                      </td>
                      <td
                        className={`py-2 pr-3 ${
                          res.fastestLapBonus ? 'text-purple-400 font-bold' : 'text-slate-300'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1">
                          {res.fastestLapBonus && <Zap className="w-3 h-3" />}
                          {formatLapTime(res.bestLapTime)}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-slate-400">{formatLapTime(res.avgLapTime)}</td>
                      <td className="py-2 pr-3">
                        <div className="flex items-center gap-1">
                          {res.stints.map((st, idx) => (
                            <span
                              key={idx}
                              className="w-4 h-4 rounded-full text-[9px] leading-4 text-center font-black border"
                              style={{
                                borderColor: TIRE_SPECS[st.compound].color,
                                color: TIRE_SPECS[st.compound].color,
                              }}
                              title={`${TIRE_SPECS[st.compound].label} (${st.lapsCount}t)`}
                            >
                              {TIRE_SPECS[st.compound].short}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-2 pr-2 text-center text-slate-300">{res.overtakesMade}</td>
                      <td className="py-2 text-right font-bold text-emerald-400">
                        {res.points > 0 ? `+${res.points}` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* 2D Accelerated Race Replay Timeline */}
        <RaceReplay2D
          circuit={circuit}
          summary={summary}
          drivers={state.drivers}
          teams={state.teams}
          highlightedDriverIds={
            state.playerDriverId
              ? [state.playerDriverId]
              : state.drivers.filter((d) => d.teamId === state.playerTeamId).map((d) => d.id)
          }
        />

        <div className="flex justify-end">
          <button
            onClick={onContinueToHub}
            className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-display font-bold uppercase tracking-wider text-xs flex items-center gap-2 cursor-pointer"
          >
            <Award className="w-4 h-4" /> Valider & Poursuivre la Saison
          </button>
        </div>
      </div>
    </div>
  );
};
