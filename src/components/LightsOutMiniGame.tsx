import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Flag, Zap } from 'lucide-react';
import { pitWallSound } from '../engine/soundEngine';

export interface StartMiniGameOutcome {
  reactionMs: number;
  falseStart: boolean;
  tier: 'CANON' | 'BON' | 'STANDARD' | 'PATINAGE' | 'FAUX_DEPART';
  label: string;
  distanceDelta: number; // Applied immediately to player car(s)
  penaltySec: number;
}

interface LightsOutMiniGameProps {
  gpName: string;
  onComplete: (outcome: StartMiniGameOutcome) => void;
  onSkip: () => void;
}

export const LightsOutMiniGame: React.FC<LightsOutMiniGameProps> = ({
  gpName,
  onComplete,
  onSkip,
}) => {
  const [phase, setPhase] = useState<'READY' | 'COUNTING' | 'GO' | 'RESULT'>('READY');
  const [lightsLit, setLightsLit] = useState(0);
  const [result, setResult] = useState<StartMiniGameOutcome | null>(null);
  const goTimestampRef = useRef<number>(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const beginSequence = () => {
    clearTimers();
    setPhase('COUNTING');
    setLightsLit(0);
    setResult(null);

    for (let i = 1; i <= 5; i++) {
      const id = window.setTimeout(() => {
        setLightsLit(i);
        pitWallSound.playBoxConfirm();
      }, i * 520);
      timersRef.current.push(id);
    }

    const holdMs = 700 + Math.round(Math.random() * 1450);
    const goId = window.setTimeout(() => {
      setLightsLit(0);
      setPhase('GO');
      goTimestampRef.current = performance.now();
      pitWallSound.playLightsOut();
    }, 5 * 520 + holdMs);
    timersRef.current.push(goId);
  };

  const handleTrigger = useCallback(() => {
    if (phase === 'COUNTING') {
      clearTimers();
      const outcome: StartMiniGameOutcome = {
        reactionMs: 0,
        falseStart: true,
        tier: 'FAUX_DEPART',
        label: 'FAUX DÉPART ! (+5s Pénalité FIA)',
        distanceDelta: -0.002,
        penaltySec: 5,
      };
      setResult(outcome);
      setPhase('RESULT');
      pitWallSound.playAlertSiren(true);
      window.setTimeout(() => onComplete(outcome), 1300);
      return;
    }

    if (phase === 'GO') {
      const ms = Math.round(performance.now() - goTimestampRef.current);
      let outcome: StartMiniGameOutcome;
      if (ms <= 245) {
        outcome = {
          reactionMs: ms,
          falseStart: false,
          tier: 'CANON',
          label: `DÉPART CANON ! (${ms} ms) — +2 places au Virage 1 !`,
          distanceDelta: 0.013,
          penaltySec: 0,
        };
      } else if (ms <= 365) {
        outcome = {
          reactionMs: ms,
          falseStart: false,
          tier: 'BON',
          label: `BON DÉPART (${ms} ms) — Envol propre (+1 place)`,
          distanceDelta: 0.006,
          penaltySec: 0,
        };
      } else if (ms <= 520) {
        outcome = {
          reactionMs: ms,
          falseStart: false,
          tier: 'STANDARD',
          label: `DÉPART STANDARD (${ms} ms) — Position maintenue`,
          distanceDelta: 0,
          penaltySec: 0,
        };
      } else {
        outcome = {
          reactionMs: ms,
          falseStart: false,
          tier: 'PATINAGE',
          label: `PATINAGE (${ms} ms) — Départ lent (-1 place)`,
          distanceDelta: -0.006,
          penaltySec: 0,
        };
      }
      setResult(outcome);
      setPhase('RESULT');
      window.setTimeout(() => onComplete(outcome), 1250);
    }
  }, [phase, onComplete]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (phase === 'READY') beginSequence();
        else if (phase === 'COUNTING' || phase === 'GO') handleTrigger();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, handleTrigger]);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="my-auto w-full max-w-xl bg-[#11151E] border-2 border-slate-700 rounded-2xl p-4 sm:p-6 space-y-5 shadow-2xl animate-modal-pop">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono-num uppercase text-[#E10600] font-bold flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" /> MINI-JEU DÉPART FIA • EXTINCTION DES FEUX
            </div>
            <h2 className="font-display font-black text-xl text-white">{gpName}</h2>
          </div>
          <button
            onClick={() => {
              clearTimers();
              onSkip();
            }}
            className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            Passer (Départ Auto)
          </button>
        </div>

        {/* Authentic 5-Light FIA Gantry */}
        <div className="bg-[#090B10] border border-slate-800 rounded-2xl p-5 flex items-center justify-center gap-4">
          {[1, 2, 3, 4, 5].map((idx) => {
            const on = lightsLit >= idx;
            return (
              <div
                key={idx}
                className="flex flex-col gap-2 bg-[#141821] p-2.5 rounded-xl border border-slate-800"
              >
                <div
                  className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full transition-all duration-75 ${
                    on
                      ? 'bg-[#FF1E00] shadow-[0_0_24px_#FF1E00]'
                      : 'bg-slate-900 border border-slate-800'
                  }`}
                />
                <div
                  className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full transition-all duration-75 ${
                    on
                      ? 'bg-[#FF1E00] shadow-[0_0_24px_#FF1E00]'
                      : 'bg-slate-900 border border-slate-800'
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* Action Zone */}
        {phase === 'READY' && (
          <div className="space-y-3 text-center">
            <p className="text-xs text-slate-400">
              Les 5 feux rouges vont s’allumer puis s’éteindre à un instant aléatoire. Appuie sur{' '}
              <strong className="text-white">ESPACE</strong> ou clique dès l’extinction ! Attention au faux départ (+5s).
            </p>
            <button
              onClick={beginSequence}
              className="w-full py-3.5 rounded-xl bg-[#E10600] hover:bg-red-600 text-white font-display font-black uppercase tracking-wider text-sm cursor-pointer"
            >
              Mettre les gaz & Lancer la procédure de départ (ESPACE)
            </button>
          </div>
        )}

        {(phase === 'COUNTING' || phase === 'GO') && (
          <button
            onPointerDown={(e) => {
              e.preventDefault();
              handleTrigger();
            }}
            className={`w-full py-6 sm:py-5 rounded-xl font-display font-black uppercase tracking-wider text-base sm:text-lg cursor-pointer transition-all touch-gamepad-btn ${
              phase === 'GO'
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 scale-[1.01] shadow-lg shadow-emerald-500/40'
                : 'bg-slate-800 border-2 border-red-500/60 text-red-300'
            }`}
          >
            {phase === 'GO' ? '🟢 FEUX ÉTEINTS — DÉCOLLEZ ! (TAP / ESPACE)' : '⏳ ATTENDEZ L’EXTINCTION DES FEUX...'}
          </button>
        )}

        {phase === 'RESULT' && result && (
          <div
            className={`p-4 rounded-xl border text-center font-display font-bold text-base flex items-center justify-center gap-2 ${
              result.tier === 'CANON' || result.tier === 'BON'
                ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                : result.tier === 'STANDARD'
                ? 'bg-sky-500/15 border-sky-500/50 text-sky-200'
                : 'bg-rose-500/15 border-rose-500/50 text-rose-300'
            }`}
          >
            <Flag className="w-5 h-5" />
            <span>{result.label}</span>
          </div>
        )}
      </div>
    </div>
  );
};
