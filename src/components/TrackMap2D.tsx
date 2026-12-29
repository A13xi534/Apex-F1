import React, { useMemo } from 'react';
import { NIGHT_CIRCUIT_IDS } from '../data/achievementsCatalog';
import { TIRE_SPECS } from '../data/constants';
import { TrackIncidentMarker } from '../engine/raceEngine';
import { getPointOnTrack, getSampledTrack } from '../engine/trackGeometry';
import { Circuit, Driver, RaceCarState, RaceFlag, Team } from '../types/f1';

export interface PitGhostMarker {
  code: string;
  progress: number;
  color: string;
  projectedPos: number;
}

interface TrackMap2DProps {
  circuit: Circuit;
  cars?: RaceCarState[];
  teamsMap?: Map<string, Team>;
  driversMap?: Map<string, Driver>;
  highlightedDriverIds?: string[];
  selectedDriverId?: string | null;
  onSelectDriver?: (driverId: string) => void;
  pitGhosts?: PitGhostMarker[];
  flag?: RaceFlag;
  yellowSector?: 1 | 2 | 3 | null;
  incidentMarkers?: TrackIncidentMarker[];
  waterLevel?: number;
  compact?: boolean;
}

export const TrackMap2D: React.FC<TrackMap2DProps> = ({
  circuit,
  cars,
  teamsMap,
  driversMap,
  highlightedDriverIds = [],
  selectedDriverId,
  onSelectDriver,
  pitGhosts = [],
  flag = 'GREEN',
  yellowSector = null,
  incidentMarkers = [],
  waterLevel = 0,
  compact = false,
}) => {
  const track = useMemo(() => getSampledTrack(circuit), [circuit]);

  const highlightSet = useMemo(() => new Set(highlightedDriverIds), [highlightedDriverIds]);

  // Draw highlighted/selected cars last so they stay on top
  const orderedCars = useMemo(() => {
    if (!cars) return [];
    return [...cars]
      .filter((c) => !c.dnf)
      .sort((a, b) => {
        const aTop = a.driverId === selectedDriverId ? 3 : highlightSet.has(a.driverId) ? 2 : a.position === 1 ? 1 : 0;
        const bTop = b.driverId === selectedDriverId ? 3 : highlightSet.has(b.driverId) ? 2 : b.position === 1 ? 1 : 0;
        return aTop - bTop;
      });
  }, [cars, selectedDriverId, highlightSet]);

  const flagColor =
    flag === 'RED'
      ? '#EF4444'
      : flag === 'SC' || flag === 'VSC'
      ? '#FACC15'
      : flag === 'YELLOW'
      ? '#EAB308'
      : flag === 'CHEQUERED'
      ? '#FFFFFF'
      : '#22C55E';

  const sf = track.startFinish;
  const isNight = NIGHT_CIRCUIT_IDS.has(circuit.id);
  const isCautionFlag = flag === 'SC' || flag === 'VSC' || flag === 'YELLOW';
  const leaderCar = useMemo(() => {
    if (!cars) return null;
    return cars.find((c) => !c.dnf && c.position === 1) ?? cars.find((c) => !c.dnf) ?? null;
  }, [cars]);

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center select-none rounded-xl transition-all duration-300 ${
        isNight ? 'bg-gradient-to-b from-[#06091A] via-[#070B1E] to-[#050712]' : ''
      } ${
        !compact && flag === 'RED'
          ? 'ring-2 ring-red-500 shadow-[0_0_28px_rgba(239,68,68,0.4)]'
          : !compact && (flag === 'SC' || flag === 'VSC')
          ? 'ring-2 ring-yellow-400 shadow-[0_0_28px_rgba(250,204,21,0.38)]'
          : !compact && flag === 'YELLOW'
          ? 'ring-2 ring-yellow-400/80 shadow-[0_0_18px_rgba(250,204,21,0.28)]'
          : isNight && !compact
          ? 'ring-1 ring-indigo-500/40 shadow-[inset_0_0_45px_rgba(56,189,248,0.12)]'
          : ''
      }`}
    >
      {/* Night Race Floodlights Badge */}
      {isNight && !compact && !isCautionFlag && flag !== 'RED' && (
        <div className="absolute top-2 left-2 z-10 px-2.5 py-1 rounded-lg bg-indigo-950/90 border border-indigo-400/40 text-indigo-200 font-mono-num text-[10px] font-bold uppercase flex items-center gap-1.5">
          <span>🌙</span> COURSE DE NUIT • PROJECTEURS
        </div>
      )}
      {/* Prominent on-map FIA flag badge during Caution / SC / VSC / Red */}
      {!compact && (isCautionFlag || flag === 'RED') && (
        <div
          className={`absolute top-2 left-2 z-10 px-3 py-1.5 rounded-lg font-mono-num text-xs font-black uppercase tracking-wider shadow-lg flex items-center gap-2 animate-pulse ${
            flag === 'RED'
              ? 'bg-red-600 text-white border border-red-300'
              : flag === 'SC'
              ? 'bg-amber-400 text-slate-950 border border-yellow-200'
              : flag === 'VSC'
              ? 'bg-yellow-400 text-slate-950 border border-yellow-200'
              : 'bg-yellow-400 text-slate-950 border border-amber-200'
          }`}
        >
          <span>{flag === 'RED' ? '🚩' : flag === 'SC' ? '🚨' : '⚠️'}</span>
          <span>
            {flag === 'RED'
              ? 'RED FLAG — SESSION STOPPED'
              : flag === 'SC'
              ? 'SAFETY CAR DEPLOYED'
              : flag === 'VSC'
              ? 'VIRTUAL SAFETY CAR'
              : `DRAPEAU JAUNE — SECTEUR ${yellowSector ?? ''}`}
          </span>
        </div>
      )}

      {/* Subtle rain tint + animated diagonal rain streaks overlay */}
      {waterLevel >= 18 && (
        <>
          <div
            className="absolute inset-0 pointer-events-none rounded-xl transition-opacity duration-700"
            style={{
              background:
                waterLevel >= 55
                  ? 'radial-gradient(circle at 50% 40%, rgba(59,130,246,0.22), rgba(15,23,42,0.06))'
                  : 'radial-gradient(circle at 50% 40%, rgba(16,185,129,0.14), rgba(15,23,42,0.03))',
            }}
          />
          <div
            className="f1-rain-overlay absolute inset-0 pointer-events-none rounded-xl"
            style={{ opacity: waterLevel >= 55 ? 0.55 : 0.3 }}
          />
        </>
      )}

      <svg
        viewBox="80 65 840 465"
        className={`w-full ${compact ? 'max-h-[210px]' : 'max-h-[430px]'} overflow-visible`}
      >
        <defs>
          <filter id="trackGlow" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
          <filter id="carGlow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
          <radialGradient id="nightFloodTL" cx="0%" cy="0%" r="60%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="nightFloodBR" cx="100%" cy="100%" r="60%">
            <stop offset="0%" stopColor="#A855F7" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#A855F7" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Night stadium floodlights ambient glow */}
        {isNight && (
          <>
            <rect x="80" y="65" width="840" height="465" fill="url(#nightFloodTL)" />
            <rect x="80" y="65" width="840" height="465" fill="url(#nightFloodBR)" />
          </>
        )}

        {/* Outer track glow / apron shadow */}
        <path
          d={track.fullPathD}
          fill="none"
          stroke={waterLevel >= 20 ? '#1E3A5F' : isNight ? '#1E293B' : '#182030'}
          strokeWidth={compact ? 25 : 28}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Red-and-white kerb accent ring under asphalt edge */}
        <path
          d={track.fullPathD}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity={0.22}
          strokeWidth={compact ? 20 : 22}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d={track.fullPathD}
          fill="none"
          stroke="#DC2626"
          strokeOpacity={0.38}
          strokeWidth={compact ? 20 : 22}
          strokeDasharray="10 10"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Main dark asphalt surface */}
        <path
          d={track.fullPathD}
          fill="none"
          stroke="#0C1018"
          strokeWidth={compact ? 14 : 16}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Subtle glossy racing-line sheen */}
        <path
          d={track.fullPathD}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity={0.07}
          strokeWidth={compact ? 4 : 5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Sector colored centerlines */}
        <path
          d={track.sectorPaths[0]}
          fill="none"
          stroke="#EF4444"
          strokeOpacity={0.55}
          strokeWidth={compact ? 3 : 3.5}
          strokeLinecap="round"
        />
        <path
          d={track.sectorPaths[1]}
          fill="none"
          stroke="#38BDF8"
          strokeOpacity={0.55}
          strokeWidth={compact ? 3 : 3.5}
          strokeLinecap="round"
        />
        <path
          d={track.sectorPaths[2]}
          fill="none"
          stroke="#FACC15"
          strokeOpacity={0.55}
          strokeWidth={compact ? 3 : 3.5}
          strokeLinecap="round"
        />

        {/* Full-track flashing yellow overlay for SC / VSC */}
        {!compact && (flag === 'SC' || flag === 'VSC') && (
          <path
            d={track.fullPathD}
            fill="none"
            stroke="#FACC15"
            strokeWidth={11}
            strokeOpacity={0.52}
            strokeLinejoin="round"
            strokeLinecap="round"
            className="animate-pulse"
          />
        )}

        {/* Thick pulsing Yellow Flag sector highlight */}
        {!compact && yellowSector && track.sectorPaths[yellowSector - 1] && (
          <path
            d={track.sectorPaths[yellowSector - 1]}
            fill="none"
            stroke="#FACC15"
            strokeWidth={14}
            strokeOpacity={0.92}
            strokeLinejoin="round"
            strokeLinecap="round"
            className="animate-pulse"
          />
        )}

        {/* DRS Zones highlighted in neon emerald */}
        {track.drsPaths.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill="none"
            stroke="#10B981"
            strokeWidth={compact ? 5 : 5.5}
            strokeDasharray="10 6"
            strokeOpacity={0.9}
            filter="url(#trackGlow)"
          />
        ))}

        {/* Start / Finish Checkered Gantry Strip */}
        <line
          x1={sf.x - sf.nx * 16}
          y1={sf.y - sf.ny * 16}
          x2={sf.x + sf.nx * 16}
          y2={sf.y + sf.ny * 16}
          stroke="#090B10"
          strokeWidth={8}
        />
        <line
          x1={sf.x - sf.nx * 16 - sf.ny * 2}
          y1={sf.y - sf.ny * 16 + sf.nx * 2}
          x2={sf.x + sf.nx * 16 - sf.ny * 2}
          y2={sf.y + sf.ny * 16 + sf.nx * 2}
          stroke="#FFFFFF"
          strokeWidth={3.5}
          strokeDasharray="4 4"
        />
        <line
          x1={sf.x - sf.nx * 16 + sf.ny * 2}
          y1={sf.y - sf.ny * 16 - sf.nx * 2}
          x2={sf.x + sf.nx * 16 + sf.ny * 2}
          y2={sf.y + sf.ny * 16 - sf.nx * 2}
          stroke="#FFFFFF"
          strokeWidth={3.5}
          strokeDasharray="4 4"
          strokeDashoffset={4}
        />
        {!compact && (
          <g transform={`translate(${(sf.x + sf.nx * 28).toFixed(1)}, ${(sf.y + sf.ny * 28).toFixed(1)})`}>
            <rect
              x={-16}
              y={-9}
              width={32}
              height={14}
              rx={3}
              fill="rgba(15,23,42,0.92)"
              stroke="#FFFFFF"
              strokeOpacity={0.5}
              strokeWidth={1}
            />
            <text
              x={0}
              y={1.5}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="8.5"
              fontWeight="900"
              className="font-mono-num"
            >
              S/F
            </text>
          </g>
        )}

        {/* Pit Rejoin Ghost Markers (AWS Pit Window) */}
        {!compact &&
          pitGhosts.map((g, idx) => {
            const [gx, gy] = getPointOnTrack(circuit, g.progress);
            return (
              <g key={`ghost-${g.code}-${idx}`} transform={`translate(${gx.toFixed(1)}, ${gy.toFixed(1)})`}>
                <circle
                  r={10}
                  fill={`${g.color}22`}
                  stroke="#FACC15"
                  strokeWidth={2}
                  strokeDasharray="3 2"
                />
                <g transform="translate(-26, 15)">
                  <rect
                    x={0}
                    y={-10}
                    width={52}
                    height={14}
                    rx={3}
                    fill="rgba(15,23,42,0.9)"
                    stroke="#FACC15"
                    strokeWidth={0.9}
                  />
                  <text
                    x={26}
                    y={0}
                    textAnchor="middle"
                    fill="#FDE047"
                    fontSize="8.5"
                    fontWeight="700"
                    className="font-mono-num"
                  >
                    PIT P{g.projectedPos}
                  </text>
                </g>
              </g>
            );
          })}

        {/* Active Incident Markers (Yellow Flag / Crash on Track) */}
        {!compact &&
          incidentMarkers.map((m) => {
            const [ix, iy] = getPointOnTrack(circuit, m.progress);
            const isCrash = m.type === 'CRASH';
            return (
              <g key={m.id} transform={`translate(${ix.toFixed(1)}, ${iy.toFixed(1)})`}>
                <circle
                  r={18}
                  fill={isCrash ? 'rgba(239,68,68,0.28)' : 'rgba(250,204,21,0.28)'}
                  stroke={isCrash ? '#EF4444' : '#FACC15'}
                  strokeWidth={2.5}
                  className="animate-pulse"
                />
                <circle
                  r={10}
                  fill={isCrash ? '#DC2626' : '#FACC15'}
                  stroke="#090B10"
                  strokeWidth={2}
                />
                <text
                  x={0}
                  y={3.5}
                  textAnchor="middle"
                  fill={isCrash ? '#FFFFFF' : '#090B10'}
                  fontSize="10"
                  fontWeight="900"
                >
                  {isCrash ? '✕' : '!'}
                </text>
                <g transform="translate(-24, -26)">
                  <rect
                    x={0}
                    y={0}
                    width={48}
                    height={15}
                    rx={3}
                    fill={isCrash ? '#991B1B' : '#CA8A04'}
                    stroke={isCrash ? '#FCA5A5' : '#FEF08A'}
                    strokeWidth={1}
                  />
                  <text
                    x={24}
                    y={11}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="8.5"
                    fontWeight="800"
                    className="font-mono-num"
                  >
                    {isCrash ? `💥 ${m.code}` : `⚠️ ${m.code}`}
                  </text>
                </g>
              </g>
            );
          })}

        {/* Safety Car Physical Vehicle Marker Ahead of Leader */}
        {!compact && flag === 'SC' && leaderCar && (() => {
          const scProgress = (leaderCar.trackProgress + 0.032) % 1;
          const [sx, sy] = getPointOnTrack(circuit, scProgress);
          return (
            <g transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)})`}>
              <circle
                r={17}
                fill="rgba(250,204,21,0.3)"
                stroke="#FACC15"
                strokeWidth={2.5}
                className="animate-pulse"
              />
              <rect
                x={-13}
                y={-9}
                width={26}
                height={18}
                rx={4}
                fill="#F59E0B"
                stroke="#FFFFFF"
                strokeWidth={2}
              />
              <text
                x={0}
                y={3.5}
                textAnchor="middle"
                fill="#090B10"
                fontSize="10"
                fontWeight="900"
                className="font-mono-num"
              >
                SC
              </text>
            </g>
          );
        })()}

        {/* Live Cars */}
        {orderedCars.map((car) => {
          const [cx, cy] = getPointOnTrack(circuit, car.trackProgress);
          const team = teamsMap?.get(car.teamId);
          const driver = driversMap?.get(car.driverId);
          const color = team?.color ?? '#FFFFFF';
          const isPlayer = highlightSet.has(car.driverId);
          const isSelected = car.driverId === selectedDriverId;
          const isLeader = car.position === 1;
          const showLabel = !compact && (isPlayer || isSelected || isLeader || car.position <= 3);
          const radius = isSelected ? 10 : isPlayer ? 8.5 : 6.5;

          return (
            <g
              key={car.driverId}
              transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)})`}
              onClick={() => onSelectDriver?.(car.driverId)}
              className={onSelectDriver ? 'cursor-pointer' : ''}
            >
              {/* Halo pulse for player or selected car */}
              {(isPlayer || isSelected) && (
                <circle
                  r={radius + 6}
                  fill="none"
                  stroke={isSelected ? '#FFFFFF' : color}
                  strokeWidth={2}
                  strokeOpacity={0.7}
                />
              )}

              {/* Pit indicator ring */}
              {car.inPit && (
                <circle r={radius + 3} fill="none" stroke="#F59E0B" strokeWidth={2.5} strokeDasharray="3 2" />
              )}

              {/* Car dot */}
              <circle
                r={radius}
                fill={color}
                stroke={isSelected ? '#FFFFFF' : '#090B10'}
                strokeWidth={2}
                filter={isPlayer || isSelected || isLeader ? 'url(#carGlow)' : undefined}
              />

              {/* Tire compound micro-dot */}
              <circle
                r={2.5}
                cx={radius * 0.72}
                cy={-radius * 0.72}
                fill={TIRE_SPECS[car.compound].color}
                stroke="#090B10"
                strokeWidth={0.8}
              />

              {showLabel && driver && (
                <g transform="translate(12, -8)">
                  <rect
                    x={-2}
                    y={-11}
                    width={46}
                    height={16}
                    rx={3}
                    fill={isSelected ? '#E10600' : isPlayer ? '#0F172A' : 'rgba(9,11,16,0.88)'}
                    stroke={isPlayer || isSelected ? color : '#334155'}
                    strokeWidth={1}
                  />
                  <text
                    x={21}
                    y={0}
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="10"
                    fontWeight="700"
                    className="font-mono-num"
                  >
                    {car.position}.{driver.code}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>

      {/* Track legend pill */}
      {!compact && (
        <div className="absolute bottom-2 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pointer-events-none">
          <div className="flex items-center gap-3 bg-[#0D1017]/85 px-2.5 py-1 rounded-md border border-slate-800/80">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-1 rounded bg-red-500 inline-block" /> S1
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-1 rounded bg-sky-400 inline-block" /> S2
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-1 rounded bg-yellow-400 inline-block" /> S3
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-1 rounded bg-emerald-500 inline-block" /> DRS
            </span>
          </div>
          {cars && (
            <div className="flex items-center gap-2 bg-[#0D1017]/85 px-2.5 py-1 rounded-md border border-slate-800/80">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: flagColor }} />
              <span className="font-mono-num font-semibold text-slate-200">
                {flag === 'RED'
                  ? 'DRAPEAU ROUGE'
                  : flag === 'SC'
                  ? 'SAFETY CAR'
                  : flag === 'VSC'
                  ? 'VIRTUAL SC'
                  : flag === 'YELLOW'
                  ? `DRAPEAU JAUNE S${yellowSector ?? ''}`
                  : flag === 'CHEQUERED'
                  ? 'DRAPEAU À DAMIER'
                  : 'PISTE VERTE'}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
