import React, { useEffect, useMemo, useState } from 'react';
import { Film, Pause, Play, RotateCcw } from 'lucide-react';
import { formatGap, TIRE_SPECS } from '../data/constants';
import {
  Circuit,
  CompletedRaceSummary,
  Driver,
  RaceCarState,
  RaceFlag,
  Team,
} from '../types/f1';
import { TrackMap2D } from './TrackMap2D';

interface RaceReplay2DProps {
  circuit: Circuit;
  summary: CompletedRaceSummary;
  drivers: Driver[];
  teams: Team[];
  highlightedDriverIds: string[];
}

export const RaceReplay2D: React.FC<RaceReplay2DProps> = ({
  circuit,
  summary,
  drivers,
  teams,
  highlightedDriverIds,
}) => {
  const maxLap = useMemo(() => {
    const fromHistory = summary.lapHistory.reduce((m, h) => Math.max(m, h.lap), 1);
    return Math.max(1, fromHistory);
  }, [summary.lapHistory]);

  const [replayTime, setReplayTime] = useState(1); // continuous lap float 1..maxLap
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 3 | 6>(3);

  const driversMap = useMemo(() => new Map(drivers.map((d) => [d.id, d])), [drivers]);
  const teamsMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  // Index lap history by lap number for instant lookup
  const byLap = useMemo(() => {
    const map = new Map<number, typeof summary.lapHistory>();
    summary.lapHistory.forEach((h) => {
      const arr = map.get(h.lap) ?? [];
      arr.push(h);
      map.set(h.lap, arr);
    });
    return map;
  }, [summary.lapHistory]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setReplayTime((prev) => {
        const next = prev + 0.055 * speed;
        if (next >= maxLap) {
          setPlaying(false);
          return maxLap;
        }
        return next;
      });
    }, 50);
    return () => window.clearInterval(id);
  }, [playing, speed, maxLap]);

  const currentLapInt = Math.max(1, Math.min(maxLap, Math.floor(replayTime)));
  const fracInLap = replayTime - Math.floor(replayTime);

  const { replayCars, activeFlag, pitEventsThisLap } = useMemo(() => {
    const entries = byLap.get(currentLapInt) ?? byLap.get(1) ?? [];
    const seen = new Set<string>();
    const sorted = [...entries]
      .sort((a, b) => a.position - b.position)
      .filter((h) => {
        if (seen.has(h.driverId)) return false;
        seen.add(h.driverId);
        return true;
      });
    const flag: RaceFlag = sorted[0]?.flag ?? 'GREEN';
    const pits: string[] = [];

    const cars: RaceCarState[] = sorted.map((h) => {
      const drv = driversMap.get(h.driverId);
      if (h.pitStop && drv) pits.push(drv.code);
      // Map leader to fracInLap, others staggered smoothly behind by their gapToLeader!
      const lapTimeRef = Math.max(60, h.lapTime || circuit.baseLapSec);
      const progress = (((fracInLap - h.gapToLeader / lapTimeRef) % 1) + 1) % 1;
      return {
        driverId: h.driverId,
        teamId: drv?.teamId ?? summary.results.find((r) => r.driverId === h.driverId)?.teamId ?? teams[0].id,
        position: h.position,
        gridPosition: h.position,
        lap: h.lap,
        trackProgress: progress,
        totalDistance: h.lap + progress,
        totalTimeSec: 0,
        lastLapTime: h.lapTime,
        bestLapTime: null,
        lastS1: h.s1,
        lastS2: h.s2,
        lastS3: h.s3,
        gapToLeader: h.gapToLeader,
        gapToAhead: 0,
        compound: h.tireCompound,
        tireLife: h.tireLife,
        tireTemp: 95,
        tireAge: 0,
        fuelKg: h.fuelKg,
        ersPct: h.ersPct,
        pushMode: 'BALANCED',
        ersMode: 'BALANCED',
        fuelMode: 'STANDARD',
        teamOrder: 'FREE',
        pitPending: false,
        nextCompound: h.tireCompound,
        inPit: h.pitStop,
        pitTimerSec: 0,
        pitStops: 0,
        stints: [],
        drsActive: false,
        dnf: false,
        finished: false,
        setupConfidence: 85,
        aiPlannedStops: [],
        overtakesMade: 0,
        usedDryCompounds: [],
        timePenaltySec: 0,
        frontWingDamage: 0,
        grainingPct: 0,
        brakeTemp: 550,
      };
    });

    return { replayCars: cars, activeFlag: flag, pitEventsThisLap: pits };
  }, [byLap, currentLapInt, fracInLap, circuit.baseLapSec, driversMap, summary.results, teams]);

  if (summary.lapHistory.length === 0) return null;

  return (
    <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
            <Film className="w-4 h-4 text-[#E10600]" /> Replay 2D Accéléré sur Timeline (Tour {currentLapInt} / {maxLap})
          </h3>
          <p className="text-xs text-slate-400">
            Revois comment les Safety Cars, les arrêts aux stands et les dépassements ont fait basculer la course !
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (replayTime >= maxLap) setReplayTime(1);
              setPlaying((p) => !p);
            }}
            className="px-3.5 py-1.5 rounded-lg bg-[#E10600] hover:bg-red-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            {playing ? 'Pause' : 'Lire Replay'}
          </button>
          <button
            onClick={() => {
              setPlaying(false);
              setReplayTime(1);
            }}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            title="Retour au Tour 1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <div className="flex bg-[#0B0E15] p-0.5 rounded-lg border border-slate-800 font-mono-num text-xs">
            {([1, 3, 6] as const).map((sp) => (
              <button
                key={sp}
                onClick={() => setSpeed(sp)}
                className={`px-2 py-1 rounded font-bold cursor-pointer ${
                  speed === sp ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {sp}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Timeline Scrubber */}
      <div className="bg-[#0B0E15] border border-slate-800 rounded-xl px-4 py-2.5 space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-mono-num">
          <span className="text-slate-400">
            Tour <strong className="text-white">{currentLapInt}</strong> / {maxLap}
          </span>
          <div className="flex items-center gap-2">
            {activeFlag !== 'GREEN' && (
              <span className="px-2 py-0.5 rounded bg-yellow-400 text-slate-950 font-black text-[10px]">
                {activeFlag}
              </span>
            )}
            {pitEventsThisLap.length > 0 && (
              <span className="text-amber-300">
                🔧 Stands ce tour : {pitEventsThisLap.slice(0, 5).join(', ')}
              </span>
            )}
          </div>
        </div>
        <input
          type="range"
          min={1}
          max={maxLap}
          step={0.1}
          value={replayTime}
          onChange={(e) => {
            setPlaying(false);
            setReplayTime(Number(e.target.value));
          }}
          className="w-full accent-[#E10600] cursor-pointer"
        />
      </div>

      <div className="grid lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-8 bg-[#0B0E15] border border-slate-800/80 rounded-xl p-2 min-h-[300px]">
          <TrackMap2D
            circuit={circuit}
            cars={replayCars}
            teamsMap={teamsMap}
            driversMap={driversMap}
            highlightedDriverIds={highlightedDriverIds}
            flag={activeFlag}
          />
        </div>

        {/* Synchronized Top 10 Snapshot */}
        <div className="lg:col-span-4 bg-[#0B0E15] border border-slate-800/80 rounded-xl p-3 space-y-1.5">
          <div className="text-[11px] font-mono-num font-bold uppercase text-slate-400 mb-1">
            Top 10 au Tour {currentLapInt}
          </div>
          {replayCars.slice(0, 10).map((c) => {
            const drv = driversMap.get(c.driverId);
            const tm = teamsMap.get(c.teamId);
            const isMine = highlightedDriverIds.includes(c.driverId);
            return (
              <div
                key={c.driverId}
                className={`flex items-center justify-between px-2 py-1 rounded text-xs font-mono-num ${
                  isMine ? 'bg-[#E10600]/20 text-white font-bold' : 'text-slate-300'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <span className="w-4 text-slate-500">{c.position}</span>
                  <span className="w-1 h-3.5 rounded-full" style={{ backgroundColor: tm?.color ?? '#fff' }} />
                  <span>{drv?.code ?? c.driverId}</span>
                  {c.inPit && <span className="text-[9px] text-amber-300 font-bold">PIT</span>}
                </span>
                <span className="flex items-center gap-2 text-[11px]">
                  <span className="text-slate-400">
                    {c.position === 1 ? 'LEADER' : formatGap(c.gapToLeader)}
                  </span>
                  <span style={{ color: TIRE_SPECS[c.compound].color }} className="font-black">
                    {TIRE_SPECS[c.compound].short}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
