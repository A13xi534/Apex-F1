import React from 'react';
import { CheckCircle2, Cpu, FlaskConical, Gauge, ShieldCheck, X } from 'lucide-react';
import { getCarOverall } from '../data/constants';
import { CareerState } from '../types/f1';

interface PreSeasonTestingModalProps {
  state: CareerState;
  onRunTestDay: (program: 'AERO' | 'RELIABILITY' | 'PACE') => void;
  onClose: () => void;
}

export const PreSeasonTestingModal: React.FC<PreSeasonTestingModalProps> = ({
  state,
  onRunTestDay,
  onClose,
}) => {
  const test = state.preSeasonTest;
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const sortedGrid = [...state.teams].sort((a, b) => getCarOverall(b.car) - getCarOverall(a.car));

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-4xl bg-[#11151E] border border-sky-500/40 rounded-2xl p-6 space-y-5 shadow-2xl my-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-mono-num uppercase text-sky-400 font-bold flex items-center gap-1.5">
              <FlaskConical className="w-4 h-4" /> ESSAIS HIVERNAUX OFFICIELS — SAKHIR (BAHREÏN) • SAISON {test.season}
            </div>
            <h2 className="font-display font-black text-2xl text-white mt-0.5">
              {test.completed
                ? `Essais Hivernaux ${test.season} Terminés !`
                : `Programme d’Essais — Jour ${test.day} / 3 (${team.shortName})`}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Choisis ton programme quotidien pour corréler ta monoplace, débloquer la fiabilité et jauger les forces cachées du plateau.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3-Day Progress Bar */}
        <div className="grid grid-cols-3 gap-2 font-mono-num text-xs">
          {[1, 2, 3].map((d) => {
            const done = test.day > d || test.completed;
            const cur = test.day === d && !test.completed;
            return (
              <div
                key={d}
                className={`px-3 py-2 rounded-xl border flex items-center justify-between ${
                  done
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : cur
                    ? 'bg-sky-500/20 border-sky-400 text-white font-bold'
                    : 'bg-[#0B0E15] border-slate-800 text-slate-500'
                }`}
              >
                <span>JOUR {d}</span>
                <span>{done ? '✓ Validé' : cur ? 'En cours' : 'En attente'}</span>
              </div>
            );
          })}
        </div>

        {!test.completed ? (
          <div className="grid md:grid-cols-3 gap-3">
            {(
              [
                {
                  id: 'AERO' as const,
                  title: 'Corrélation Aéro & CFD',
                  icon: Cpu,
                  desc: 'Peinture flow-vis et râteaux de capteurs sur la monoplace.',
                  fx: '+0.8 Aéro Rapide • +0.6 Aéro Lente • +3% Setup GP #1',
                  cls: 'hover:border-sky-400',
                },
                {
                  id: 'RELIABILITY' as const,
                  title: 'Longs Relais & Fiabilité',
                  icon: ShieldCheck,
                  desc: 'Simulation de 135+ tours plein réservoir pour sécuriser le bloc moteur.',
                  fx: '+1.4 Fiabilité • +4 Complicité Ingénieur',
                  cls: 'hover:border-emerald-400',
                },
                {
                  id: 'PACE' as const,
                  title: 'Simulation Qualifs & Châssis',
                  icon: Gauge,
                  desc: 'Runs courts en gommes tendres pour trouver la limite du train avant.',
                  fx: '+0.9 Châssis • -0.05s/t GP #1 • +75 XP',
                  cls: 'hover:border-amber-400',
                },
              ]
            ).map((prog) => {
              const Icon = prog.icon;
              return (
                <button
                  key={prog.id}
                  onClick={() => onRunTestDay(prog.id)}
                  className={`text-left bg-[#0B0E15] border border-slate-700 ${prog.cls} rounded-xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition-all`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-white font-display font-bold text-sm">
                      <Icon className="w-4 h-4 text-sky-400" /> {prog.title}
                    </div>
                    <p className="text-xs text-slate-400">{prog.desc}</p>
                  </div>
                  <div className="text-[11px] font-mono-num text-emerald-400 pt-2 border-t border-slate-800">
                    {prog.fx}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="bg-emerald-500/10 border border-emerald-500/40 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-emerald-200 text-xs">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>
                Bilan Bahreïn {test.season} : <strong>Aéro +{test.aeroGain}</strong> •{' '}
                <strong>Fiabilité +{test.reliabilityGain}</strong> •{' '}
                <strong>Châssis +{test.chassisGain}</strong>. Ta monoplace est prête pour le GP #1 !
              </span>
            </div>
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-display font-bold uppercase text-xs cursor-pointer"
            >
              Direction le GP #1 →
            </button>
          </div>
        )}

        {/* Testing Log + Live Hidden Grid Pace Forecast */}
        <div className="grid md:grid-cols-12 gap-4">
          <div className="md:col-span-6 bg-[#0B0E15] border border-slate-800 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-mono-num uppercase text-slate-400 font-bold">
              Journal de Bord Bahreïn
            </div>
            {test.log.length === 0 ? (
              <div className="text-xs text-slate-500">Sélectionne le programme du Jour 1 pour lancer les essais.</div>
            ) : (
              <div className="space-y-1.5 text-xs text-slate-200">
                {test.log.map((line, i) => (
                  <div key={i} className="bg-[#11151E] border border-slate-800/80 rounded-lg px-2.5 py-1.5">
                    {line}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-6 bg-[#0B0E15] border border-slate-800 rounded-xl p-3.5 space-y-2">
            <div className="text-[11px] font-mono-num uppercase text-amber-300 font-bold">
              Hiérarchie Estimée (Chronos Essais {test.season})
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-xs font-mono-num">
              {sortedGrid.map((t, idx) => (
                <div
                  key={t.id}
                  className={`flex items-center justify-between px-2 py-1 rounded ${
                    t.id === team.id ? 'bg-[#E10600]/20 border border-[#E10600]/50 text-white font-bold' : 'bg-[#11151E] text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <span className="text-slate-500 w-4">{idx + 1}.</span>
                    <span className="w-1.5 h-3 rounded-full shrink-0" style={{ backgroundColor: t.color }} />
                    <span className="truncate">{t.shortName}</span>
                  </span>
                  <span>{getCarOverall(t.car)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
