import React, { useEffect, useMemo, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { formatLapTime, TIRE_SPECS } from '../data/constants';
import { pitWallSound } from '../engine/soundEngine';
import { getTrackTelemetryAtProgress } from '../engine/trackGeometry';
import { Circuit, Driver, RaceCarState, RaceFlag, Team } from '../types/f1';

interface CockpitTelemetryHUDProps {
  circuit: Circuit;
  car: RaceCarState;
  driver: Driver;
  team: Team;
  flag: RaceFlag;
  waterLevel: number;
  isPlaying: boolean;
}

export const CockpitTelemetryHUD: React.FC<CockpitTelemetryHUDProps> = ({
  circuit,
  car,
  driver,
  team,
  flag,
  waterLevel,
  isPlaying,
}) => {
  const [engineAudioOn, setEngineAudioOn] = useState(false);

  const tele = useMemo(() => {
    const sample = getTrackTelemetryAtProgress(circuit, car.trackProgress);

    if (car.dnf) {
      return {
        speedKmh: 0,
        gear: 'N',
        rpm: 0,
        throttlePct: 0,
        brakePct: 0,
        latG: 0,
        longG: 0,
        steeringDeg: 0,
        ledsLit: 0,
      };
    }

    if (car.inPit) {
      return {
        speedKmh: 80,
        gear: 'PIT',
        rpm: 6800,
        throttlePct: 24,
        brakePct: 0,
        latG: 0,
        longG: 0,
        steeringDeg: 0,
        ledsLit: 3,
      };
    }

    const pushBoost =
      car.pushMode === 'ATTACK' ? 8 : car.pushMode === 'PUSH' ? 4 : car.pushMode === 'CONSERVE' ? -7 : 0;
    const drsBoost = car.drsActive ? 17 : 0;
    const ersBoost = car.ersMode === 'HOTLAP' ? 8 : car.ersMode === 'OVERTAKE' ? 5 : 0;
    const wetPenalty = waterLevel >= 50 ? 32 : waterLevel >= 18 ? 16 : 0;
    const flagCap = flag === 'SC' ? 145 : flag === 'VSC' ? 210 : flag === 'YELLOW' ? 255 : 365;

    const topSpeed = Math.min(flagCap, 326 + pushBoost + drsBoost + ersBoost - wetPenalty);
    const minCornerSpeed = Math.max(68, 92 - wetPenalty * 0.4);
    const curvatureBlend = Math.min(1, sample.absCurvature * 0.85 + sample.upcomingCurvature * 0.35);
    const rawSpeed = topSpeed - curvatureBlend * (topSpeed - minCornerSpeed);
    const speedKmh = Math.max(60, Math.round(isPlaying ? rawSpeed : rawSpeed * 0.98));

    // Braking zone just before sharp upcoming corner
    const brakingIntensity = Math.max(0, sample.upcomingCurvature - sample.absCurvature * 0.45);
    const isBraking = brakingIntensity > 0.24 && speedKmh > 115 && flag !== 'SC';
    const brakePct = isBraking ? Math.min(100, Math.round(brakingIntensity * 135)) : 0;
    const throttlePct = isBraking
      ? 0
      : Math.max(18, Math.min(100, Math.round((1 - sample.absCurvature * 0.55) * 100)));

    // Gear & RPM mapping (realistic 8-speed F1 gearbox)
    const gearThresholds = [0, 95, 138, 178, 218, 255, 290, 320, 400];
    let gearNum = 1;
    for (let g = 1; g <= 8; g++) {
      if (speedKmh >= gearThresholds[g - 1]) gearNum = g;
    }
    const gMin = gearThresholds[gearNum - 1];
    const gMax = gearThresholds[gearNum];
    const gFrac = Math.max(0, Math.min(1, (speedKmh - gMin) / Math.max(1, gMax - gMin)));
    const rpm = Math.round(8600 + gFrac * 4200 + (car.drsActive ? 300 : 0));
    const ledsLit = Math.max(0, Math.min(15, Math.round(((rpm - 9200) / 3600) * 15)));

    // G-Forces
    const latG = +(sample.signedCurvature * (speedKmh / 245) * 4.4).toFixed(1);
    const longG = isBraking
      ? +(-brakePct * 0.052).toFixed(1)
      : +((throttlePct / 100) * (1.7 - speedKmh / 360)).toFixed(1);

    return {
      speedKmh,
      gear: String(gearNum),
      rpm,
      throttlePct,
      brakePct,
      latG,
      longG,
      steeringDeg: sample.steeringDeg,
      ledsLit,
    };
  }, [circuit, car, flag, waterLevel, isPlaying]);

  // Modulate live V6 Turbo Hybrid engine synthesizer with real Cockpit RPM
  useEffect(() => {
    if (engineAudioOn && isPlaying && !car.dnf) {
      if (!pitWallSound.engineRunning) pitWallSound.startEngine();
      pitWallSound.updateEngine(tele.rpm, tele.throttlePct, car.drsActive);
    } else {
      pitWallSound.stopEngine();
    }
  }, [engineAudioOn, isPlaying, car.dnf, tele.rpm, tele.throttlePct, car.drsActive]);

  useEffect(() => {
    return () => pitWallSound.stopEngine();
  }, []);

  const tireSpec = TIRE_SPECS[car.compound];
  const curSector =
    car.trackProgress < circuit.sectorSplits[0]
      ? 'S1'
      : car.trackProgress < circuit.sectorSplits[1]
      ? 'S2'
      : 'S3';

  const getTempColor = (t: number) => {
    if (t > tireSpec.optimalTempMax + 4) return '#F43F5E';
    if (t > tireSpec.optimalTempMax - 2) return '#F59E0B';
    if (t >= tireSpec.optimalTempMin - 3) return '#10B981';
    return '#38BDF8';
  };

  // Subtle corner-load offset on FL/FR/RL/RR tire temperatures
  const flTemp = Math.round(car.tireTemp + (tele.latG > 0.5 ? 3 : -1));
  const frTemp = Math.round(car.tireTemp + (tele.latG < -0.5 ? 3 : -1));
  const rlTemp = Math.round(car.tireTemp - 2 + (tele.throttlePct > 85 ? 2 : 0));
  const rrTemp = Math.round(car.tireTemp - 2 + (tele.throttlePct > 85 ? 2 : 0));

  // G-Force dot coordinates inside 84x84 sphere (center 42,42, radius 34)
  const gDotX = Math.max(10, Math.min(74, 42 + (tele.latG / 5.0) * 32));
  const gDotY = Math.max(10, Math.min(74, 42 + (tele.longG / 5.5) * 32));

  return (
    <div className="flex-1 min-h-[340px] bg-gradient-to-b from-[#0C1018] via-[#090C13] to-[#07090F] rounded-xl border border-slate-800/90 p-3 flex flex-col justify-between gap-3 select-none">
      {/* Top F1 TV Onboard Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-7 rounded-full" style={{ backgroundColor: team.color }} />
          <div>
            <div className="font-display font-black text-sm text-white flex items-center gap-2">
              <span>
                ONBOARD {driver.firstName[0]}. {driver.lastName.toUpperCase()}
              </span>
              <span className="font-mono-num text-[11px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">
                P{car.position}
              </span>
              <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-slate-800/80 text-sky-300">
                {curSector}
              </span>
            </div>
            <div className="text-[10px] font-mono-num text-slate-400">
              {team.shortName} • Tour {car.lap}/{circuit.laps} • Dernier : {formatLapTime(car.lastLapTime)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 font-mono-num text-[11px]">
          <button
            onClick={() => setEngineAudioOn((e) => !e)}
            className={`px-2 py-0.5 rounded font-bold border inline-flex items-center gap-1 cursor-pointer transition-colors ${
              engineAudioOn
                ? 'bg-[#E10600] text-white border-red-400'
                : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
            }`}
            title="Activer le son synthétisé du moteur F1 V6 Turbo Hybride en direct"
          >
            {engineAudioOn ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
            V6 Live
          </button>
          <span
            className={`px-2 py-0.5 rounded font-black border ${
              car.drsActive
                ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow shadow-emerald-500/40'
                : 'bg-slate-900 text-slate-500 border-slate-800'
            }`}
          >
            DRS
          </span>
          <span
            className="px-2 py-0.5 rounded font-bold border"
            style={{ borderColor: tireSpec.color, color: tireSpec.color }}
          >
            {tireSpec.short} {Math.round(car.tireLife)}%
          </span>
        </div>
      </div>

      {/* MAIN COCKPIT ROW: Throttle/Brake | Animated Steering Wheel | G-Force + Tire Temps */}
      <div className="grid grid-cols-12 gap-2.5 items-center flex-1">
        {/* LEFT POD: Throttle & Brake Pedals */}
        <div className="col-span-3 bg-[#0E131E] border border-slate-800 rounded-xl p-2.5 flex flex-col items-center gap-2 h-full justify-center">
          <div className="text-[9px] font-mono-num uppercase text-slate-400 font-bold">PÉDALIER LIVE</div>
          <div className="flex items-end gap-3 h-36">
            {/* Brake */}
            <div className="flex flex-col items-center gap-1 h-full justify-end">
              <span className="text-[10px] font-mono-num font-bold text-rose-400">{tele.brakePct}%</span>
              <div className="w-5 h-28 bg-slate-900 border border-slate-700 rounded-md overflow-hidden flex items-end">
                <div
                  className="w-full bg-gradient-to-t from-rose-600 to-red-400 transition-all duration-100"
                  style={{ height: `${tele.brakePct}%` }}
                />
              </div>
              <span className="text-[9px] font-mono-num text-rose-300 font-bold">BRK</span>
            </div>

            {/* Throttle */}
            <div className="flex flex-col items-center gap-1 h-full justify-end">
              <span className="text-[10px] font-mono-num font-bold text-emerald-400">{tele.throttlePct}%</span>
              <div className="w-5 h-28 bg-slate-900 border border-slate-700 rounded-md overflow-hidden flex items-end">
                <div
                  className="w-full bg-gradient-to-t from-emerald-600 to-emerald-300 transition-all duration-100"
                  style={{ height: `${tele.throttlePct}%` }}
                />
              </div>
              <span className="text-[9px] font-mono-num text-emerald-300 font-bold">THR</span>
            </div>
          </div>
          <div className="text-[10px] font-mono-num text-slate-400">
            Freins :{' '}
            <strong className={car.brakeTemp >= 850 ? 'text-rose-400' : 'text-amber-300'}>
              {car.brakeTemp}°C
            </strong>
          </div>
        </div>

        {/* CENTER: ANIMATED CARBON F1 STEERING WHEEL */}
        <div className="col-span-6 flex flex-col items-center justify-center py-2">
          <div
            className="w-full max-w-[260px] transition-transform duration-150 ease-out"
            style={{ transform: `rotate(${(tele.steeringDeg * 0.34).toFixed(1)}deg)` }}
          >
            <svg viewBox="0 0 320 215" className="w-full h-auto drop-shadow-[0_10px_22px_rgba(0,0,0,0.75)]">
              <defs>
                <linearGradient id="carbonWheel" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#273042" />
                  <stop offset="50%" stopColor="#141923" />
                  <stop offset="100%" stopColor="#0A0D14" />
                </linearGradient>
              </defs>

              {/* Steering Wheel Outer Carbon Body */}
              <path
                d="M 48 24 L 272 24 C 296 24, 308 42, 304 72 L 296 158 C 292 186, 274 198, 250 198 L 228 198 C 216 198, 212 182, 200 182 L 120 182 C 108 182, 104 198, 92 198 L 70 198 C 46 198, 28 186, 24 158 L 16 72 C 12 42, 24 24, 48 24 Z"
                fill="url(#carbonWheel)"
                stroke={team.color}
                strokeWidth="3.5"
              />

              {/* Left & Right Grip Cutouts */}
              <rect x="26" y="74" width="22" height="92" rx="10" fill="#07090E" stroke="#334155" strokeWidth="1.5" />
              <rect x="272" y="74" width="22" height="92" rx="10" fill="#07090E" stroke="#334155" strokeWidth="1.5" />

              {/* 15-LED RPM Shift Light Bar */}
              {Array.from({ length: 15 }).map((_, idx) => {
                const isOn = idx < tele.ledsLit;
                const fillColor =
                  idx < 5 ? '#22C55E' : idx < 10 ? '#EF4444' : '#38BDF8';
                return (
                  <circle
                    key={idx}
                    cx={62 + idx * 14}
                    cy={40}
                    r={4.2}
                    fill={isOn ? fillColor : '#1E293B'}
                    stroke="#090B10"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Central OLED Display */}
              <rect
                x="72"
                y="54"
                width="176"
                height="104"
                rx="8"
                fill="#05070B"
                stroke="#334155"
                strokeWidth="2"
              />

              {/* Flag Alert Top Strip inside OLED */}
              <rect
                x="74"
                y="56"
                width="172"
                height="14"
                rx="4"
                fill={
                  flag === 'RED'
                    ? '#DC2626'
                    : flag === 'SC' || flag === 'VSC' || flag === 'YELLOW'
                    ? '#FACC15'
                    : '#0F172A'
                }
              />
              <text
                x="160"
                y="66"
                textAnchor="middle"
                fill={flag === 'SC' || flag === 'VSC' || flag === 'YELLOW' ? '#090B10' : '#94A3B8'}
                fontSize="8.5"
                fontWeight="900"
                className="font-mono-num"
              >
                {flag === 'SC'
                  ? 'SAFETY CAR — DELTA'
                  : flag === 'VSC'
                  ? 'VSC — DELTA'
                  : flag === 'YELLOW'
                  ? 'DRAPEAU JAUNE'
                  : flag === 'RED'
                  ? 'RED FLAG — BOX'
                  : `${car.pushMode} • ERS ${Math.round(car.ersPct)}%`}
              </text>

              {/* Big Gear Number */}
              <text
                x="160"
                y="114"
                textAnchor="middle"
                fill={car.inPit ? '#F59E0B' : '#FFFFFF'}
                fontSize="44"
                fontWeight="900"
                className="font-mono-num"
              >
                {tele.gear}
              </text>

              {/* Speed km/h & RPM */}
              <text
                x="102"
                y="146"
                textAnchor="middle"
                fill="#38BDF8"
                fontSize="15"
                fontWeight="900"
                className="font-mono-num"
              >
                {tele.speedKmh}
              </text>
              <text x="102" y="154" textAnchor="middle" fill="#64748B" fontSize="7" className="font-mono-num">
                KM/H
              </text>

              <text
                x="215"
                y="146"
                textAnchor="middle"
                fill="#10B981"
                fontSize="12"
                fontWeight="800"
                className="font-mono-num"
              >
                {(tele.rpm / 1000).toFixed(1)}k
              </text>
              <text x="215" y="154" textAnchor="middle" fill="#64748B" fontSize="7" className="font-mono-num">
                RPM
              </text>

              {/* Rotary Dials & Buttons */}
              <circle cx="60" cy="64" r="6" fill="#E10600" stroke="#090B10" strokeWidth="1.5" />
              <circle cx="260" cy="64" r="6" fill="#10B981" stroke="#090B10" strokeWidth="1.5" />
              <circle cx="122" cy="171" r="7" fill="#F59E0B" stroke="#090B10" strokeWidth="1.5" />
              <circle cx="160" cy="171" r="7" fill="#38BDF8" stroke="#090B10" strokeWidth="1.5" />
              <circle cx="198" cy="171" r="7" fill="#A855F7" stroke="#090B10" strokeWidth="1.5" />
            </svg>
          </div>
          <div className="text-[10px] font-mono-num text-slate-400 mt-5">
            Angle Volant : <strong className="text-white">{tele.steeringDeg > 0 ? `+${tele.steeringDeg}°` : `${tele.steeringDeg}°`}</strong>
          </div>
        </div>

        {/* RIGHT POD: 2D G-FORCE SPHERE + 4-TIRE TEMP DIAGRAM */}
        <div className="col-span-3 bg-[#0E131E] border border-slate-800 rounded-xl p-2.5 flex flex-col items-center justify-between gap-2 h-full">
          <div className="text-[9px] font-mono-num uppercase text-slate-400 font-bold">G-FORCE & PNEUS</div>

          {/* G-Force Radar */}
          <div className="flex flex-col items-center">
            <svg viewBox="0 0 84 84" className="w-[74px] h-[74px]">
              <circle cx="42" cy="42" r="36" fill="#06080D" stroke="#334155" strokeWidth="1.5" />
              <circle cx="42" cy="42" r="20" fill="none" stroke="#1E293B" strokeDasharray="2 2" />
              <line x1="42" y1="6" x2="42" y2="78" stroke="#1E293B" strokeWidth="1" />
              <line x1="6" y1="42" x2="78" y2="42" stroke="#1E293B" strokeWidth="1" />
              <circle cx={gDotX} cy={gDotY} r="5" fill="#E10600" stroke="#FFFFFF" strokeWidth="1.5" />
            </svg>
            <div className="text-[9px] font-mono-num text-slate-300 mt-0.5">
              LAT {Math.abs(tele.latG).toFixed(1)}G • FREIN {Math.abs(Math.min(0, tele.longG)).toFixed(1)}G
            </div>
          </div>

          {/* 4-Corner Tire Temps */}
          <div className="grid grid-cols-2 gap-1.5 w-full font-mono-num text-[9px]">
            {[
              ['FL', flTemp],
              ['FR', frTemp],
              ['RL', rlTemp],
              ['RR', rrTemp],
            ].map(([pos, temp]) => (
              <div
                key={pos as string}
                className="bg-[#080B12] border rounded px-1.5 py-0.5 flex items-center justify-between"
                style={{ borderColor: getTempColor(Number(temp)) }}
              >
                <span className="text-slate-400">{pos}</span>
                <strong style={{ color: getTempColor(Number(temp)) }}>{temp}°</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
