import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BatteryCharging,
  CloudRain,
  FastForward,
  Flag,
  Flame,
  Fuel,
  Gauge,
  Mic,
  MicOff,
  Pause,
  Play,
  Radio,
  ShieldAlert,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { NIGHT_CIRCUIT_IDS, unlockSingleAchievement } from '../data/achievementsCatalog';
import { formatGap, formatLapTime, TIRE_SPECS, WEATHER_LABELS } from '../data/constants';
import {
  buildRaceSummary,
  DriverRadioMessageKind,
  FlashDuelChoice,
  LiveRaceState,
  predictPitRejoin,
  resolveFlashDuel,
  resolveTeamOrderPrompt,
  resumeFromRedFlag,
  sendDriverLiveRadio,
  stepLiveRace,
} from '../engine/raceEngine';
import { pitWallSound } from '../engine/soundEngine';
import {
  CareerMode,
  CircuitRecord,
  CompletedRaceSummary,
  Driver,
  ErsMode,
  FuelMode,
  PushMode,
  RaceCarState,
  Team,
  TeamOrder,
  TireCompound,
} from '../types/f1';
import { CountryFlag } from './CountryFlag';
import { CockpitTelemetryHUD } from './CockpitTelemetryHUD';
import { LightsOutMiniGame, StartMiniGameOutcome } from './LightsOutMiniGame';
import { LivePitStopMiniGame, LivePitStopOutcome } from './LivePitStopMiniGame';
import { RaceTelemetrySuite } from './TelemetryCharts';
import { PitGhostMarker, TrackMap2D } from './TrackMap2D';

interface LiveRacePitWallProps {
  initialRaceState: LiveRaceState;
  mode: CareerMode;
  teams: Team[];
  drivers: Driver[];
  existingRecord?: CircuitRecord;
  onRaceFinished: (summary: CompletedRaceSummary) => void;
}

