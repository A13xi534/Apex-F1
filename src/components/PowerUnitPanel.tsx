import React from 'react';
import { AlertTriangle, Cpu, RefreshCw } from 'lucide-react';
import { createFreshPuPool, PU_QUOTAS } from '../data/feederSeries';
import { Driver } from '../types/f1';
import { CountryFlag } from './CountryFlag';

interface PowerUnitPanelProps {
  drivers: Driver[];
  onReplacePart: (driverId: string, part: 'ice' | 'ers' | 'gearbox') => void;
}

export const PowerUnitPanel: React.FC<PowerUnitPanelProps> = ({ drivers, onReplacePart }) => {
  return (
    <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
            <Cpu className="w-4 h-4 text-amber-400" /> Allocation Moteur FIA (PU / ERS / Boîte)
          </h3>
          <p className="text-xs text-slate-400">
            Quota saison : 4 ICE, 2 Batteries ERS, 4 Boîtes. Au-delà de 65% d’usure, perte de puissance et risque DNF.
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {drivers.map((drv) => {
          const pool = drv.puPool ?? createFreshPuPool();
          const parts: {
            key: 'ice' | 'ers' | 'gearbox';
            label: string;
            wear: number;
            used: number;
            quota: number;
            nextPenalty: number;
          }[] = [
            {
              key: 'ice',
              label: 'Moteur Thermique (ICE)',
              wear: pool.iceWear,
              used: pool.iceUsed,
              quota: PU_QUOTAS.ice,
              nextPenalty: pool.iceUsed >= PU_QUOTAS.ice ? (pool.iceUsed === PU_QUOTAS.ice ? 10 : 5) : 0,
            },
            {
              key: 'ers',
              label: 'Système Hybride (ERS)',
              wear: pool.ersWear,
              used: pool.ersUsed,
              quota: PU_QUOTAS.ers,
              nextPenalty: pool.ersUsed >= PU_QUOTAS.ers ? (pool.ersUsed === PU_QUOTAS.ers ? 10 : 5) : 0,
            },
            {
              key: 'gearbox',
              label: 'Boîte de Vitesses (GBX)',
              wear: pool.gearboxWear,
              used: pool.gearboxUsed,
              quota: PU_QUOTAS.gearbox,
              nextPenalty: pool.gearboxUsed >= PU_QUOTAS.gearbox ? 5 : 0,
            },
          ];

          return (
            <div key={drv.id} className="bg-[#0B0E15] border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-sm text-white flex items-center gap-1.5">
                  <CountryFlag code={drv.flag} size="xs" /> {drv.firstName} {drv.lastName}{' '}
                  <span className="font-mono-num text-xs text-slate-400">({drv.code})</span>
                </div>
                {pool.pendingGridPenalty > 0 ? (
                  <span className="text-[11px] font-mono-num font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> +{pool.pendingGridPenalty} pl. Grille
                  </span>
                ) : (
                  <span className="text-[11px] font-mono-num text-emerald-400">Aucune pénalité</span>
                )}
              </div>

              <div className="space-y-2.5">
                {parts.map((p) => {
                  const health = 100 - p.wear;
                  const barColor =
                    p.wear >= 72 ? 'bg-rose-500' : p.wear >= 48 ? 'bg-amber-400' : 'bg-emerald-400';
                  return (
                    <div key={p.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <div>
                          <span className="text-slate-200 font-semibold">{p.label}</span>
                          <span className="font-mono-num text-[10px] text-slate-400 ml-2">
                            Unité {p.used}/{p.quota}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono-num font-bold ${
                              p.wear >= 72 ? 'text-rose-400' : p.wear >= 48 ? 'text-amber-300' : 'text-emerald-400'
                            }`}
                          >
                            {health}% état
                          </span>
                          <button
                            disabled={p.wear < 12}
                            onClick={() => onReplacePart(drv.id, p.key)}
                            className={`px-2 py-0.5 rounded text-[10px] font-mono-num font-bold inline-flex items-center gap-1 transition-colors ${
                              p.wear < 12
                                ? 'bg-slate-900 text-slate-600 cursor-not-allowed'
                                : p.nextPenalty > 0
                                ? 'bg-rose-600/30 hover:bg-rose-600/50 text-rose-200 border border-rose-500/40 cursor-pointer'
                                : 'bg-slate-800 hover:bg-slate-700 text-white cursor-pointer'
                            }`}
                            title={
                              p.nextPenalty > 0
                                ? `Monter neuf (+${p.nextPenalty} places de pénalité)`
                                : 'Monter neuf (dans le quota FIA)'
                            }
                          >
                            <RefreshCw className="w-2.5 h-2.5" />
                            {p.nextPenalty > 0 ? `Neuf (+${p.nextPenalty}pl)` : 'Neuf'}
                          </button>
                        </div>
                      </div>
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div className={`h-full ${barColor} transition-all`} style={{ width: `${health}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
