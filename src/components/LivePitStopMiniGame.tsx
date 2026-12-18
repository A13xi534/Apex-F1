import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Wrench } from 'lucide-react';
import { TIRE_SPECS } from '../data/constants';
import { TireCompound } from '../types/f1';

type ArrowDir = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

const DIR_META: Record<ArrowDir, { symbol: string; keys: string[]; label: string }> = {
  UP: { symbol: '↑', keys: ['ArrowUp', 'w', 'W', 'z', 'Z'], label: 'Haut' },
  DOWN: { symbol: '↓', keys: ['ArrowDown', 's', 'S'], label: 'Bas' },
  LEFT: { symbol: '←', keys: ['ArrowLeft', 'a', 'A', 'q', 'Q'], label: 'Gauche' },
  RIGHT: { symbol: '→', keys: ['ArrowRight', 'd', 'D'], label: 'Droite' },
};

const STEP_LABELS = [
  'Cric Avant',
  'Roue Av-G',
  'Roue Av-D',
  'Roue Ar-G',
  'Roue Ar-D',
  'Feu Vert !',
];

export interface LivePitStopOutcome {
  driverId: string;
  stopTimeSec: number;
  pitTimerDeltaSec: number; // Negative = faster undercut, positive = slow stop
  mistakes: number;
  summaryText: string;
}

interface LivePitStopMiniGameProps {
  driverId: string;
  driverName: string;
  teamColor: string;
  oldCompound: TireCompound;
  newCompound: TireCompound;
  onComplete: (outcome: LivePitStopOutcome) => void;
  onSkip: () => void;
}