export const LiveRacePitWall: React.FC<LiveRacePitWallProps> = ({
  initialRaceState,
  mode,
  teams,
  drivers,
  existingRecord,
  onRaceFinished,
}) => {
  const [race, setRace] = useState<LiveRaceState>(initialRaceState);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 5 | 15>(5);
  const [autoStrategy, setAutoStrategy] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [voiceOn, setVoiceOn] = useState(true);
  const [manualPitMode, setManualPitMode] = useState(true);
  const [activeManualPit, setActiveManualPit] = useState<{
    driverId: string;
    oldCompound: TireCompound;
    newCompound: TireCompound;
  } | null>(null);
  const [showStartMiniGame, setShowStartMiniGame] = useState(false);
  const [startDone, setStartDone] = useState(false);
  const [redFlagCompounds, setRedFlagCompounds] = useState<Record<string, TireCompound>>({});
  const [centerView, setCenterView] = useState<'track' | 'cockpit' | 'telemetry'>('track');
  const [mobilePitTab, setMobilePitTab] = useState<'DRIVE' | 'TIMING' | 'RADAR'>('DRIVE');
  const [managerCarFilter, setManagerCarFilter] = useState<'ALL' | 'CAR1' | 'CAR2'>('ALL');
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(
    initialRaceState.playerDriverId ??
      drivers.find((d) => d.teamId === initialRaceState.playerTeamId)?.id ??
      null
  );

  const teamsMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const driversMap = useMemo(() => new Map(drivers.map((d) => [d.id, d])), [drivers]);

  const raceRef = useRef(race);
  raceRef.current = race;
  const prevFlagRef = useRef(race.flag);
  const prevRadioCountRef = useRef(race.radioLog.length);
  const prevInPitMapRef = useRef<Record<string, boolean>>({});

  // Sync audio & French voice radio toggles
  useEffect(() => {
    pitWallSound.enabled = soundOn;
  }, [soundOn]);

  useEffect(() => {
    pitWallSound.voiceEnabled = voiceOn;
    if (!voiceOn) pitWallSound.stopSpeech();
  }, [voiceOn]);

  useEffect(() => {
    return () => pitWallSound.stopSpeech();
  }, []);

  // PC Keyboard Shortcuts (Space: Play/Pause, 1/2/3: Track/Cockpit/Telemetry)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (showStartMiniGame || activeManualPit || raceRef.current.flag === 'RED' || raceRef.current.finished) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === '1') {
        setCenterView('track');
      } else if (e.key === '2') {
        setCenterView('cockpit');
      } else if (e.key === '3') {
        setCenterView('telemetry');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showStartMiniGame, activeManualPit]);

  useEffect(() => {
    if (race.flag !== prevFlagRef.current) {
      if (race.flag === 'RED') {
        setIsPlaying(false);
        pitWallSound.playAlertSiren(true);
        pitWallSound.speakRadio('Drapeau rouge ! Rentre aux stands, changement de pneus gratuit !', true);
      } else if (race.flag === 'SC') {
        pitWallSound.playAlertSiren(false);
        pitWallSound.speakRadio('Safety Car en piste ! Fenêtre d’arrêt aux stands ouverte !', true);
      } else if (race.flag === 'VSC') {
        pitWallSound.playAlertSiren(false);
        pitWallSound.speakRadio('Virtual Safety Car déployée, respecte le delta !', true);
      } else if (race.flag === 'YELLOW') {
        pitWallSound.playAlertSiren(false);
        pitWallSound.speakRadio(
          `Drapeau jaune secteur ${race.yellowSector ?? ''}, prudence en piste !`,
          false
        );
      } else if (race.flag === 'CHEQUERED') {
        pitWallSound.playChequeredFlag();
        pitWallSound.speakRadio('Drapeau à damier ! Fin du Grand Prix !', true);
      }
      prevFlagRef.current = race.flag;
    }
  }, [race.flag, race.yellowSector]);

  useEffect(() => {
    if (race.radioLog.length > prevRadioCountRef.current) {
      const latest = race.radioLog[0];
      if (latest && (latest.type === 'STRATEGY' || latest.type === 'WEATHER' || latest.type === 'ALERT')) {
        pitWallSound.playRadioBeep();
        if (latest.type === 'WEATHER' || latest.type === 'ALERT') {
          pitWallSound.speakRadio(latest.text.replace(/[🚨⚠️💥🔧🌧️🟢🏁⚡🔥✨]/g, ''), false);
        }
      }
    }
    prevRadioCountRef.current = race.radioLog.length;
  }, [race.radioLog]);

  // Trigger Live Manual Pit Stop keyboard overlay when a controlled car enters the pit lane!
  useEffect(() => {
    const nextMap: Record<string, boolean> = {};
    race.cars.forEach((c) => {
      const isCtrl =
        mode === 'driver' && race.playerDriverId
          ? c.driverId === race.playerDriverId
          : c.teamId === race.playerTeamId;
      nextMap[c.driverId] = c.inPit;
      if (
        isCtrl &&
        manualPitMode &&
        isPlaying &&
        !activeManualPit &&
        c.inPit &&
        !prevInPitMapRef.current[c.driverId]
      ) {
        setActiveManualPit({
          driverId: c.driverId,
          oldCompound: c.compound,
          newCompound: c.nextCompound,
        });
        pitWallSound.speakRadio('Box, box ! Arrêt aux stands manuel !', true);
      }
    });
    prevInPitMapRef.current = nextMap;
  }, [race.cars, mode, race.playerDriverId, race.playerTeamId, manualPitMode, isPlaying, activeManualPit]);

  const handleManualPitComplete = (outcome: LivePitStopOutcome) => {
    setActiveManualPit(null);
    if (outcome.stopTimeSec <= 2.3 && outcome.mistakes === 0) {
      unlockSingleAchievement('fast-pitstop');
    }
    setRace((prev) => ({
      ...prev,
      cars: prev.cars.map((c) =>
        c.driverId === outcome.driverId
          ? { ...c, pitTimerSec: Math.max(2.0, +(c.pitTimerSec + outcome.pitTimerDeltaSec).toFixed(2)) }
          : c
      ),
      radioLog: [
        {
          id: `rad-mpit-${Date.now()}`,
          lap: prev.leaderLap,
          sender: 'ARRÊT MANUEL',
          text: outcome.summaryText,
          type: (outcome.pitTimerDeltaSec <= 0 ? 'STRATEGY' : 'ALERT') as 'STRATEGY' | 'ALERT',
        },
        ...prev.radioLog,
      ].slice(0, 45),
    }));
  };

  // Main real-time simulation loop (10 ticks / sec)
  useEffect(() => {
    if (
      !isPlaying ||
      race.finished ||
      race.flag === 'RED' ||
      race.activeFlashDuel ||
      race.activeTeamOrderPrompt ||
      activeManualPit
    )
      return;
    const intervalMs = 100;
    const timer = window.setInterval(() => {
      setRace((prev) => {
        if (prev.finished || prev.flag === 'RED' || prev.activeFlashDuel || prev.activeTeamOrderPrompt) return prev;
        const dtSim = speed === 1 ? 0.3 : speed === 2 ? 0.7 : speed === 5 ? 1.5 : 3.4;
        return stepLiveRace(prev, dtSim, teamsMap, driversMap, autoStrategy);
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [
    isPlaying,
    speed,
    autoStrategy,
    race.finished,
    race.flag,
    race.activeFlashDuel,
    race.activeTeamOrderPrompt,
    activeManualPit,
    teamsMap,
    driversMap,
  ]);

  const handleInstantSim = () => {
    setIsPlaying(false);
    let current = raceRef.current;
    let guard = 0;
    while (!current.finished && guard < 9000) {
      if (current.flag === 'RED') {
        current = resumeFromRedFlag(current, {});
      }
      current = stepLiveRace(current, 2.2, teamsMap, driversMap, true);
      guard++;
    }
    setRace(current);
  };

  const handleTogglePlay = () => {
    if (!isPlaying && race.elapsedSimSec === 0 && !startDone) {
      setShowStartMiniGame(true);
      return;
    }
    setIsPlaying((p) => !p);
  };

  const handleStartMiniGameComplete = (outcome: StartMiniGameOutcome) => {
    setShowStartMiniGame(false);
    setStartDone(true);
    setRace((prev) => {
      const cars = prev.cars.map((c) => {
        const isControlled =
          mode === 'driver' && prev.playerDriverId
            ? c.driverId === prev.playerDriverId
            : c.teamId === prev.playerTeamId;
        if (!isControlled) return c;
        const nextDist = c.totalDistance + outcome.distanceDelta;
        return {
          ...c,
          totalDistance: nextDist,
          trackProgress: ((nextDist % 1) + 1) % 1,
          timePenaltySec: c.timePenaltySec + outcome.penaltySec,
        };
      });
      return {
        ...prev,
        cars,
        radioLog: [
          {
            id: `start-mg-${Date.now()}`,
            lap: 1,
            sender: 'EXTINCTION DES FEUX',
            text: outcome.label,
            type: outcome.falseStart ? 'ALERT' : 'INFO',
          },
          ...prev.radioLog,
        ],
      };
    });
    setIsPlaying(true);
  };

  const handleSkipStartMiniGame = () => {
    setShowStartMiniGame(false);
    setStartDone(true);
    pitWallSound.playLightsOut();
    pitWallSound.speakRadio(`Extinction des feux à ${race.circuit.city} ! Bonne course !`, false);
    setIsPlaying(true);
  };

  const handleStandingRestart = () => {
    pitWallSound.playLightsOut();
    setRace((prev) => resumeFromRedFlag(prev, redFlagCompounds));
    setIsPlaying(true);
  };

  const controlledCars = useMemo(() => {
    return race.cars.filter((c) =>
      mode === 'driver' && race.playerDriverId
        ? c.driverId === race.playerDriverId
        : c.teamId === race.playerTeamId
    );
  }, [race.cars, mode, race.playerDriverId, race.playerTeamId]);

  const highlightedDriverIds = useMemo(
    () => controlledCars.map((c) => c.driverId),
    [controlledCars]
  );

  // Compute real-time Pit Rejoin predictions & 2D Ghost markers for player car(s)!
  const pitPredictions = useMemo(() => {
    const map = new Map<string, ReturnType<typeof predictPitRejoin>>();
    controlledCars.forEach((c) => {
      if (!c.dnf && !c.finished && race.leaderLap >= 2) {
        map.set(c.driverId, predictPitRejoin(race, c.driverId, driversMap));
      }
    });
    return map;
  }, [race, controlledCars, driversMap]);

  const pitGhosts: PitGhostMarker[] = useMemo(() => {
    const markers: PitGhostMarker[] = [];
    controlledCars.forEach((c) => {
      const pred = pitPredictions.get(c.driverId);
      const drv = driversMap.get(c.driverId);
      const tm = teamsMap.get(c.teamId);
      if (pred && drv && tm && (c.pitPending || c.tireLife < 65)) {
        markers.push({
          code: drv.code,
          progress: pred.rejoinProgress,
          color: tm.color,
          projectedPos: pred.projectedPosition,
        });
      }
    });
    return markers;
  }, [controlledCars, pitPredictions, driversMap, teamsMap]);

  const updateCarControl = (
    driverId: string,
    patch: Partial<Pick<RaceCarState, 'pushMode' | 'ersMode' | 'fuelMode' | 'pitPending' | 'nextCompound' | 'teamOrder'>>
  ) => {
    if (patch.pitPending) pitWallSound.playBoxConfirm();
    setRace((prev) => ({
      ...prev,
      cars: prev.cars.map((c) => (c.driverId === driverId ? { ...c, ...patch } : c)),
    }));
  };

  const flagStyle =
    race.flag === 'RED'
      ? 'bg-red-600 text-white animate-pulse'
      : race.flag === 'SC'
      ? 'bg-amber-400 text-slate-950 animate-pulse shadow-md shadow-amber-500/40'
      : race.flag === 'VSC'
      ? 'bg-yellow-400 text-slate-950 animate-pulse'
      : race.flag === 'YELLOW'
      ? 'bg-yellow-400 text-slate-950 animate-pulse'
      : race.flag === 'CHEQUERED'
      ? 'bg-white text-slate-950'
      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';

  const weatherMeta = WEATHER_LABELS[race.currentWeather.condition];
  const radarWindow = useMemo(() => {
    const startIdx = Math.max(0, race.leaderLap - 1);
    return race.weatherForecast.slice(startIdx, startIdx + 13);
  }, [race.weatherForecast, race.leaderLap]);
  const upcomingRainLap = useMemo(() => {
    return radarWindow.find((w) => w.lap > race.leaderLap && w.waterLevel >= 18)?.lap ?? null;
  }, [radarWindow, race.leaderLap]);

  return (
    <div className="min-h-screen bg-[#090B10] text-slate-100 flex flex-col">
      {showStartMiniGame && (
        <LightsOutMiniGame
          gpName={race.circuit.gpName}
          onComplete={handleStartMiniGameComplete}
          onSkip={handleSkipStartMiniGame}
        />
      )}
      {activeManualPit && (() => {
        const drv = driversMap.get(activeManualPit.driverId);
        const car = race.cars.find((c) => c.driverId === activeManualPit.driverId);
        const tm = car ? teamsMap.get(car.teamId) : null;
        return (
          <LivePitStopMiniGame
            driverId={activeManualPit.driverId}
            driverName={drv ? `${drv.firstName} ${drv.lastName}` : 'Pilote'}
            teamColor={tm?.color ?? '#E10600'}
            oldCompound={activeManualPit.oldCompound}
            newCompound={activeManualPit.newCompound}
            onComplete={handleManualPitComplete}
            onSkip={() => setActiveManualPit(null)}
          />
        );
      })()}
      {/* Top Broadcast Race Bar */}
      <header className="bg-[#0D1017]/95 backdrop-blur border-b border-slate-800 px-3 sm:px-4 py-2.5 safe-top flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 sticky top-0 z-30">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <CountryFlag code={race.circuit.flag} size="md" />
            <div>
              <div className="font-display font-black text-sm uppercase text-white leading-tight flex items-center gap-1.5">
                <span>{race.circuit.gpName}</span>
                {NIGHT_CIRCUIT_IDS.has(race.circuit.id) && (
                  <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-indigo-500/25 border border-indigo-400/40 text-indigo-200">
                    🌙 NUIT
                  </span>
                )}
              </div>
              <div className="text-[11px] font-mono-num text-slate-400">
                TOUR <strong className="text-white">{race.leaderLap}</strong> / {race.circuit.laps}
              </div>
            </div>
          </div>

          <span className={`px-2.5 py-1 rounded text-[11px] font-mono-num font-black uppercase ${flagStyle}`}>
            {race.flag === 'RED'
              ? '🚩 DRAPEAU ROUGE'
              : race.flag === 'SC'
              ? '🚨 SAFETY CAR'
              : race.flag === 'VSC'
              ? '⚠️ VIRTUAL SAFETY CAR'
              : race.flag === 'YELLOW'
              ? `⚠️ DRAPEAU JAUNE S${race.yellowSector ?? ''}`
              : race.flag === 'CHEQUERED'
              ? '🏁 DRAPEAU À DAMIER'
              : '🟢 PISTE VERTE'}
          </span>

          <div className="flex items-center gap-2 bg-[#141925] px-3 py-1 rounded-lg border border-slate-800 text-xs font-mono-num">
            <span>{weatherMeta.icon}</span>
            <span className={weatherMeta.color}>{weatherMeta.label}</span>
            <span className="text-slate-600">|</span>
            <CloudRain className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-white font-bold">{race.currentWeather.waterLevel}% eau</span>
            <span className="text-slate-600 hidden sm:inline">|</span>
            <span className="text-slate-400 hidden sm:inline">{race.currentWeather.trackTemp}°C</span>
            <span className="text-slate-600 hidden md:inline">|</span>
            <span className="text-emerald-300 hidden md:inline" title="Évolution adhérence piste (gommage)">
              Grip {race.trackGripPct}%
            </span>
          </div>
        </div>

        {/* Playback Controls */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto justify-between sm:justify-end">
          {!race.finished ? (
            <>
              <button
                onClick={() => setSoundOn((s) => !s)}
                className="p-1.5 rounded-lg bg-[#141925] border border-slate-800 text-slate-300 hover:text-white cursor-pointer shrink-0"
                title={soundOn ? 'Couper les sons Pit Wall' : 'Activer les sons Pit Wall'}
              >
                {soundOn ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
              </button>

              <button
                onClick={() => setVoiceOn((v) => !v)}
                className={`px-2 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1 cursor-pointer transition-colors shrink-0 ${
                  voiceOn
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-[#141925] border-slate-800 text-slate-500 hover:text-white'
                }`}
                title="Ingénieur Vocal Français (Web Speech Radio)"
              >
                {voiceOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">Voix</span>
              </button>

              <button
                onClick={() => setManualPitMode((m) => !m)}
                className={`px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold border cursor-pointer transition-colors shrink-0 ${
                  manualPitMode
                    ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                    : 'bg-[#141925] border-slate-800 text-slate-500 hover:text-white'
                }`}
                title="Jouer l’arrêt aux stands au clavier en direct quand ta voiture passe aux stands"
              >
                <span className="sm:hidden">Pit: {manualPitMode ? 'ON' : 'OFF'}</span>
                <span className="hidden sm:inline">Pit Manuel: {manualPitMode ? 'ON' : 'OFF'}</span>
              </button>

              <button
                onClick={handleTogglePlay}
                disabled={race.flag === 'RED'}
                className={`px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 ${
                  race.flag === 'RED'
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    : isPlaying
                    ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    : 'bg-[#E10600] text-white hover:bg-red-600'
                }`}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                {isPlaying ? 'Pause' : race.elapsedSimSec === 0 ? 'Départ !' : 'Reprendre'}
              </button>

              <div className="flex bg-[#141925] p-0.5 rounded-lg border border-slate-800 font-mono-num text-[11px] sm:text-xs shrink-0">
                {([1, 2, 5, 15] as const).map((sp) => (
                  <button
                    key={sp}
                    onClick={() => setSpeed(sp)}
                    className={`px-1.5 sm:px-2 py-1 rounded cursor-pointer font-bold ${
                      speed === sp ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>

              <button
                onClick={() => setAutoStrategy((a) => !a)}
                className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold border cursor-pointer transition-colors shrink-0 ${
                  autoStrategy
                    ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                    : 'bg-[#141925] border-slate-800 text-slate-400 hover:text-white'
                }`}
                title="Confier les arrêts aux stands et l'ERS au stratège IA"
              >
                <span className="sm:hidden">Auto: {autoStrategy ? 'ON' : 'OFF'}</span>
                <span className="hidden sm:inline">Auto-Strat: {autoStrategy ? 'ON' : 'OFF'}</span>
              </button>

              <button
                onClick={handleInstantSim}
                className="px-2 sm:px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] sm:text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                title="Simuler immédiatement jusqu'à l'arrivée (stratège IA actif)"
              >
                <FastForward className="w-3.5 h-3.5" /> Fin
              </button>
            </>
          ) : (
            <button
              onClick={() => onRaceFinished(buildRaceSummary(race, existingRecord))}
              className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-display font-bold uppercase text-xs tracking-wider cursor-pointer animate-pulse"
            >
              Voir le Classement & Débriefing Télémétrie →
            </button>
          )}
        </div>
      </header>

      {/* HIGH-VISIBILITY FIA BROADCAST BANNER: SAFETY CAR / VSC / LOCAL YELLOW FLAG */}
      {(race.flag === 'SC' || race.flag === 'VSC' || race.flag === 'YELLOW') && (
        <div
          className={`border-b-4 px-4 py-3 shadow-lg ${
            race.flag === 'SC'
              ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 border-slate-950'
              : race.flag === 'VSC'
              ? 'bg-gradient-to-r from-yellow-400 via-amber-300 to-yellow-400 text-slate-950 border-slate-950'
              : 'bg-gradient-to-r from-yellow-500/95 via-amber-400 to-yellow-500/95 text-slate-950 border-yellow-200'
          }`}
        >
          <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-950 text-yellow-400 flex items-center justify-center font-black text-xl shrink-0 animate-pulse">
                {race.flag === 'SC' ? '🚨' : '⚠️'}
              </div>
              <div>
                <div className="font-display font-black text-base sm:text-lg uppercase tracking-wide leading-tight flex flex-wrap items-center gap-2">
                  <span>
                    {race.activeBanner?.title ??
                      (race.flag === 'SC'
                        ? 'SAFETY CAR EN PISTE'
                        : race.flag === 'VSC'
                        ? 'VIRTUAL SAFETY CAR (VSC)'
                        : `DRAPEAU JAUNE — SECTEUR ${race.yellowSector ?? ''}`)}
                  </span>
                  {race.flagLapsRemaining > 0 && (
                    <span className="text-[11px] font-mono-num px-2 py-0.5 rounded bg-slate-950 text-yellow-300 font-bold">
                      ~{race.flagLapsRemaining} tour(s)
                    </span>
                  )}
                </div>
                <div className="text-xs font-semibold text-slate-900 mt-0.5">
                  {race.activeBanner?.subtitle ??
                    (race.flag === 'SC'
                      ? 'Peloton regroupé derrière la voiture de sécurité • Fenêtre d’arrêt aux stands à coût réduit (-9s) !'
                      : race.flag === 'VSC'
                      ? 'Delta vitesse imposé (-30%) • Arrêt aux stands à coût réduit (-6s) !'
                      : 'Incident localisé — dépassements interdits dans le secteur concerné.')}
                </div>
              </div>
            </div>

            {/* 1-Click Quick SC/VSC Box Button for Player Car(s) */}
            {(race.flag === 'SC' || race.flag === 'VSC') && (
              <div className="flex flex-wrap items-center gap-2">
                {controlledCars
                  .filter((c) => !c.dnf && !c.inPit)
                  .map((c) => {
                    const drv = driversMap.get(c.driverId)!;
                    return (
                      <button
                        key={`sc-box-${c.driverId}`}
                        onClick={() => updateCarControl(c.driverId, { pitPending: !c.pitPending })}
                        className={`px-3.5 py-2 rounded-xl font-display font-black uppercase text-xs tracking-wider cursor-pointer shadow-md transition-transform active:scale-95 ${
                          c.pitPending
                            ? 'bg-emerald-700 text-white border border-emerald-300'
                            : 'bg-slate-950 hover:bg-slate-900 text-yellow-300 border border-slate-800'
                        }`}
                      >
                        {c.pitPending
                          ? `✓ BOX ${drv.code} CONFIRMÉ`
                          : `🔧 BOX ${drv.code} MAINTENANT (Arrêt ${race.flag} !)`}
                      </button>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* DRIVER FLASH DUEL TACTICAL DECISION OVERLAY */}
      {race.activeFlashDuel && (
        <div className="bg-gradient-to-r from-[#2A1015] via-[#171222] to-[#11151E] border-b-4 border-[#E10600] px-4 py-3.5 shadow-xl">
          <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono-num font-black uppercase text-[#FF4D4D] animate-pulse">
                ⚡ MOMENT CLÉ EN PISTE — DUEL FLASH (TOUR {race.activeFlashDuel.lap})
              </div>
              <p className="text-sm font-bold text-white mt-0.5">{race.activeFlashDuel.contextText}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['DIVE_INSIDE', '🔥 Plonger Intérieur (Risque/Gain)', 'bg-[#E10600] hover:bg-red-600 text-white'],
                  ['SWITCHBACK', '✨ Croiser en Sortie (Propre)', 'bg-sky-600 hover:bg-sky-500 text-white'],
                  ['WAIT_DRS', '⚡ Charger ERS +14% (DRS)', 'bg-emerald-600 hover:bg-emerald-500 text-white'],
                ] as [FlashDuelChoice, string, string][]
              ).map(([ch, lbl, cls]) => (
                <button
                  key={ch}
                  onClick={() => setRace((prev) => resolveFlashDuel(prev, ch, driversMap))}
                  className={`px-3.5 py-2 rounded-xl font-display font-bold uppercase text-xs cursor-pointer shadow ${cls}`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* DRIVER MULTI-21 TEAM ORDER RADIO PROMPT */}
      {race.activeTeamOrderPrompt && (
        <div className="bg-gradient-to-r from-amber-950/90 via-[#1B1622] to-amber-950/90 border-b-4 border-amber-400 px-4 py-3.5 shadow-xl">
          <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono-num font-black uppercase text-amber-300">
                📻 CONSIGNE D’ÉQUIPE RADIO — {race.activeTeamOrderPrompt.engineerName.toUpperCase()}
              </div>
              <p className="text-sm font-bold text-white mt-0.5">{race.activeTeamOrderPrompt.message}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setRace((prev) => resolveTeamOrderPrompt(prev, true))}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-display font-bold uppercase text-xs cursor-pointer"
              >
                ✓ Obéir (Laisser passer {race.activeTeamOrderPrompt.teammateCode})
              </button>
              <button
                onClick={() => {
                  unlockSingleAchievement('multi-21');
                  setRace((prev) => resolveTeamOrderPrompt(prev, false));
                }}
                className="px-4 py-2 rounded-xl bg-[#E10600] hover:bg-red-600 text-white font-display font-black uppercase text-xs cursor-pointer"
              >
                🔥 Désobéir (MULTI-21 !)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RED FLAG INTERACTIVE FREE TIRE CHANGE & STANDING RESTART BANNER */}
      {race.flag === 'RED' && (
        <div className="bg-gradient-to-r from-red-950/90 via-[#1A1015] to-red-950/90 border-b-2 border-red-500 px-4 py-3.5">
          <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono-num font-black uppercase text-red-400 flex items-center gap-1.5">
                <Flag className="w-4 h-4" /> DRAPEAU ROUGE FIA — VOIE DES STANDS (TOUR {race.leaderLap}/{race.circuit.laps})
              </div>
              <p className="text-xs text-slate-200 mt-0.5">
                Règlement FIA : tu peux monter un <strong>train de pneus neuf GRATUIT</strong> sans perdre de positions avant la relance arrêtée !
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {controlledCars
                .filter((c) => !c.dnf)
                .map((c) => {
                  const drv = driversMap.get(c.driverId)!;
                  const chosen = redFlagCompounds[c.driverId] ?? (race.currentWeather.waterLevel >= 20 ? 'INTER' : 'SOFT');
                  return (
                    <div key={c.driverId} className="flex items-center gap-1.5 bg-[#0B0E15] px-2.5 py-1.5 rounded-lg border border-red-500/40">
                      <span className="text-xs font-mono-num font-bold text-white mr-1">{drv.code}:</span>
                      {(['SOFT', 'MEDIUM', 'HARD', 'INTER', 'WET'] as TireCompound[]).map((comp) => (
                        <button
                          key={comp}
                          onClick={() => setRedFlagCompounds((p) => ({ ...p, [c.driverId]: comp }))}
                          className={`w-6 h-6 rounded text-[10px] font-mono-num font-black border cursor-pointer ${
                            chosen === comp ? TIRE_SPECS[comp].bgClass : 'bg-slate-900 border-slate-700 text-slate-400'
                          }`}
                        >
                          {TIRE_SPECS[comp].short}
                        </button>
                      ))}
                    </div>
                  );
                })}

              <button
                onClick={handleStandingRestart}
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-black uppercase text-xs tracking-wider cursor-pointer shadow-lg"
              >
                🟢 Relance Arrêtée (Standing Restart)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Pit Wall Quick Strip & 3-Tab Switcher (< lg only) */}
      <div className="lg:hidden px-3 pt-2.5 max-w-[1600px] w-full mx-auto space-y-2">
        <div className="flex flex-wrap gap-1.5">
          {controlledCars.map((car) => {
            const drv = driversMap.get(car.driverId)!;
            const ts = TIRE_SPECS[car.compound];
            return (
              <div
                key={`mob-pill-${car.driverId}`}
                className="flex-1 min-w-[155px] bg-[#11151E] border border-slate-800 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] font-mono-num"
              >
                <span className="flex items-center gap-1.5 font-black text-white">
                  <span className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">
                    {car.dnf ? 'DNF' : `P${car.position}`}
                  </span>
                  <span>{drv.code}</span>
                </span>
                <span className="flex items-center gap-2 text-[10px]">
                  <span style={{ color: ts.color }} className="font-black">
                    {ts.short} {Math.round(car.tireLife)}%
                  </span>
                  <span className="text-emerald-400 font-bold">ERS {Math.round(car.ersPct)}%</span>
                  <span className="text-slate-400">
                    {car.position === 1 ? 'LDR' : `+${car.gapToLeader.toFixed(1)}s`}
                  </span>
                </span>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-1 bg-[#11151E] border border-slate-800 rounded-xl p-1 text-[11px] font-bold">
          <button
            onClick={() => setMobilePitTab('DRIVE')}
            className={`py-2 px-1 rounded-lg cursor-pointer truncate ${
              mobilePitTab === 'DRIVE' ? 'bg-[#E10600] text-white' : 'text-slate-400'
            }`}
          >
            🗺️ Piste & Cmd
          </button>
          <button
            onClick={() => setMobilePitTab('TIMING')}
            className={`py-2 px-1 rounded-lg cursor-pointer truncate ${
              mobilePitTab === 'TIMING' ? 'bg-sky-500 text-slate-950' : 'text-slate-400'
            }`}
          >
            ⏱️ Grille ({race.cars.length})
          </button>
          <button
            onClick={() => setMobilePitTab('RADAR')}
            className={`py-2 px-1 rounded-lg cursor-pointer truncate ${
              mobilePitTab === 'RADAR' ? 'bg-amber-400 text-slate-950' : 'text-slate-400'
            }`}
          >
            🌧️ Météo & Radio
          </button>
        </div>
      </div>

      {/* Main Pit Wall 3-Column Grid */}
      <div className="flex-1 grid lg:grid-cols-12 gap-3 p-3 max-w-[1600px] w-full mx-auto overflow-x-clip">
        {/* LEFT COLUMN: 20-Car Live Timing Tower */}
        <section className={`${mobilePitTab === 'TIMING' ? 'flex' : 'hidden'} lg:flex lg:col-span-4 xl:col-span-3 min-w-0 bg-[#11151E] border border-slate-800 rounded-xl flex-col overflow-hidden`}>
          <div className="px-3 py-2 border-b border-slate-800 flex items-center justify-between text-[11px] font-mono-num text-slate-400">
            <span className="font-black text-white uppercase flex items-center gap-1.5 tracking-wide">
              <span className="w-2 h-2 rounded-full bg-[#E10600] animate-pulse" />
              LIVE TIMING
            </span>
            <span className="px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-200 font-bold text-[10px]">
              FL: {race.fastestLapTime ? formatLapTime(race.fastestLapTime) : '--'}
            </span>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/50">
            {race.cars.map((car) => {
              const drv = driversMap.get(car.driverId)!;
              const tm = teamsMap.get(car.teamId)!;
              const isMine = highlightedDriverIds.includes(car.driverId);
              const isSelected = selectedDriverId === car.driverId;
              const tireSpec = TIRE_SPECS[car.compound];
              const isFl = race.fastestLapDriverId === car.driverId;

              return (
                <div
                  key={car.driverId}
                  onClick={() => setSelectedDriverId(car.driverId)}
                  className={`px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs font-mono-num cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-slate-800/90'
                      : isMine
                      ? 'bg-[#E10600]/12 hover:bg-[#E10600]/20'
                      : 'hover:bg-slate-800/40'
                  } ${car.dnf ? 'opacity-45' : ''}`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`w-5 h-5 rounded text-[10px] font-black flex items-center justify-center shrink-0 ${
                        car.dnf
                          ? 'bg-rose-950/60 text-rose-400 text-[8px] px-0.5 w-auto'
                          : car.position === 1
                          ? 'bg-amber-400 text-slate-950'
                          : car.position === 2
                          ? 'bg-slate-200 text-slate-950'
                          : car.position === 3
                          ? 'bg-amber-700 text-white'
                          : car.position <= 10
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400'
                      }`}
                    >
                      {car.dnf ? 'OUT' : car.position}
                    </span>
                    <span className="w-1 h-4 rounded-full shrink-0" style={{ backgroundColor: tm.color }} />
                    <span className={`font-bold ${isMine ? 'text-white' : 'text-slate-200'}`}>
                      {drv.code}
                    </span>
                    {car.drsActive && (
                      <span className="text-[9px] px-1 rounded bg-emerald-500/25 text-emerald-300 font-bold">
                        DRS
                      </span>
                    )}
                    {car.inPit && (
                      <span className="text-[9px] px-1 rounded bg-amber-500/30 text-amber-300 font-bold">
                        PIT
                      </span>
                    )}
                    {car.timePenaltySec > 0 && !car.dnf && (
                      <span
                        className="text-[9px] px-1 rounded bg-rose-600/35 text-rose-300 font-bold"
                        title={`Pénalité Commissaires FIA : +${car.timePenaltySec}s`}
                      >
                        +{car.timePenaltySec}s
                      </span>
                    )}
                    {car.frontWingDamage >= 35 && !car.dnf && (
                      <span
                        className="text-[9px] px-1 rounded bg-orange-600/40 text-orange-200 font-bold animate-pulse"
                        title={`Aileron avant cassé (${Math.round(car.frontWingDamage)}%) — Box requis !`}
                      >
                        🔧WING
                      </span>
                    )}
                    {isFl && !car.dnf && (
                      <span
                        className="px-1 rounded bg-purple-600/35 border border-purple-400/60 text-purple-200 text-[9px] font-black shrink-0"
                        title="Meilleur tour"
                      >
                        FL
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-slate-300 w-16 text-right">
                      {car.dnf
                        ? 'DNF'
                        : car.position === 1
                        ? 'LEADER'
                        : formatGap(car.gapToLeader)}
                    </span>

                    {/* Tire Badge + Mini Wear */}
                    <div className="flex items-center gap-1 w-14">
                      <span
                        className="w-4 h-4 rounded-full text-[9px] leading-3 flex items-center justify-center font-black border-2 bg-[#090B10] shadow-sm shrink-0"
                        style={{ borderColor: tireSpec.color, color: tireSpec.color }}
                      >
                        {tireSpec.short}
                      </span>
                      <span
                        className={`text-[10px] ${
                          car.tireLife < 28
                            ? 'text-rose-400 font-bold'
                            : car.tireLife < 55
                            ? 'text-amber-300'
                            : 'text-slate-400'
                        }`}
                      >
                        {Math.round(car.tireLife)}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* CENTER COLUMN: 2D Live Circuit / Live Telemetry Switcher + Radio Feed */}
        <section className={`${mobilePitTab === 'DRIVE' || mobilePitTab === 'RADAR' ? 'flex' : 'hidden'} lg:flex lg:col-span-8 xl:col-span-5 min-w-0 flex-col gap-3`}>
          {/* Switcher Header */}
          <div className={`${mobilePitTab === 'DRIVE' ? 'flex' : 'hidden'} lg:flex min-w-0 bg-[#11151E] border border-slate-800 rounded-xl p-2.5 sm:p-3 flex-col gap-2.5 flex-1 overflow-hidden`}>
            <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
              <div className="flex bg-[#090B10] p-1 rounded-lg border border-slate-800 text-[11px] sm:text-xs max-w-full overflow-x-auto">
                <button
                  onClick={() => setCenterView('track')}
                  className={`px-2.5 sm:px-3 py-1 rounded font-bold cursor-pointer whitespace-nowrap ${
                    centerView === 'track' ? 'bg-[#E10600] text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Circuit 2D
                </button>
                <button
                  onClick={() => setCenterView('cockpit')}
                  className={`px-2.5 sm:px-3 py-1 rounded font-bold cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                    centerView === 'cockpit' ? 'bg-[#E10600] text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Gauge className="w-3.5 h-3.5" /> Cockpit
                </button>
                <button
                  onClick={() => setCenterView('telemetry')}
                  className={`px-2.5 sm:px-3 py-1 rounded font-bold cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                    centerView === 'telemetry' ? 'bg-[#E10600] text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" /> Data
                </button>
              </div>

              {selectedDriverId && (() => {
                const sc = race.cars.find((c) => c.driverId === selectedDriverId);
                const sd = driversMap.get(selectedDriverId);
                if (!sc || !sd) return null;
                return (
                  <div className="text-[11px] font-mono-num text-slate-300">
                    Focus <strong className="text-white">{sd.code}</strong> • Dern. tour{' '}
                    <span className="text-amber-300">{formatLapTime(sc.lastLapTime)}</span>
                  </div>
                );
              })()}
            </div>

            {centerView === 'track' ? (
              <div className="flex-1 min-w-0 min-h-[240px] lg:min-h-[340px] bg-[#0B0E15] rounded-xl border border-slate-800/80 p-2 relative overflow-hidden">
                <TrackMap2D
                  circuit={race.circuit}
                  cars={race.cars}
                  teamsMap={teamsMap}
                  driversMap={driversMap}
                  highlightedDriverIds={highlightedDriverIds}
                  selectedDriverId={selectedDriverId}
                  onSelectDriver={setSelectedDriverId}
                  pitGhosts={pitGhosts}
                  flag={race.flag}
                  yellowSector={race.yellowSector}
                  incidentMarkers={race.incidentMarkers}
                  waterLevel={race.currentWeather.waterLevel}
                />
              </div>
            ) : centerView === 'cockpit' ? (
              (() => {
                const focusCar =
                  race.cars.find((c) => c.driverId === selectedDriverId) ??
                  controlledCars[0] ??
                  race.cars[0];
                const focusDrv = driversMap.get(focusCar.driverId)!;
                const focusTm = teamsMap.get(focusCar.teamId)!;
                return (
                  <CockpitTelemetryHUD
                    circuit={race.circuit}
                    car={focusCar}
                    driver={focusDrv}
                    team={focusTm}
                    flag={race.flag}
                    waterLevel={race.currentWeather.waterLevel}
                    isPlaying={isPlaying}
                  />
                );
              })()
            ) : (
              <RaceTelemetrySuite
                lapHistory={race.lapHistory}
                totalLaps={race.circuit.laps}
                drivers={drivers}
                teams={teams}
                defaultDriverIds={[
                  ...highlightedDriverIds,
                  ...race.cars.slice(0, 2).map((c) => c.driverId),
                ].filter((v, i, arr) => arr.indexOf(v) === i)}
              />
            )}
            {race.radioLog[0] && (
              <button
                type="button"
                onClick={() => setMobilePitTab('RADAR')}
                className="lg:hidden w-full min-w-0 text-left px-2.5 py-1.5 rounded-lg bg-[#0B0E15] border border-slate-800 text-[11px] flex items-center gap-2 overflow-hidden"
              >
                <span className="font-mono-num text-[10px] text-[#E10600] font-bold shrink-0">
                  📻 T{race.radioLog[0].lap}
                </span>
                <span className="text-slate-300 truncate min-w-0 flex-1">
                  <strong className="text-white">[{race.radioLog[0].sender}]</strong> {race.radioLog[0].text}
                </span>
              </button>
            )}
          </div>

          {/* Live Weather Radar (Next 12 Laps) */}
          <div className={`${mobilePitTab === 'RADAR' ? 'block' : 'hidden'} lg:block min-w-0 bg-[#11151E] border border-slate-800 rounded-xl p-3 overflow-hidden`}>
            <div className="flex items-center justify-between mb-1.5 text-xs">
              <span className="font-display font-bold uppercase text-white flex items-center gap-1.5">
                <CloudRain className="w-4 h-4 text-sky-400" /> Radar Météo Live (12 prochains tours)
              </span>
              <span className="font-mono-num text-[11px]">
                {race.currentWeather.waterLevel >= 58 ? (
                  <span className="text-blue-400 font-bold">⛈️ Piste WET ({race.currentWeather.waterLevel}%)</span>
                ) : race.currentWeather.waterLevel >= 18 ? (
                  <span className="text-emerald-400 font-bold">🌧️ Fenêtre INTER ({race.currentWeather.waterLevel}%)</span>
                ) : upcomingRainLap ? (
                  <span className="text-amber-300 font-bold animate-pulse">
                    ⚠️ Pluie prévue Tour {upcomingRainLap} !
                  </span>
                ) : (
                  <span className="text-slate-400">☀️ Sec stable ({race.currentWeather.trackTemp}°C)</span>
                )}
              </span>
            </div>
            <div className="h-[74px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={radarWindow} margin={{ top: 4, right: 6, left: -24, bottom: 0 }}>
                  <XAxis dataKey="lap" tick={{ fill: '#64748B', fontSize: 9 }} tickFormatter={(v) => `T${v}`} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 9 }} />
                  <ReferenceLine y={20} stroke="#22C55E" strokeDasharray="3 3" strokeOpacity={0.6} />
                  <ReferenceLine y={60} stroke="#3B82F6" strokeDasharray="3 3" strokeOpacity={0.6} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0B0E15', borderColor: '#334155', fontSize: 10 }}
                    labelFormatter={(l) => `Tour ${l}`}
                    formatter={(v) => [`${v}% eau`, 'Humidité piste']}
                  />
                  <Area
                    type="monotone"
                    dataKey="waterLevel"
                    stroke="#38BDF8"
                    fill="#38BDF8"
                    fillOpacity={0.32}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Live Race Radio & Events Log */}
          <div className={`${mobilePitTab === 'RADAR' ? 'block' : 'hidden'} lg:block min-w-0 bg-[#11151E] border border-slate-800 rounded-xl p-3 overflow-hidden`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-display font-bold uppercase text-white flex items-center gap-1.5">
                <Radio className="w-4 h-4 text-[#E10600]" /> Radio Ingénieur & Direction de Course
              </span>
              <span className="text-[10px] font-mono-num text-slate-500">LIVE FEED</span>
            </div>
            <div className="space-y-1.5 max-h-[155px] overflow-y-auto pr-1">
              {race.radioLog.map((msg) => (
                <div
                  key={msg.id}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-start gap-2 ${
                    msg.type === 'ALERT' || msg.type === 'INCIDENT'
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                      : msg.type === 'WEATHER'
                      ? 'bg-sky-500/10 border-sky-500/30 text-sky-200'
                      : msg.type === 'STRATEGY'
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-100'
                      : 'bg-[#0B0E15] border-slate-800/80 text-slate-300'
                  }`}
                >
                  <span className="font-mono-num text-[10px] text-slate-400 shrink-0 mt-0.5">
                    T{msg.lap}
                  </span>
                  <div className="min-w-0">
                    <span className="font-bold text-[11px] uppercase mr-1.5 text-white">
                      [{msg.sender}]
                    </span>
                    <span>{msg.text}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Strategy & Telemetry Command Deck (1 car for Driver, 2 cars with independent tactics for Manager!) */}
        <section className={`${mobilePitTab === 'DRIVE' ? 'flex' : 'hidden'} lg:flex lg:col-span-12 xl:col-span-4 min-w-0 flex-col gap-3`}>
          {mode === 'manager' && controlledCars.length >= 2 && (
            <div className="f1-card rounded-xl p-1.5 grid grid-cols-3 gap-1 text-[11px] font-bold">
              {(
                [
                  ['ALL', 'Les 2 Voitures'],
                  ['CAR1', `#1 ${driversMap.get(controlledCars[0].driverId)?.code ?? 'V1'}`],
                  ['CAR2', `#2 ${driversMap.get(controlledCars[1].driverId)?.code ?? 'V2'}`],
                ] as ['ALL' | 'CAR1' | 'CAR2', string][]
              ).map(([fk, lbl]) => (
                <button
                  key={fk}
                  onClick={() => setManagerCarFilter(fk)}
                  className={`py-2 rounded-lg cursor-pointer transition-colors ${
                    managerCarFilter === fk ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}
          <div className="hidden md:flex items-center justify-between text-[10px] font-mono-num text-slate-500 px-1">
            <span>⌨️ Raccourcis PC : <strong className="text-slate-300">Espace</strong> Play/Pause</span>
            <span><strong className="text-slate-300">1</strong> Piste • <strong className="text-slate-300">2</strong> Cockpit • <strong className="text-slate-300">3</strong> Courbes</span>
          </div>
          {controlledCars
            .filter((_, idx) =>
              mode !== 'manager' || managerCarFilter === 'ALL'
                ? true
                : managerCarFilter === 'CAR1'
                ? idx === 0
                : idx === 1
            )
            .map((car) => {
            const drv = driversMap.get(car.driverId)!;
            const tm = teamsMap.get(car.teamId)!;
            const tireSpec = TIRE_SPECS[car.compound];
            const remainingLaps = Math.max(0, race.circuit.laps - car.lap + 1);
            const fuelDeltaLaps =
              car.fuelKg / race.circuit.fuelConsumptionPerLap - remainingLaps;

            return (
              <div
                key={car.driverId}
                className="min-w-0 bg-[#11151E] border border-slate-800 rounded-xl p-3 sm:p-4 space-y-3 overflow-hidden"
              >
                {/* Car Banner */}
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-9 rounded-full" style={{ backgroundColor: tm.color }} />
                    <div>
                      <div className="font-display font-extrabold text-base text-white flex items-center gap-2">
                        <span>
                          {drv.firstName[0]}. {drv.lastName}
                        </span>
                        <span className="font-mono-num text-xs px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">
                          {car.dnf ? 'DNF' : `P${car.position}`}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono-num text-slate-400">
                        {car.position === 1
                          ? 'En tête'
                          : `Écart dev: +${car.gapToAhead.toFixed(2)}s • Leader: +${car.gapToLeader.toFixed(1)}s`}
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-mono-num">
                    <div className="text-[10px] text-slate-400">DERNIER TOUR</div>
                    <div className="text-xs font-bold text-white">{formatLapTime(car.lastLapTime)}</div>
                  </div>
                </div>

                {car.dnf ? (
                  <div className="bg-rose-500/10 border border-rose-500/30 rounded-lg p-3 text-xs text-rose-300 flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" /> Abandon : {car.dnfReason}
                  </div>
                ) : (
                  <>
                    {/* Front Wing Damage Warning */}
                    {car.frontWingDamage >= 35 && (
                      <div className="bg-orange-500/20 border-2 border-orange-500 rounded-lg p-2.5 text-xs text-orange-100 flex items-center justify-between gap-2 animate-pulse">
                        <div className="flex items-center gap-2">
                          <span className="text-base">💥</span>
                          <div>
                            <div className="font-bold uppercase text-orange-200">
                              Aileron avant cassé ({Math.round(car.frontWingDamage)}%) !
                            </div>
                            <div className="text-[11px] text-orange-100/90">
                              Perte estimée : +{(2.6 * (car.frontWingDamage / 100)).toFixed(1)}s/tour • Réparation +6.5s aux stands
                            </div>
                          </div>
                        </div>
                        {!car.pitPending && (
                          <button
                            onClick={() => updateCarControl(car.driverId, { pitPending: true })}
                            className="px-2.5 py-1.5 rounded bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold text-[11px] uppercase shrink-0 cursor-pointer"
                          >
                            BOX !
                          </button>
                        )}
                      </div>
                    )}

                    {/* Graining & Overheated Brakes Telemetry Alert */}
                    {(car.grainingPct >= 20 || car.brakeTemp >= 850) && (
                      <div className="bg-amber-500/15 border border-amber-500/50 rounded-lg px-2.5 py-1.5 text-[11px] font-mono-num text-amber-200 flex flex-wrap items-center justify-between gap-2">
                        {car.grainingPct >= 20 && (
                          <span>
                            ⚠️ Graining pneus : <strong>{Math.round(car.grainingPct)}%</strong> (Passe en Éco/Neutre)
                          </span>
                        )}
                        {car.brakeTemp >= 850 && (
                          <span className="text-rose-300 font-bold">
                            🔥 Freins {car.brakeTemp}°C !
                          </span>
                        )}
                      </div>
                    )}

                    {/* Live Gauges: Tires, ERS, Fuel */}
                    <div className="grid grid-cols-3 gap-2 font-mono-num">
                      <div className="bg-[#0B0E15] border border-slate-800 rounded-lg p-2">
                        <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                          <span>PNEU {tireSpec.short}</span>
                          <span>{Math.round(car.tireTemp)}°C</span>
                        </div>
                        <div className="text-sm font-black" style={{ color: tireSpec.color }}>
                          {Math.round(car.tireLife)}%
                        </div>
                        <div className="h-1.5 bg-slate-800 rounded-full mt-1 overflow-hidden">
                          <div
                            className="h-full transition-all"
                            style={{ width: `${car.tireLife}%`, backgroundColor: tireSpec.color }}
                          />
                        </div>
                      </div>

                      <div className="bg-[#0B0E15] border border-slate-800 rounded-lg p-2">
                        <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                          <span className="flex items-center gap-0.5">
                            <BatteryCharging className="w-3 h-3 text-emerald-400" /> ERS
                          </span>
                          <span>{car.ersMode.slice(0, 4)}</span>
                        </div>
                        <div className="text-sm font-black text-emerald-400">{Math.round(car.ersPct)}%</div>
                        <div className="h-1.5 bg-slate-800 rounded-full mt-1 overflow-hidden">
                          <div
                            className="h-full bg-emerald-400 transition-all"
                            style={{ width: `${car.ersPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="bg-[#0B0E15] border border-slate-800 rounded-lg p-2">
                        <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                          <span className="flex items-center gap-0.5">
                            <Fuel className="w-3 h-3 text-amber-400" /> FUEL
                          </span>
                          <span>{car.fuelKg.toFixed(1)}kg</span>
                        </div>
                        <div
                          className={`text-sm font-black ${
                            fuelDeltaLaps < 0 ? 'text-rose-400' : 'text-amber-300'
                          }`}
                        >
                          {fuelDeltaLaps >= 0 ? '+' : ''}
                          {fuelDeltaLaps.toFixed(1)}t
                        </div>
                        <div className="text-[9px] text-slate-500 mt-1">
                          {car.pitStops} arrêt(s)
                        </div>
                      </div>
                    </div>

                    {/* Push Pace Selector */}
                    <div>
                      <div className="text-[10px] uppercase font-bold text-slate-400 mb-1 flex items-center gap-1">
                        <Flame className="w-3 h-3 text-amber-400" /> Rythme / Attaque Pneus
                      </div>
                      <div className="grid grid-cols-4 gap-1 text-[11px]">
                        {(
                          [
                            ['CONSERVE', 'Éco'],
                            ['BALANCED', 'Neutre'],
                            ['PUSH', 'Push'],
                            ['ATTACK', 'Attaque'],
                          ] as [PushMode, string][]
                        ).map(([m, lbl]) => (
                          <button
                            key={m}
                            onClick={() => updateCarControl(car.driverId, { pushMode: m })}
                            className={`py-1.5 rounded font-bold cursor-pointer border transition-colors ${
                              car.pushMode === m
                                ? m === 'ATTACK'
                                  ? 'bg-rose-600 border-rose-400 text-white'
                                  : m === 'CONSERVE'
                                  ? 'bg-sky-600 border-sky-400 text-white'
                                  : 'bg-slate-700 border-white text-white'
                                : 'bg-[#0B0E15] border-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* ERS & Fuel Selectors */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">Mode ERS</div>
                        <div className="grid grid-cols-2 gap-1 text-[10px]">
                          {(
                            [
                              ['HARVEST', 'Rech.'],
                              ['BALANCED', 'Auto'],
                              ['OVERTAKE', 'Dépas.'],
                              ['HOTLAP', 'Max'],
                            ] as [ErsMode, string][]
                          ).map(([m, lbl]) => (
                            <button
                              key={m}
                              onClick={() => updateCarControl(car.driverId, { ersMode: m })}
                              className={`py-1 rounded font-bold cursor-pointer border ${
                                car.ersMode === m
                                  ? 'bg-emerald-600/30 border-emerald-400 text-emerald-300'
                                  : 'bg-[#0B0E15] border-slate-800 text-slate-400 hover:text-white'
                              }`}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">Mélange Carburant</div>
                        <div className="grid grid-cols-3 gap-1 text-[10px]">
                          {(
                            [
                              ['LEAN', 'Éco'],
                              ['STANDARD', 'Std'],
                              ['RICH', 'Riche'],
                            ] as [FuelMode, string][]
                          ).map(([m, lbl]) => (
                            <button
                              key={m}
                              onClick={() => updateCarControl(car.driverId, { fuelMode: m })}
                              className={`py-2.5 rounded font-bold cursor-pointer border ${
                                car.fuelMode === m
                                  ? 'bg-amber-500/25 border-amber-400 text-amber-300'
                                  : 'bg-[#0B0E15] border-slate-800 text-slate-400 hover:text-white'
                              }`}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Driver-Only Live Cockpit Radio Messages */}
                    {mode === 'driver' && (
                      <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400 mb-1 flex items-center justify-between">
                          <span>🎙️ Radio Pilote vers {tm.staff.raceEngineer?.nickname ?? 'Ingénieur'}</span>
                          <span className="font-mono-num text-[9px] text-slate-500">1 msg / tour</span>
                        </div>
                        <div className="grid grid-cols-2 gap-1 text-[10px]">
                          {(
                            [
                              ['SWAP_REQUEST', '🔄 Demander Swap'],
                              ['TIRES_DEAD', '🛞 Pneus Morts (Box!)'],
                              ['RAIN_ALERT', '🌧️ Alerte Pluie S2'],
                              ['PUSH_WALL', '⚡ Motiver Mur (+ERS)'],
                            ] as [DriverRadioMessageKind, string][]
                          ).map(([kind, lbl]) => {
                            const disabled = race.lastDriverRadioLap === race.leaderLap;
                            return (
                              <button
                                key={kind}
                                disabled={disabled}
                                onClick={() =>
                                  setRace((prev) => sendDriverLiveRadio(prev, kind, driversMap, teamsMap))
                                }
                                className={`py-1.5 px-2 rounded font-bold border transition-colors ${
                                  disabled
                                    ? 'bg-[#0B0E15] border-slate-800 text-slate-600 cursor-not-allowed'
                                    : 'bg-cyan-500/10 hover:bg-cyan-500/20 border-cyan-500/40 text-cyan-200 cursor-pointer'
                                }`}
                              >
                                {lbl}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Manager-Only Independent Per-Driver Tactics & Team Orders */}
                    {mode === 'manager' && (
                      <div className="space-y-2">
                        <div className="text-[10px] uppercase font-bold text-sky-300 flex items-center justify-between">
                          <span>Plan Tactique Indépendant — {drv.code}</span>
                          <span className="text-[9px] font-mono-num text-slate-500">1 clic</span>
                        </div>
                        <div className="grid grid-cols-4 gap-1 text-[10px]">
                          {(
                            [
                              ['🔥 Chasse', { pushMode: 'ATTACK' as PushMode, ersMode: 'OVERTAKE' as ErsMode, fuelMode: 'RICH' as FuelMode, teamOrder: 'UNDERCUT' as TeamOrder }],
                              ['🛡️ Bouclier', { pushMode: 'BALANCED' as PushMode, ersMode: 'BALANCED' as ErsMode, fuelMode: 'STANDARD' as FuelMode, teamOrder: 'DEFEND' as TeamOrder }],
                              ['🧊 Éco Long', { pushMode: 'CONSERVE' as PushMode, ersMode: 'HARVEST' as ErsMode, fuelMode: 'LEAN' as FuelMode, teamOrder: 'SAVE_TIRES' as TeamOrder }],
                              ['⚖️ Libre', { pushMode: 'BALANCED' as PushMode, ersMode: 'BALANCED' as ErsMode, fuelMode: 'STANDARD' as FuelMode, teamOrder: 'FREE' as TeamOrder }],
                            ] as [string, Partial<RaceCarState>][]
                          ).map(([lbl, patch]) => (
                            <button
                              key={lbl}
                              onClick={() => updateCarControl(car.driverId, patch)}
                              className="py-1.5 px-1 rounded-lg bg-[#0B0E15] hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold cursor-pointer"
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                        <div className="text-[10px] uppercase font-bold text-slate-400">
                          Consignes d’Équipe (Mur des Stands)
                        </div>
                        <div className="grid grid-cols-3 gap-1 text-[10px]">
                          {(
                            [
                              ['FREE', 'Libre'],
                              ['HOLD', 'Tenir Pos'],
                              ['SWAP', 'Laisser Pass.'],
                              ['DEFEND', 'Défendre'],
                              ['UNDERCUT', '⚡ Undercut'],
                              ['SAVE_TIRES', '🧊 Éco Pneus'],
                            ] as [TeamOrder, string][]
                          ).map(([ord, lbl]) => (
                            <button
                              key={ord}
                              onClick={() => updateCarControl(car.driverId, { teamOrder: ord })}
                              className={`py-1.5 rounded-lg font-bold cursor-pointer border transition-colors ${
                                car.teamOrder === ord
                                  ? ord === 'UNDERCUT'
                                    ? 'bg-orange-500/25 border-orange-400 text-orange-200'
                                    : ord === 'SAVE_TIRES'
                                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                                    : 'bg-sky-500/25 border-sky-400 text-sky-300'
                                  : 'bg-[#0B0E15] border-slate-800 text-slate-400 hover:text-white'
                              }`}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Live AI Strategist Advice + FIA 2-Dry-Compound Rule */}
                    {(() => {
                      const wetRaceUsed =
                        car.compound === 'INTER' ||
                        car.compound === 'WET' ||
                        race.currentWeather.waterLevel >= 18;
                      const fiaTwoDryOk = wetRaceUsed || (car.usedDryCompounds?.length ?? 0) >= 2;
                      let adviceText = 'Stratégie nominale — fenêtre pneus & ERS sous contrôle.';
                      let adviceActionLabel: string | null = null;
                      let advicePatch: Partial<RaceCarState> | null = null;
                      let adviceUrgent = false;

                      if (race.currentWeather.waterLevel >= 58 && car.compound !== 'WET' && !car.pitPending) {
                        adviceText = '⛈️ Piste détrempée : chausser WET maintenant !';
                        adviceActionLabel = 'Box WET';
                        advicePatch = { nextCompound: 'WET', pitPending: true };
                        adviceUrgent = true;
                      } else if (
                        race.currentWeather.waterLevel >= 20 &&
                        car.compound !== 'INTER' &&
                        car.compound !== 'WET' &&
                        !car.pitPending
                      ) {
                        adviceText = '🌧️ Pluie en piste : arrêt INTER conseillé !';
                        adviceActionLabel = 'Box INTER';
                        advicePatch = { nextCompound: 'INTER', pitPending: true };
                        adviceUrgent = true;
                      } else if (
                        race.currentWeather.waterLevel < 10 &&
                        (car.compound === 'INTER' || car.compound === 'WET') &&
                        !car.pitPending
                      ) {
                        const dryComp: TireCompound = remainingLaps <= 16 ? 'SOFT' : 'MEDIUM';
                        adviceText = `☀️ Piste sèche : repasser en slicks (${TIRE_SPECS[dryComp].label}) !`;
                        adviceActionLabel = `Box ${TIRE_SPECS[dryComp].short}`;
                        advicePatch = { nextCompound: dryComp, pitPending: true };
                        adviceUrgent = true;
                      } else if (
                        (car.tireLife <= 32 ||
                          ((race.flag === 'SC' || race.flag === 'VSC') &&
                            car.tireLife <= 58 &&
                            remainingLaps >= 8)) &&
                        !car.pitPending &&
                        remainingLaps >= 4
                      ) {
                        let recComp: TireCompound =
                          remainingLaps <= 14 ? 'SOFT' : remainingLaps <= 28 ? 'MEDIUM' : 'HARD';
                        if (!fiaTwoDryOk && (car.usedDryCompounds ?? []).includes(recComp)) {
                          recComp = (car.usedDryCompounds ?? []).includes('MEDIUM') ? 'HARD' : 'MEDIUM';
                        }
                        const prefix =
                          race.flag === 'SC' || race.flag === 'VSC'
                            ? `🚨 Fenêtre ${race.flag} (-coût stands)`
                            : `🛞 Usure ${Math.round(car.tireLife)}%`;
                        adviceText = `${prefix} : Box ${TIRE_SPECS[recComp].label} conseillé`;
                        adviceActionLabel = `Box ${TIRE_SPECS[recComp].short}`;
                        advicePatch = { nextCompound: recComp, pitPending: true };
                        adviceUrgent = true;
                      } else if (car.ersPct >= 90 && car.ersMode !== 'OVERTAKE' && car.ersMode !== 'HOTLAP') {
                        adviceText = `⚡ Batterie ERS pleine (${Math.round(car.ersPct)}%) : activer Dépassement`;
                        adviceActionLabel = 'ERS Dépas.';
                        advicePatch = { ersMode: 'OVERTAKE' };
                      } else if (car.ersPct <= 14 && car.ersMode !== 'HARVEST') {
                        adviceText = `🔋 Batterie ERS basse (${Math.round(car.ersPct)}%) : recharger`;
                        adviceActionLabel = 'ERS Rech.';
                        advicePatch = { ersMode: 'HARVEST' };
                      }

                      return (
                        <div
                          className={`rounded-xl px-2.5 py-2 border text-[11px] flex flex-col gap-1.5 ${
                            adviceUrgent
                              ? 'bg-amber-500/15 border-amber-400/60 text-amber-100'
                              : 'bg-[#0B0E15] border-slate-800 text-slate-300'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="font-bold text-[10px] uppercase text-sky-300">
                              🧠 Stratège IA
                            </span>
                            <span
                              className={`text-[9px] font-mono-num px-1.5 py-0.5 rounded font-bold border ${
                                fiaTwoDryOk
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                  : 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                              }`}
                            >
                              {wetRaceUsed
                                ? '✓ Règle FIA Pluie OK'
                                : fiaTwoDryOk
                                ? '✓ FIA 2 Gommes OK'
                                : `FIA: ${car.usedDryCompounds?.length ?? 1}/2 gomme sèche`}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="leading-snug">{adviceText}</span>
                            {advicePatch && adviceActionLabel && (
                              <button
                                type="button"
                                onClick={() => updateCarControl(car.driverId, advicePatch!)}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase shrink-0 cursor-pointer ${
                                  adviceUrgent
                                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                                    : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                                }`}
                              >
                                {adviceActionLabel}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {/* PIT STOP CALL + AWS PIT REJOIN WINDOW PREDICTOR */}
                    <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-2.5 space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-300 flex items-center gap-1">
                          <Wrench className="w-3.5 h-3.5 text-amber-400" /> Appel Stands (Box)
                        </span>
                        <span className="font-mono-num text-[10px] text-slate-400">
                          Gomme :{' '}
                          <strong style={{ color: TIRE_SPECS[car.nextCompound].color }}>
                            {TIRE_SPECS[car.nextCompound].short}
                          </strong>
                        </span>
                      </div>

                      {(() => {
                        const pred = pitPredictions.get(car.driverId);
                        if (!pred) return null;
                        return (
                          <div
                            className={`px-2 py-1 rounded text-[10px] font-mono-num flex items-center justify-between border ${
                              pred.inTraffic
                                ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            }`}
                          >
                            <span>
                              Sortie estimée : <strong>P{pred.projectedPosition}</strong> (~{pred.estimatedPitLossSec}s)
                            </span>
                            <span>
                              {pred.carAheadCode
                                ? pred.inTraffic
                                  ? `⚠️ Trafic ${pred.carAheadCode} (+${pred.gapToAheadSec}s)`
                                  : `✓ Air libre (+${pred.gapToAheadSec}s)`
                                : '✓ En tête !'}
                            </span>
                          </div>
                        );
                      })()}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <div className="flex items-center gap-1">
                          {(['SOFT', 'MEDIUM', 'HARD', 'INTER', 'WET'] as TireCompound[]).map((c) => {
                            const sp = TIRE_SPECS[c];
                            const sel = car.nextCompound === c;
                            const rem = car.tireSetsRemaining?.[c];
                            return (
                              <button
                                key={c}
                                onClick={() => updateCarControl(car.driverId, { nextCompound: c })}
                                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg font-mono-num text-[11px] font-black border cursor-pointer flex flex-col items-center justify-center leading-none ${
                                  sel
                                    ? sp.bgClass
                                    : 'bg-[#11151E] border-slate-800 text-slate-500 hover:text-white'
                                }`}
                                title={
                                  rem !== undefined
                                    ? `${sp.label} : ${rem > 0 ? `${rem} train(s) neuf(s)` : 'train rodé 86%'}`
                                    : sp.label
                                }
                              >
                                <span>{sp.short}</span>
                                {rem !== undefined && <span className="text-[8px] mt-0.5 opacity-80">{rem}</span>}
                              </button>
                            );
                          })}
                        </div>
                        <button
                          onClick={() =>
                            updateCarControl(car.driverId, { pitPending: !car.pitPending })
                          }
                          className={`flex-1 min-w-[110px] py-2 rounded-lg font-display font-bold uppercase text-xs cursor-pointer transition-colors ${
                            car.pitPending
                              ? 'bg-amber-400 text-slate-950 animate-pulse'
                              : 'bg-[#E10600] hover:bg-red-600 text-white'
                          }`}
                        >
                          {car.pitPending ? 'BOX CONFIRMÉ' : 'BOX CE TOUR'}
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
};
