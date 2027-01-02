import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DRIVER_STAT_LABELS, formatLapTime, TIRE_SPECS } from '../data/constants';
import { generateLapTraceComparison } from '../engine/lapTraceEngine';
import {
  CarPerformance,
  Circuit,
  CompletedRaceSummary,
  Driver,
  LapTelemetry,
  RoundPointsSnapshot,
  Team,
} from '../types/f1';

interface RaceTelemetrySuiteProps {
  lapHistory: LapTelemetry[];
  totalLaps: number;
  drivers: Driver[];
  teams: Team[];
  defaultDriverIds: string[];
  summary?: CompletedRaceSummary;
}

export const RaceTelemetrySuite: React.FC<RaceTelemetrySuiteProps> = ({
  lapHistory,
  totalLaps,
  drivers,
  teams,
  defaultDriverIds,
  summary,
}) => {
  const [chartTab, setChartTab] = useState<'pace' | 'gaps' | 'tires' | 'stints'>('pace');
  const [selectedIds, setSelectedIds] = useState<string[]>(() => defaultDriverIds.slice(0, 4));

  const driverMap = useMemo(() => new Map(drivers.map((d) => [d.id, d])), [drivers]);
  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  // Distinct driver colors (handle teammates with dashed/lighter variant)
  const driverMeta = useMemo(() => {
    const usedColors = new Set<string>();
    const map = new Map<string, { code: string; name: string; color: string; dashed: boolean }>();
    selectedIds.forEach((id) => {
      const d = driverMap.get(id);
      const t = d?.teamId ? teamMap.get(d.teamId) : undefined;
      const baseColor = t?.color ?? '#38BDF8';
      const dashed = usedColors.has(baseColor);
      usedColors.add(baseColor);
      map.set(id, {
        code: d?.code ?? id.slice(0, 3).toUpperCase(),
        name: d ? `${d.firstName} ${d.lastName}` : id,
        color: baseColor,
        dashed,
      });
    });
    return map;
  }, [selectedIds, driverMap, teamMap]);

  const activeDriversInRace = useMemo(() => {
    const raw = summary
      ? summary.results.map((r) => ({ id: r.driverId, pos: r.position }))
      : (() => {
          const latest = new Map<string, LapTelemetry>();
          lapHistory.forEach((h) => latest.set(h.driverId, h));
          return Array.from(latest.values())
            .sort((a, b) => a.position - b.position)
            .map((l) => ({ id: l.driverId, pos: l.position }));
        })();
    const seen = new Set<string>();
    return raw.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [lapHistory, summary]);

  const toggleDriver = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      if (prev.length >= 5) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  // Build lap-by-lap rows for Recharts
  const chartData = useMemo(() => {
    const byLap = new Map<number, Record<string, number | string>>();
    for (const h of lapHistory) {
      if (!selectedIds.includes(h.driverId)) continue;
      if (!byLap.has(h.lap)) byLap.set(h.lap, { lap: h.lap, water: h.trackWater });
      const row = byLap.get(h.lap)!;
      // Filter extreme SC/pit spikes in pace view optionally? Keep actual data, capped softly for legibility
      row[`pace_${h.driverId}`] = h.lapTime;
      row[`gap_${h.driverId}`] = +h.gapToLeader.toFixed(2);
      row[`tire_${h.driverId}`] = h.tireLife;
    }
    return Array.from(byLap.values()).sort((a, b) => Number(a.lap) - Number(b.lap));
  }, [lapHistory, selectedIds]);

  const paceDomain = useMemo(() => {
    const vals: number[] = [];
    for (const row of chartData) {
      for (const id of selectedIds) {
        const v = Number(row[`pace_${id}`]);
        if (isFinite(v) && v > 50 && v < 180) vals.push(v);
      }
    }
    if (vals.length === 0) return ['auto', 'auto'] as const;
    vals.sort((a, b) => a - b);
    const min = Math.floor(vals[0] - 0.8);
    // Clip 95th percentile so a single pit-lap spike doesn't squash the normal pace curve
    const p92 = vals[Math.min(vals.length - 1, Math.floor(vals.length * 0.92))];
    const max = Math.ceil(Math.min(vals[vals.length - 1] + 1, p92 + 6));
    return [min, max] as const;
  }, [chartData, selectedIds]);

  return (
    <div className="bg-[#11151E] border border-slate-800/80 rounded-xl p-4 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-base uppercase tracking-wider text-white">
            Télémétrie & Analyse Course
          </h3>
          <p className="text-xs text-slate-400">
            Sélectionne jusqu’à 5 pilotes pour comparer leurs courbes tour par tour.
          </p>
        </div>

        <div className="flex bg-[#090B10] p-1 rounded-lg border border-slate-800">
          {(
            [
              ['pace', 'Chronos / Tour'],
              ['gaps', 'Écart Leader'],
              ['tires', 'Usure Pneus %'],
              ...(summary ? [['stints', 'Stratégies / Relais']] : []),
            ] as [typeof chartTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setChartTab(key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                chartTab === key
                  ? 'bg-[#E10600] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Driver selector chips */}
      {chartTab !== 'stints' && (
        <div className="flex flex-wrap gap-1.5">
          {activeDriversInRace.slice(0, 20).map(({ id, pos }) => {
            const d = driverMap.get(id);
            const t = d?.teamId ? teamMap.get(d.teamId) : undefined;
            if (!d) return null;
            const active = selectedIds.includes(id);
            return (
              <button
                key={id}
                onClick={() => toggleDriver(id)}
                className={`px-2 py-1 rounded text-[11px] font-mono-num font-semibold border flex items-center gap-1.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-slate-800 text-white border-slate-500 shadow-sm'
                    : 'bg-[#0B0E15] text-slate-500 border-slate-800/80 hover:text-slate-300'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: t?.color ?? '#64748B' }}
                />
                <span>
                  P{pos} {d.code}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Chart Area */}
      {chartTab === 'stints' && summary ? (
        <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
          {summary.results.map((res) => {
            const d = driverMap.get(res.driverId);
            const t = teamMap.get(res.teamId);
            return (
              <div
                key={res.driverId}
                className="flex items-center gap-3 text-xs py-1 px-2 rounded bg-[#0B0E15]/80 border border-slate-800/50"
              >
                <div className="w-20 flex items-center gap-1.5 shrink-0 font-mono-num">
                  <span className="text-slate-400 w-5 text-right">
                    {res.dnf ? 'DNF' : `P${res.position}`}
                  </span>
                  <span
                    className="w-1 h-3.5 rounded-full"
                    style={{ backgroundColor: t?.color ?? '#fff' }}
                  />
                  <span className="font-bold text-slate-100">{d?.code}</span>
                </div>
                <div className="flex-1 h-5 bg-[#090B10] rounded overflow-hidden flex border border-slate-800/80">
                  {res.stints.map((stint, sIdx) => {
                    const widthPct = Math.max(
                      3,
                      ((stint.lapsCount || Math.max(1, stint.endLap - stint.startLap)) / totalLaps) * 100
                    );
                    const spec = TIRE_SPECS[stint.compound];
                    return (
                      <div
                        key={sIdx}
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: `${spec.color}33`,
                          borderRight: '2px solid #090B10',
                          borderBottom: `3px solid ${spec.color}`,
                        }}
                        className="h-full flex items-center justify-center font-mono-num text-[10px] font-bold text-slate-100 truncate px-1"
                        title={`${spec.label}: T${stint.startLap} → T${stint.endLap} (${stint.lapsCount} tours)`}
                      >
                        {spec.short} ({stint.lapsCount || Math.max(1, stint.endLap - stint.startLap)})
                      </div>
                    );
                  })}
                </div>
                <div className="w-14 text-right font-mono-num text-[11px] text-slate-400 shrink-0">
                  {res.pitStops} arrêt{res.pitStops > 1 ? 's' : ''}
                </div>
              </div>
            );
          })}
        </div>
      ) : chartData.length === 0 ? (
        <div className="h-[260px] flex items-center justify-center text-sm text-slate-500">
          Les données de télémétrie apparaîtront dès le premier tour complété.
        </div>
      ) : (
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 16, left: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
              <XAxis
                dataKey="lap"
                stroke="#64748B"
                tick={{ fill: '#94A3B8', fontSize: 11 }}
                label={{ value: 'Tour', position: 'insideBottomRight', offset: -2, fill: '#64748B', fontSize: 11 }}
              />
              <YAxis
                stroke="#64748B"
                tick={{ fill: '#94A3B8', fontSize: 11 }}
                reversed={chartTab === 'gaps'}
                domain={
                  chartTab === 'tires'
                    ? [0, 100]
                    : chartTab === 'pace'
                    ? [paceDomain[0], paceDomain[1]]
                    : ['auto', 'auto']
                }
                tickFormatter={(v) =>
                  chartTab === 'pace'
                    ? formatLapTime(Number(v))
                    : chartTab === 'gaps'
                    ? `+${v}s`
                    : `${v}%`
                }
                width={chartTab === 'pace' ? 68 : 48}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0B0E15',
                  borderColor: '#334155',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                labelFormatter={(l) => `Tour ${l}`}
                formatter={(value, name) => {
                  const rawKey = String(name);
                  const id = rawKey.replace(/^(pace|gap|tire)_/, '');
                  const meta = driverMeta.get(id);
                  const num = Number(value);
                  const formatted =
                    chartTab === 'pace'
                      ? formatLapTime(num)
                      : chartTab === 'gaps'
                      ? `+${num.toFixed(2)}s`
                      : `${Math.round(num)}%`;
                  return [formatted, meta?.code ?? id];
                }}
              />
              <Legend
                formatter={(val) => {
                  const id = String(val).replace(/^(pace|gap|tire)_/, '');
                  return driverMeta.get(id)?.code ?? id;
                }}
              />
              {selectedIds.map((id) => {
                const meta = driverMeta.get(id);
                const dataKey =
                  chartTab === 'pace'
                    ? `pace_${id}`
                    : chartTab === 'gaps'
                    ? `gap_${id}`
                    : `tire_${id}`;
                return (
                  <Line
                    key={id}
                    type="monotone"
                    dataKey={dataKey}
                    stroke={meta?.color ?? '#fff'}
                    strokeWidth={2.2}
                    strokeDasharray={meta?.dashed ? '6 3' : undefined}
                    dot={false}
                    isAnimationActive={false}
                  />
                );
              })}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export const CarComparisonRadar: React.FC<{
  team: Team;
  teams: Team[];
}> = ({ team, teams }) => {
  const data = useMemo(() => {
    const keys: { k: keyof CarPerformance; label: string }[] = [
      { k: 'aeroLow', label: 'Aéro Lente' },
      { k: 'aeroHigh', label: 'Aéro Rapide' },
      { k: 'dragEfficiency', label: 'V. Pointe' },
      { k: 'chassis', label: 'Châssis' },
      { k: 'powerUnit', label: 'Moteur PU' },
      { k: 'reliability', label: 'Fiabilité' },
    ];
    return keys.map(({ k, label }) => {
      const avg = teams.reduce((s, t) => s + t.car[k], 0) / teams.length;
      const top = Math.max(...teams.map((t) => t.car[k]));
      return {
        dept: label,
        team: Math.round(team.car[k]),
        gridAvg: Math.round(avg),
        gridBest: Math.round(top),
      };
    });
  }, [team, teams]);

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data}>
          <PolarGrid stroke="#253047" />
          <PolarAngleAxis dataKey="dept" tick={{ fill: '#CBD5E1', fontSize: 11 }} />
          <PolarRadiusAxis angle={30} domain={[65, 100]} tick={{ fill: '#64748B', fontSize: 10 }} />
          <Radar
            name="Top Grille"
            dataKey="gridBest"
            stroke="#64748B"
            fill="#64748B"
            fillOpacity={0.08}
            strokeDasharray="4 4"
          />
          <Radar
            name="Moyenne"
            dataKey="gridAvg"
            stroke="#94A3B8"
            fill="#94A3B8"
            fillOpacity={0.12}
          />
          <Radar
            name={team.shortName}
            dataKey="team"
            stroke={team.color}
            fill={team.color}
            fillOpacity={0.34}
            strokeWidth={2.5}
          />
          <Tooltip
            contentStyle={{ backgroundColor: '#0B0E15', borderColor: '#334155', borderRadius: 8, fontSize: 12 }}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};

export const DriverComparisonRadar: React.FC<{
  driverA: Driver;
  driverB?: Driver | null;
  colorA: string;
  colorB?: string;
}> = ({ driverA, driverB, colorA, colorB = '#94A3B8' }) => {
  const data = useMemo(() => {
    return (Object.keys(DRIVER_STAT_LABELS) as (keyof Driver['stats'])[]).map((k) => ({
      stat: DRIVER_STAT_LABELS[k].short,
      full: DRIVER_STAT_LABELS[k].label,
      a: driverA.stats[k],
      b: driverB ? driverB.stats[k] : 82,
    }));
  }, [driverA, driverB]);

  return (
    <div className="h-[265px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data}>
          <PolarGrid stroke="#253047" />
          <PolarAngleAxis dataKey="stat" tick={{ fill: '#CBD5E1', fontSize: 11, fontWeight: 600 }} />
          <PolarRadiusAxis angle={30} domain={[55, 100]} tick={{ fill: '#64748B', fontSize: 10 }} />
          <Radar
            name={driverB ? driverB.lastName : 'Moyenne F1'}
            dataKey="b"
            stroke={colorB}
            fill={colorB}
            fillOpacity={0.16}
            strokeDasharray="4 3"
          />
          <Radar
            name={driverA.lastName}
            dataKey="a"
            stroke={colorA}
            fill={colorA}
            fillOpacity={0.35}
            strokeWidth={2.4}
          />
          <Tooltip
            contentStyle={{ backgroundColor: '#0B0E15', borderColor: '#334155', borderRadius: 8, fontSize: 12 }}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};

export const GridPerformanceBarChart: React.FC<{ teams: Team[]; playerTeamId: string }> = ({
  teams,
  playerTeamId,
}) => {
  const data = useMemo(() => {
    return [...teams]
      .map((t) => ({
        name: t.shortName,
        id: t.id,
        aero: Math.round((t.car.aeroLow + t.car.aeroHigh) / 2),
        chassis: Math.round(t.car.chassis),
        pu: Math.round(t.car.powerUnit),
        overall: Math.round(
          t.car.aeroLow * 0.2 +
            t.car.aeroHigh * 0.22 +
            t.car.dragEfficiency * 0.16 +
            t.car.chassis * 0.17 +
            t.car.powerUnit * 0.17 +
            t.car.reliability * 0.08
        ),
        color: t.color,
      }))
      .sort((a, b) => b.overall - a.overall);
  }, [teams]);

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 20, left: 24, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
          <XAxis type="number" domain={[70, 100]} stroke="#64748B" tick={{ fill: '#94A3B8', fontSize: 11 }} />
          <YAxis
            type="category"
            dataKey="name"
            stroke="#64748B"
            width={85}
            tick={({ x, y, payload }) => {
              const item = data.find((d) => d.name === payload.value);
              const isPlayer = item?.id === playerTeamId;
              return (
                <text
                  x={x - 6}
                  y={y + 4}
                  textAnchor="end"
                  fill={isPlayer ? '#FFFFFF' : '#94A3B8'}
                  fontWeight={isPlayer ? 800 : 500}
                  fontSize={11}
                >
                  {payload.value}
                </text>
              );
            }}
          />
          <Tooltip
            contentStyle={{ backgroundColor: '#0B0E15', borderColor: '#334155', borderRadius: 8, fontSize: 12 }}
          />
          <Bar dataKey="overall" name="Indice Monoplace" fill="#E10600" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export const CornerTelemetryTraceChart: React.FC<{
  circuits: Circuit[];
  drivers: Driver[];
  teams: Team[];
  defaultCircuitId: string;
  defaultDriverAId: string;
  defaultDriverBId: string;
}> = ({ circuits, drivers, teams, defaultCircuitId, defaultDriverAId, defaultDriverBId }) => {
  const activeDrivers = useMemo(() => drivers.filter((d) => d.teamId !== null), [drivers]);
  const [circuitId, setCircuitId] = useState(defaultCircuitId);
  const [driverAId, setDriverAId] = useState(defaultDriverAId);
  const [driverBId, setDriverBId] = useState(defaultDriverBId);

  const circuit = circuits.find((c) => c.id === circuitId) ?? circuits[0];
  const drvA = activeDrivers.find((d) => d.id === driverAId) ?? activeDrivers[0];
  const drvB = activeDrivers.find((d) => d.id === driverBId) ?? activeDrivers[1] ?? activeDrivers[0];
  const teamA = teams.find((t) => t.id === drvA?.teamId) ?? teams[0];
  const teamB = teams.find((t) => t.id === drvB?.teamId) ?? teams[1] ?? teams[0];

  const report = useMemo(() => {
    if (!circuit || !drvA || !drvB || !teamA || !teamB) return null;
    return generateLapTraceComparison(circuit, drvA, teamA, drvB, teamB);
  }, [circuit, drvA, drvB, teamA, teamB]);

  if (!report) return null;

  const sameColor = teamA.color === teamB.color;
  const colorA = teamA.color;
  const colorB = sameColor ? '#38BDF8' : teamB.color;

  return (
    <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-base uppercase text-white">
            Télémétrie Tour Lancé — Vitesse, Gaz/Frein & Delta-t par Virage
          </h3>
          <p className="text-xs text-slate-400">
            Calculé sur la courbure géométrique réelle du circuit ({circuit.lengthKm} km, {circuit.drsZones.length} zones DRS).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={circuit.id}
            onChange={(e) => setCircuitId(e.target.value)}
            className="bg-[#090B10] border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
          >
            {circuits.map((c) => (
              <option key={c.id} value={c.id}>
                {c.city} — {c.country}
              </option>
            ))}
          </select>
          <select
            value={drvA.id}
            onChange={(e) => setDriverAId(e.target.value)}
            className="bg-[#090B10] border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
          >
            {activeDrivers.map((d) => (
              <option key={d.id} value={d.id}>
                A: {d.code} ({d.lastName})
              </option>
            ))}
          </select>
          <span className="text-slate-500 font-bold">vs</span>
          <select
            value={drvB.id}
            onChange={(e) => setDriverBId(e.target.value)}
            className="bg-[#090B10] border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
          >
            {activeDrivers.map((d) => (
              <option key={d.id} value={d.id}>
                B: {d.code} ({d.lastName})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Telemetry Sector Breakdown KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5 font-mono-num text-xs">
        <div className="bg-[#0B0E15] border border-slate-800 rounded-lg p-2.5">
          <div className="text-[10px] text-slate-400">V-MAX ({drvA.code} / {drvB.code})</div>
          <div className="font-bold text-white mt-0.5">
            {report.topSpeedA} / {report.topSpeedB} km/h
          </div>
        </div>
        <div className="bg-[#0B0E15] border border-slate-800 rounded-lg p-2.5">
          <div className="text-[10px] text-slate-400">LIGNES DROITES</div>
          <div className={`font-bold mt-0.5 ${report.straightDeltaSec <= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {report.straightDeltaSec > 0 ? '+' : ''}
            {report.straightDeltaSec.toFixed(3)}s
          </div>
        </div>
        <div className="bg-[#0B0E15] border border-slate-800 rounded-lg p-2.5">
          <div className="text-[10px] text-slate-400">VIRAGES LENTS</div>
          <div className={`font-bold mt-0.5 ${report.slowCornerDeltaSec <= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {report.slowCornerDeltaSec > 0 ? '+' : ''}
            {report.slowCornerDeltaSec.toFixed(3)}s
          </div>
        </div>
        <div className="bg-[#0B0E15] border border-slate-800 rounded-lg p-2.5">
          <div className="text-[10px] text-slate-400">VIRAGES RAPIDES</div>
          <div className={`font-bold mt-0.5 ${report.fastCornerDeltaSec <= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {report.fastCornerDeltaSec > 0 ? '+' : ''}
            {report.fastCornerDeltaSec.toFixed(3)}s
          </div>
        </div>
        <div className="bg-[#0B0E15] border border-slate-800 rounded-lg p-2.5">
          <div className="text-[10px] text-slate-400">DELTA FINAL ({drvA.code})</div>
          <div className={`font-black text-sm mt-0.5 ${report.finalDeltaSec <= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {report.finalDeltaSec > 0 ? '+' : ''}
            {report.finalDeltaSec.toFixed(3)}s
          </div>
        </div>
      </div>

      {/* Speed Trace Chart */}
      <div className="h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={report.samples} margin={{ top: 6, right: 16, left: 0, bottom: 2 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
            <XAxis
              dataKey="distKm"
              stroke="#64748B"
              tick={{ fill: '#94A3B8', fontSize: 10 }}
              tickFormatter={(v) => `${v}km`}
            />
            <YAxis
              domain={[60, 360]}
              stroke="#64748B"
              tick={{ fill: '#94A3B8', fontSize: 10 }}
              tickFormatter={(v) => `${v}`}
              width={40}
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#0B0E15', borderColor: '#334155', fontSize: 11, borderRadius: 8 }}
              labelFormatter={(km) => `Distance : ${km} km`}
              formatter={(value, name) => {
                if (name === 'speedA') return [`${value} km/h`, drvA.code];
                if (name === 'speedB') return [`${value} km/h`, drvB.code];
                return [String(value), String(name)];
              }}
            />
            <Legend
              formatter={(v) => (v === 'speedA' ? `${drvA.code} (km/h)` : `${drvB.code} (km/h)`)}
              wrapperStyle={{ fontSize: 11 }}
            />
            <Line type="monotone" dataKey="speedA" stroke={colorA} strokeWidth={2.2} dot={false} isAnimationActive={false} />
            <Line
              type="monotone"
              dataKey="speedB"
              stroke={colorB}
              strokeWidth={2}
              strokeDasharray="5 3"
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Throttle / Brake & Delta-t Trace */}
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <div className="text-[11px] font-mono-num text-slate-400 mb-1">
            Accélérateur (Vert) & Freinage (Rouge) — {drvA.code}
          </div>
          <div className="h-[135px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={report.samples} margin={{ top: 4, right: 10, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="distKm" tick={{ fill: '#64748B', fontSize: 9 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 9 }} />
                <Line type="stepAfter" dataKey="throttleA" stroke="#22C55E" strokeWidth={1.8} dot={false} isAnimationActive={false} />
                <Line type="stepAfter" dataKey="brakeA" stroke="#EF4444" strokeWidth={1.8} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div>
          <div className="text-[11px] font-mono-num text-slate-400 mb-1">
            Écart Cumulé Delta-t (s) — Négatif = {drvA.code} devant {drvB.code}
          </div>
          <div className="h-[135px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={report.samples} margin={{ top: 4, right: 10, left: -4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="distKm" tick={{ fill: '#64748B', fontSize: 9 }} />
                <YAxis tick={{ fill: '#64748B', fontSize: 9 }} tickFormatter={(v) => `${Number(v).toFixed(2)}s`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0B0E15', borderColor: '#334155', fontSize: 11 }}
                  formatter={(v) => [`${Number(v) > 0 ? '+' : ''}${Number(v).toFixed(3)}s`, `Delta ${drvA.code}`]}
                />
                <Line type="monotone" dataKey="deltaSec" stroke="#FACC15" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ChampionshipProgressionChart: React.FC<{
  progression: RoundPointsSnapshot[];
  drivers: Driver[];
  teams: Team[];
  mode: 'WDC' | 'WCC';
  highlightId?: string | null;
}> = ({ progression, drivers, teams, mode, highlightId }) => {
  const topIds = useMemo(() => {
    if (progression.length === 0) return [];
    const last = progression[progression.length - 1];
    const source = mode === 'WDC' ? last.driverPoints : last.constructorPoints;
    const sorted = Object.entries(source)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([id]) => id);
    if (highlightId && !sorted.includes(highlightId)) {
      sorted.push(highlightId);
    }
    return Array.from(new Set(sorted));
  }, [progression, mode, highlightId]);

  const data = useMemo(() => {
    return progression.map((snap) => {
      const row: Record<string, string | number> = { gp: `R${snap.round} ${snap.gpShort}` };
      const src = mode === 'WDC' ? snap.driverPoints : snap.constructorPoints;
      topIds.forEach((id) => {
        row[id] = src[id] ?? 0;
      });
      return row;
    });
  }, [progression, topIds, mode]);

  if (progression.length === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center text-xs text-slate-500">
        La courbe d’évolution du championnat s’affichera dès la fin du premier Grand Prix.
      </div>
    );
  }

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
          <XAxis dataKey="gp" stroke="#64748B" tick={{ fill: '#94A3B8', fontSize: 10 }} />
          <YAxis stroke="#64748B" tick={{ fill: '#94A3B8', fontSize: 11 }} />
          <Tooltip
            contentStyle={{ backgroundColor: '#0B0E15', borderColor: '#334155', fontSize: 11, borderRadius: 8 }}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {topIds.map((id, i) => {
            let label = id;
            let color = '#E10600';
            if (mode === 'WDC') {
              const d = drivers.find((x) => x.id === id);
              const t = teams.find((x) => x.id === d?.teamId);
              label = d?.code ?? id;
              color = t?.color ?? '#38BDF8';
            } else {
              const t = teams.find((x) => x.id === id);
              label = t?.shortName ?? id;
              color = t?.color ?? '#38BDF8';
            }
            return (
              <Line
                key={id}
                type="monotone"
                dataKey={id}
                name={label}
                stroke={color}
                strokeWidth={id === highlightId ? 3 : 2}
                strokeDasharray={i % 2 === 1 && mode === 'WDC' ? '5 3' : undefined}
                dot={{ r: 3 }}
                isAnimationActive={false}
              />
            );
          })}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

