import React, { useMemo } from 'react';
import { ChevronRight, Flag, Lock, Zap } from 'lucide-react';
import { formatGap, TIRE_SPECS } from '../data/constants';
import { CareerMode, Circuit, Driver, SprintResultEntry, Team } from '../types/f1';
import { CountryFlag } from './CountryFlag';

interface SprintViewProps {
  mode: CareerMode;
  circuit: Circuit;
  teams: Team[];
  drivers: Driver[];
  playerTeamId: string;
  playerDriverId: string | null;
  sprintResults: SprintResultEntry[] | null;
  onRunSprint: () => void;
  onProceedToQualifying: () => void;
}

export const SprintView: React.FC<SprintViewProps> = ({
  mode,
  circuit,
  teams,
  drivers,
  playerTeamId,
  playerDriverId,
  sprintResults,
  onRunSprint,
  onProceedToQualifying,
}) => {
  const driverMap = useMemo(() => new Map(drivers.map((d) => [d.id, d])), [drivers]);
  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const sprintLaps = Math.max(14, Math.round(circuit.laps / 3));

  return (
    <div className="min-h-screen bg-[#090B10] text-slate-100 p-4 lg:p-6">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="bg-[#11151E] border border-orange-500/40 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-mono-num text-orange-400 font-bold uppercase flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" /> WEEKEND SPRINT FIA • MANCHE {circuit.round} • PARC FERMÉ ACTIF
            </div>
            <h1 className="font-display font-black text-xl text-white flex items-center gap-2">
              <CountryFlag code={circuit.flag} size="md" /> Course Sprint — {circuit.gpName} ({sprintLaps} tours)
            </h1>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono-num">
            <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300">EL1 ✓</span>
            <span className="text-slate-600">→</span>
            <span className="px-2.5 py-1 rounded bg-orange-500 text-slate-950 font-black">⚡ SPRINT</span>
            <span className="text-slate-600">→</span>
            <span className="px-2.5 py-1 rounded bg-slate-800/70 text-slate-400">Qualifs GP</span>
            <span className="text-slate-600">→</span>
            <span className="px-2.5 py-1 rounded bg-slate-800/70 text-slate-400">Grand Prix</span>
          </div>
        </div>

        {!sprintResults ? (
          <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-10 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-orange-500/15 border border-orange-500/40 text-orange-400 flex items-center justify-center mx-auto">
              <Zap className="w-8 h-8" />
            </div>
            <h2 className="font-display font-black text-2xl text-white">
              Sprint Shootout & Course Sprint ({sprintLaps} tours — 100 km)
            </h2>
            <p className="text-sm text-slate-400 max-w-xl mx-auto">
              Aucun arrêt aux stands obligatoire ! Les 8 premiers marquent des points précieux au championnat (8–7–6–5–4–3–2–1) avant les Qualifications du Grand Prix.
            </p>
            <div className="inline-flex items-center gap-2 text-xs font-mono-num px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300">
              <Lock className="w-3.5 h-3.5" /> Règle FIA : Setup verrouillé sous Parc Fermé
            </div>
            <div>
              <button
                onClick={onRunSprint}
                className="px-7 py-3.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-slate-950 font-display font-black uppercase tracking-wider text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Flag className="w-4 h-4" /> Lancer la Course Sprint !
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-lg uppercase text-white">
                  Classement Officiel Course Sprint (Top 8 dans les points)
                </h2>
                <p className="text-xs text-slate-400">
                  Les points Sprint ont été crédités immédiatement aux classements Pilotes & Constructeurs.
                </p>
              </div>
              <button
                onClick={onProceedToQualifying}
                className="px-5 py-2.5 rounded-xl bg-[#E10600] hover:bg-red-600 text-white font-display font-bold uppercase tracking-wider text-xs flex items-center gap-2 cursor-pointer"
              >
                Passer aux Qualifications GP (Q1–Q3) <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left font-mono-num">
                <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2 pr-2">Pos</th>
                    <th className="py-2 pr-3 font-sans">Pilote</th>
                    <th className="py-2 pr-2 text-center">Grille</th>
                    <th className="py-2 pr-3">Écart</th>
                    <th className="py-2 pr-2 text-center">Pneu</th>
                    <th className="py-2 text-right">Pts Sprint</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {sprintResults.map((res) => {
                    const drv = driverMap.get(res.driverId)!;
                    const tm = teamMap.get(res.teamId)!;
                    const isMine =
                      mode === 'driver' ? res.driverId === playerDriverId : res.teamId === playerTeamId;
                    const spec = TIRE_SPECS[res.compound];

                    return (
                      <tr key={res.driverId} className={isMine ? 'bg-orange-500/15 font-bold' : ''}>
                        <td className="py-1.5 pr-2 text-white font-bold">
                          {res.dnf ? 'DNF' : `P${res.position}`}
                        </td>
                        <td className="py-1.5 pr-3 font-sans">
                          <div className="flex items-center gap-2">
                            <span className="w-1 h-4 rounded-full" style={{ backgroundColor: tm.color }} />
                            <span className="text-white">
                              {drv.firstName} {drv.lastName}
                            </span>
                            <span className="text-[10px] text-slate-500">{tm.shortName}</span>
                          </div>
                        </td>
                        <td className="py-1.5 pr-2 text-center text-slate-400">P{res.gridPosition}</td>
                        <td className="py-1.5 pr-3 text-slate-300">
                          {res.dnf ? 'ABANDON' : res.position === 1 ? 'VAINQUEUR' : formatGap(res.gapToLeader)}
                        </td>
                        <td className="py-1.5 pr-2 text-center">
                          <span
                            className="inline-block w-4 h-4 rounded-full text-[9px] leading-4 font-black border"
                            style={{ borderColor: spec.color, color: spec.color }}
                          >
                            {spec.short}
                          </span>
                        </td>
                        <td className="py-1.5 text-right font-bold text-amber-300">
                          {res.points > 0 ? `+${res.points}` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