export const LivePitStopMiniGame: React.FC<LivePitStopMiniGameProps> = ({
  driverId,
  driverName,
  teamColor,
  oldCompound,
  newCompound,
  onComplete,
  onSkip,
}) => {
  const sequence = useMemo<ArrowDir[]>(() => {
    const dirs: ArrowDir[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
    return Array.from({ length: 6 }, () => dirs[Math.floor(Math.random() * dirs.length)]);
  }, []);

  const [stepIdx, setStepIdx] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [flashErr, setFlashErr] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const startRef = useRef<number>(performance.now());
  const finishedRef = useRef(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!finishedRef.current) {
        setElapsedMs(performance.now() - startRef.current);
      }
    }, 35);
    return () => window.clearInterval(id);
  }, []);

  const handleDirInput = (dir: ArrowDir) => {
    if (finishedRef.current) return;
    const expected = sequence[stepIdx];
    if (dir === expected) {
      const next = stepIdx + 1;
      setStepIdx(next);
      if (next >= sequence.length) {
        finishedRef.current = true;
        const rawSec = (performance.now() - startRef.current) / 1000;
        const finalSec = +(rawSec + mistakes * 0.45).toFixed(2);
        let delta = 0;
        let label = '';
        if (finalSec <= 2.3 && mistakes === 0) {
          delta = -1.4;
          label = `⚡ ARRÊT RECORD (${finalSec.toFixed(2)}s) ! -1.4s gagnées aux stands !`;
        } else if (finalSec <= 3.25) {
          delta = -0.5;
          label = `✅ Arrêt propre (${finalSec.toFixed(2)}s) : -0.5s gagnées !`;
        } else if (finalSec <= 4.35) {
          delta = 0;
          label = `🔧 Arrêt standard (${finalSec.toFixed(2)}s).`;
        } else {
          delta = 1.8;
          label = `⚠️ Écrou récalcitrant (${finalSec.toFixed(2)}s) : +1.8s perdues aux stands !`;
        }
        onComplete({
          driverId,
          stopTimeSec: finalSec,
          pitTimerDeltaSec: delta,
          mistakes,
          summaryText: label,
        });
      }
    } else {
      setMistakes((m) => m + 1);
      setFlashErr(true);
      window.setTimeout(() => setFlashErr(false), 180);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const matched = (Object.keys(DIR_META) as ArrowDir[]).find((d) =>
        DIR_META[d].keys.includes(e.key)
      );
      if (!matched) return;
      e.preventDefault();
      handleDirInput(matched);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const liveSec = ((elapsedMs / 1000) + mistakes * 0.45).toFixed(2);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div
        className={`my-auto w-full max-w-lg bg-[#11151E] border-2 rounded-2xl p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl transition-colors animate-modal-pop ${
          flashErr ? 'border-rose-500 bg-rose-950/30' : 'border-amber-400'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-10 rounded-full" style={{ backgroundColor: teamColor }} />
            <div>
              <div className="text-[11px] font-mono-num uppercase text-amber-300 font-black flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5" /> BOX BOX ! ARRÊT AUX STANDS MANUEL LIVE
              </div>
              <div className="font-display font-black text-base sm:text-lg text-white">
                {driverName} — {TIRE_SPECS[oldCompound].short} →{' '}
                <span style={{ color: TIRE_SPECS[newCompound].color }}>
                  {TIRE_SPECS[newCompound].label}
                </span>
              </div>
            </div>
          </div>

          <div className="text-right font-mono-num">
            <div className="text-[10px] text-slate-400">CHRONO</div>
            <div className="text-2xl font-black text-amber-300">{liveSec}s</div>
          </div>
        </div>

        <p className="text-xs text-slate-300">
          Tape la séquence au <strong>Pad Tactile</strong> ci-dessous ou au clavier (<strong>Flèches / ZQSD</strong>) ! Vise sous <strong>2.30s</strong> pour un undercut éclair (<code>-1.4s</code>).
        </p>

        {/* 6-Step Crew Sequence */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {sequence.map((dir, i) => {
            const done = i < stepIdx;
            const current = i === stepIdx;
            return (
              <button
                key={i}
                onPointerDown={(e) => {
                  e.preventDefault();
                  if (current) handleDirInput(dir);
                }}
                className={`rounded-xl p-2.5 border-2 flex flex-col items-center justify-center gap-1 transition-all touch-gamepad-btn ${
                  done
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                    : current
                    ? 'bg-amber-400 border-white text-slate-950 scale-105 shadow-lg shadow-amber-500/30 cursor-pointer'
                    : 'bg-[#0B0E15] border-slate-800 text-slate-500'
                }`}
              >
                <span className="text-2xl font-black leading-none">{DIR_META[dir].symbol}</span>
                <span className="text-[9px] font-mono-num font-bold text-center leading-tight">
                  {STEP_LABELS[i]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Ergonomic Mobile Touch D-Pad (instant zero-latency pointer response) */}
        <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3">
          <div className="text-[10px] font-mono-num uppercase text-slate-400 text-center mb-2">
            PAD TACTILE / CLAVIER — EXÉCUTION MÉCANICIENS
          </div>
          <div className="grid grid-cols-3 gap-2 max-w-[260px] mx-auto">
            <div />
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                handleDirInput('UP');
              }}
              className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-amber-400 active:text-slate-950 border border-slate-600 text-white text-2xl font-black flex items-center justify-center cursor-pointer touch-gamepad-btn"
              aria-label="Haut"
            >
              ↑
            </button>
            <div />
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                handleDirInput('LEFT');
              }}
              className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-amber-400 active:text-slate-950 border border-slate-600 text-white text-2xl font-black flex items-center justify-center cursor-pointer touch-gamepad-btn"
              aria-label="Gauche"
            >
              ←
            </button>
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                handleDirInput('DOWN');
              }}
              className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-amber-400 active:text-slate-950 border border-slate-600 text-white text-2xl font-black flex items-center justify-center cursor-pointer touch-gamepad-btn"
              aria-label="Bas"
            >
              ↓
            </button>
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                handleDirInput('RIGHT');
              }}
              className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-amber-400 active:text-slate-950 border border-slate-600 text-white text-2xl font-black flex items-center justify-center cursor-pointer touch-gamepad-btn"
              aria-label="Droite"
            >
              →
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-800">
          <span className="text-xs font-mono-num text-slate-400">
            Erreurs : <strong className={mistakes > 0 ? 'text-rose-400' : 'text-emerald-400'}>{mistakes}</strong> (+0.45s/erreur)
          </span>
          <button
            onClick={onSkip}
            className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
          >
            Auto-Crew (Passer)
          </button>
        </div>
      </div>
    </div>
  );
};
