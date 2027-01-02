import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle,
  Clock,
  Cpu,
  DollarSign,
  FlaskConical,
  GraduationCap,
  Scale,
  ShieldAlert,
  TrendingUp,
  UserPlus,
  Users,
  Wind,
  Wrench,
} from 'lucide-react';
import { ENGINE_SUPPLIER_OPTIONS } from '../data/careerDeepData';
import {
  DEPARTMENT_INFO,
  formatMoney,
  getCarOverall,
  getDriverOverall,
} from '../data/constants';
import {
  CarDepartment,
  CareerState,
  Driver,
  DriverTrainingFocus,
  EngineSupplierOption,
  SparePartType,
  TeamPriorityPolicy,
} from '../types/f1';
import { ContractNegotiationModal } from './ContractNegotiationModal';
import { CountryFlag } from './CountryFlag';
import { PowerUnitPanel } from './PowerUnitPanel';
import { CarComparisonRadar, GridPerformanceBarChart } from './TelemetryCharts';

interface ManagerPanelsProps {
  state: CareerState;
  tab: 'rd' | 'finances' | 'team';
  onLaunchUpgrade: (dept: CarDepartment, risk: 'SAFE' | 'BALANCED' | 'AGGRESSIVE') => void;
  onUpgradeFacility: (target: 'factory' | 'windTunnel' | 'simulator' | 'pitCrew') => void;
  onSignDriver: (
    driverId: string,
    replaceSeat: 1 | 2,
    customTerms?: { salary: number; years: number; signingFee: number }
  ) => void;
  onReplacePuPart: (driverId: string, part: 'ice' | 'ers' | 'gearbox') => void;
  onRecruitAcademy: (driverId: string) => void;
  onPromoteAcademy: (driverId: string, replaceSeat: 1 | 2) => void;
  onInvestNextReg: () => void;
  onManufactureSpare: (part: SparePartType, urgent: boolean) => void;
  onAssignPrototype: (driverId: string) => void;
  onVoteFia: (optionId: string) => void;
  onFileFiaProtest: (targetTeamId: string) => void;
  onHireStaff: (candidateId: string) => void;
  onScoutProspect: (prospectId: string) => void;
  onSignProspect: (prospectId: string) => void;
  onSwitchEngine: (supplierId: EngineSupplierOption['id']) => void;
  onRushUpgrade: (upgradeId: string) => void;
  onRenewDriver: (driverId: string) => void;
  onSetTeamPriority: (policy: TeamPriorityPolicy) => void;
  onSetDriverFocus: (driverId: string, focus: DriverTrainingFocus) => void;
  onGrantMoraleBonus: () => void;
  onEmergencyInjection: () => void;
  onSignTeamSponsor: (offerId: string) => void;
  onRunRookieFp1: (driverId: string) => void;
}

export const ManagerPanels: React.FC<ManagerPanelsProps> = ({
  state,
  tab,
  onLaunchUpgrade,
  onUpgradeFacility,
  onSignDriver,
  onReplacePuPart,
  onRecruitAcademy,
  onPromoteAcademy,
  onInvestNextReg,
  onManufactureSpare,
  onAssignPrototype,
  onVoteFia,
  onFileFiaProtest,
  onHireStaff,
  onScoutProspect,
  onSignProspect,
  onSwitchEngine,
  onRushUpgrade,
  onRenewDriver,
  onSetTeamPriority,
  onSetDriverFocus,
  onGrantMoraleBonus,
  onEmergencyInjection,
  onSignTeamSponsor,
  onRunRookieFp1,
}) => {
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const teamDrivers = state.drivers.filter((d) => d.teamId === team.id).sort((a, b) => (a.seat ?? 9) - (b.seat ?? 9));

  const [selectedDept, setSelectedDept] = useState<CarDepartment>('aeroHigh');
  const [riskLevel, setRiskLevel] = useState<'SAFE' | 'BALANCED' | 'AGGRESSIVE'>('BALANCED');
  const [replaceSeat, setReplaceSeat] = useState<1 | 2>(2);
  const [marketFilter, setMarketFilter] = useState<'FREE' | 'ALL'>('FREE');
  const [marketSearch, setMarketSearch] = useState('');
  const [marketSort, setMarketSort] = useState<'OVR' | 'POT' | 'SALARY'>('OVR');
  const [negotiatingDriver, setNegotiatingDriver] = useState<Driver | null>(null);
  const rivalTeams = state.teams.filter((t) => t.id !== team.id);
  const [protestTargetId, setProtestTargetId] = useState<string>(rivalTeams[0]?.id ?? '');
  const [subTab, setSubTab] = useState<'rd' | 'team' | 'finances'>(tab);

  useEffect(() => {
    setSubTab(tab);
  }, [tab]);

  const subTabBar = (
    <div className="flex flex-wrap gap-2 bg-[#11151E] border border-slate-800 rounded-2xl p-2">
      <button
        onClick={() => setSubTab('rd')}
        className={`flex-1 min-w-[140px] px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
          subTab === 'rd'
            ? 'bg-[#E10600] text-white shadow-md shadow-red-950/50'
            : 'bg-[#0B0E15] text-slate-400 hover:text-white border border-slate-800'
        }`}
      >
        <span>🔬 R&D & Moteurs PU</span>
        <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-black/30 text-amber-200 font-bold">
          {team.activeUpgrades.length}/3
        </span>
      </button>
      <button
        onClick={() => setSubTab('team')}
        className={`flex-1 min-w-[140px] px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
          subTab === 'team'
            ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-950/40'
            : 'bg-[#0B0E15] text-slate-400 hover:text-white border border-slate-800'
        }`}
      >
        <span>👥 Écurie & Mercato</span>
        {(state.rookieFp1DoneThisSeason ?? 0) < 2 && (
          <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-purple-500/30 text-purple-100 font-bold">
            EL1 {state.rookieFp1DoneThisSeason ?? 0}/2
          </span>
        )}
      </button>
      <button
        onClick={() => setSubTab('finances')}
        className={`flex-1 min-w-[140px] px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
          subTab === 'finances'
            ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-950/40'
            : 'bg-[#0B0E15] text-slate-400 hover:text-white border border-slate-800'
        }`}
      >
        <span>💰 Finances & FIA</span>
        <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-black/25 font-bold">
          {formatMoney(team.budget)}
        </span>
      </button>
    </div>
  );

  const deptRanks = useMemo(() => {
    const res = {} as Record<CarDepartment, number>;
    (Object.keys(DEPARTMENT_INFO) as CarDepartment[]).forEach((dept) => {
      const sorted = [...state.teams].sort((a, b) => b.car[dept] - a.car[dept]);
      res[dept] = sorted.findIndex((t) => t.id === team.id) + 1;
    });
    return res;
  }, [state.teams, team.id]);

  // === R&D ENGINEERING TAB ===
  if (subTab === 'rd') {
    const info = DEPARTMENT_INFO[selectedDept];
    const costMult = riskLevel === 'AGGRESSIVE' ? 1.35 : riskLevel === 'SAFE' ? 0.85 : 1.0;
    const gainMult = riskLevel === 'AGGRESSIVE' ? 1.45 : riskLevel === 'SAFE' ? 0.72 : 1.0;
    const projCost = +(info.baseCost * costMult).toFixed(2);
    const projWt = Math.round(info.wtHours * (riskLevel === 'AGGRESSIVE' ? 1.25 : 1));
    const facilityBonus = (team.facilities.windTunnel + team.facilities.factory) * 0.14;
    const staffBonus = (team.staff.technicalDirector.rating + team.staff.headOfAero.rating - 160) * 0.04;
    const projGain = +(Math.max(1.2, (2.2 + facilityBonus + staffBonus) * gainMult)).toFixed(1);

    const canAfford =
      team.budget >= projCost &&
      team.costCapUsed + projCost <= team.costCapLimit &&
      team.windTunnelHours >= projWt &&
      team.activeUpgrades.length < 3;

    return (
      <div className="space-y-5">
        {subTabBar}
        {/* Top Engineering KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-[#11151E] border border-slate-800 rounded-xl p-4">
            <div className="text-[11px] text-slate-400 uppercase">Indice Monoplace</div>
            <div className="font-mono-num text-2xl font-black text-white mt-0.5">
              {getCarOverall(team.car)}<span className="text-sm text-slate-500">/100</span>
            </div>
          </div>
          <div className="bg-[#11151E] border border-slate-800 rounded-xl p-4">
            <div className="text-[11px] text-slate-400 uppercase flex items-center gap-1">
              <Wind className="w-3.5 h-3.5 text-sky-400" /> Allocation Soufflerie ATR
            </div>
            <div className="font-mono-num text-2xl font-black text-sky-400 mt-0.5">
              {team.windTunnelHours}h
            </div>
          </div>
          <div className="bg-[#11151E] border border-slate-800 rounded-xl p-4">
            <div className="text-[11px] text-slate-400 uppercase">Marge Cost Cap</div>
            <div className="font-mono-num text-2xl font-black text-emerald-400 mt-0.5">
              {formatMoney(team.costCapLimit - team.costCapUsed)}
            </div>
          </div>
          <div className="bg-[#11151E] border border-slate-800 rounded-xl p-4">
            <div className="text-[11px] text-slate-400 uppercase">Projets en cours</div>
            <div className="font-mono-num text-2xl font-black text-amber-400 mt-0.5">
              {team.activeUpgrades.length} / 3
            </div>
          </div>
        </div>

        {/* Design New Upgrade + Car Radar */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-4">
            <div>
              <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
                <FlaskConical className="w-5 h-5 text-sky-400" /> Bureau d’Études & Nouvelles Pièces
              </h3>
              <p className="text-xs text-slate-400">
                Sélectionne un pôle technique, calibre le niveau de risque R&D et lance la fabrication.
              </p>
            </div>

            {/* 6 Department Cards */}
            <div className="grid sm:grid-cols-2 gap-2.5">
              {(Object.keys(DEPARTMENT_INFO) as CarDepartment[]).map((dept) => {
                const dInfo = DEPARTMENT_INFO[dept];
                const active = selectedDept === dept;
                const val = team.car[dept];
                const rank = deptRanks[dept];
                return (
                  <button
                    key={dept}
                    onClick={() => setSelectedDept(dept)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-sky-500/15 border-sky-400 text-white'
                        : 'bg-[#0B0E15] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-xs">{dInfo.label}</span>
                      <span
                        className={`font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded ${
                          rank <= 3
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : rank <= 7
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        #{rank} Grille
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs font-mono-num">
                      <div className="flex-1 h-1.5 bg-slate-800 rounded-full mr-3 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${val}%`, backgroundColor: team.color }}
                        />
                      </div>
                      <span className="font-bold text-white">{val.toFixed(1)}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Risk selector & Spec Launch */}
            <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="text-xs text-slate-300">{info.desc}</div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['SAFE', 'Prudent', 'Gain stable, -15% coût'],
                    ['BALANCED', 'Équilibré', 'Standard usine'],
                    ['AGGRESSIVE', 'Agressif', 'Fort plafond, +35% coût'],
                  ] as const
                ).map(([key, label, sub]) => (
                  <button
                    key={key}
                    onClick={() => setRiskLevel(key)}
                    className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                      riskLevel === key
                        ? 'bg-slate-800 border-white text-white'
                        : 'bg-[#11151E] border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="text-xs font-bold">{label}</div>
                    <div className="text-[10px] text-slate-400">{sub}</div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-4 gap-2 text-center font-mono-num text-xs pt-1">
                <div className="bg-[#11151E] p-2 rounded border border-slate-800">
                  <div className="text-[10px] text-slate-400">Coût</div>
                  <div className="font-bold text-amber-300">{formatMoney(projCost)}</div>
                </div>
                <div className="bg-[#11151E] p-2 rounded border border-slate-800">
                  <div className="text-[10px] text-slate-400">Soufflerie</div>
                  <div className="font-bold text-sky-400">{projWt}h</div>
                </div>
                <div className="bg-[#11151E] p-2 rounded border border-slate-800">
                  <div className="text-[10px] text-slate-400">Délai</div>
                  <div className="font-bold text-white">{info.baseWeeks} GP</div>
                </div>
                <div className="bg-[#11151E] p-2 rounded border border-slate-800">
                  <div className="text-[10px] text-slate-400">Gain est.</div>
                  <div className="font-bold text-emerald-400">+{projGain} pts</div>
                </div>
              </div>

              <button
                disabled={!canAfford}
                onClick={() => onLaunchUpgrade(selectedDept, riskLevel)}
                className={`w-full py-2.5 rounded-lg font-display font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-2 transition-colors ${
                  canAfford
                    ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Wrench className="w-4 h-4" />
                {team.activeUpgrades.length >= 3
                  ? 'Capacité usine pleine (3/3 projets)'
                  : team.windTunnelHours < projWt
                  ? 'Heures soufflerie ATR insuffisantes'
                  : team.budget < projCost
                  ? 'Trésorerie insuffisante'
                  : `Lancer le développement (${info.short})`}
              </button>
            </div>
          </div>

          {/* Radar + Active Projects */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5">
              <h3 className="font-display font-bold text-base uppercase text-white mb-2">
                Empreinte Technique vs Grille
              </h3>
              <CarComparisonRadar team={team} teams={state.teams} />
            </div>

            <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-3">
              <h3 className="font-display font-bold text-sm uppercase text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" /> Pipeline Usine ({team.activeUpgrades.length})
              </h3>
              {team.activeUpgrades.length === 0 ? (
                <p className="text-xs text-slate-500">Aucun projet en cours de fabrication.</p>
              ) : (
                <div className="space-y-2">
                  {team.activeUpgrades.map((u) => {
                    const canRush = team.budget >= 1.8 && team.costCapUsed + 1.8 <= team.costCapLimit;
                    return (
                      <div
                        key={u.id}
                        className="bg-[#0B0E15] border border-slate-800 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="font-bold text-white">{u.name}</div>
                          <div className="text-[11px] text-slate-400">
                            Gain estimé +{u.expectedGain} pts • {u.riskLevel}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num px-2 py-1 rounded bg-amber-500/20 text-amber-300 font-bold">
                            {u.weeksRemaining} GP
                          </span>
                          <button
                            disabled={!canRush}
                            onClick={() => onRushUpgrade(u.id)}
                            title="Heures sup. usine : réduit le délai de 1 GP ($1.8M sous Cost Cap)"
                            className={`px-2 py-1 rounded text-[10px] font-mono-num font-bold ${
                              canRush
                                ? 'bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-sky-300 cursor-pointer'
                                : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                            }`}
                          >
                            ⚡ -1 GP ($1.8M)
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Facilities & Pit Crew + Grid Benchmark */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-400" /> Infrastructures & Équipe Stands
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {(
                [
                  ['factory', 'Usine Carbone', team.facilities.factory, 5, team.facilities.factory * 4.5, 'Accélère la qualité R&D'],
                  ['windTunnel', 'Soufflerie CFD', team.facilities.windTunnel, 5, team.facilities.windTunnel * 4.5, 'Booste les gains aéro'],
                  ['simulator', 'Simulateur PIL', team.facilities.simulator, 5, team.facilities.simulator * 4.5, 'Meilleur setup en Essais'],
                  ['pitCrew', 'Équipe Stands', team.staff.pitCrewRating, 99, 2.5, 'Arrêts plus rapides & fiables'],
                ] as const
              ).map(([key, label, lvl, max, cost, desc]) => {
                const maxed = lvl >= max;
                const affordable = !maxed && team.budget >= cost;
                return (
                  <div key={key} className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-xs text-white">{label}</span>
                        <span className="font-mono-num text-xs font-bold text-sky-400">
                          {key === 'pitCrew' ? `${lvl}/99` : `Niv. ${lvl}/5`}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{desc}</p>
                    </div>
                    <button
                      disabled={!affordable}
                      onClick={() => onUpgradeFacility(key)}
                      className={`w-full py-1.5 rounded-lg text-xs font-bold font-mono-num transition-colors ${
                        maxed
                          ? 'bg-emerald-500/15 text-emerald-400 cursor-default'
                          : affordable
                          ? 'bg-slate-800 hover:bg-slate-700 text-white cursor-pointer'
                          : 'bg-slate-900 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      {maxed ? 'MAX' : `Améliorer (${formatMoney(cost)})`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#11151E] border border-slate-800 rounded-xl p-5">
            <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2 mb-2">
              <Cpu className="w-4 h-4 text-[#E10600]" /> Hiérarchie des Monoplaces (Grille 2026)
            </h3>
            <GridPerformanceBarChart teams={state.teams} playerTeamId={team.id} />
          </div>
        </div>

        {/* SPARE PARTS INVENTORY + SINGLE-COPY PROTOTYPE ATTRIBUTION + ENGINE CONTRACT */}
        <div className="grid lg:grid-cols-12 gap-5">
          {/* Spare Parts & Prototype */}
          <div className="lg:col-span-7 bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-amber-400" /> Stock Pièces de Rechange & Prototypes
                </h3>
                <p className="text-xs text-slate-400">
                  Les accidents en course consomment ton stock ! Fabrique à l’avance ou en urgence nocturne (sous Cost Cap).
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-2.5">
              {(
                [
                  ['frontWings', 'Ailerons Avant', 0.7],
                  ['floors', 'Fonds Plats', 1.1],
                  ['suspensions', 'Suspensions', 0.85],
                ] as [SparePartType, string, number][]
              ).map(([key, label, base]) => {
                const qty = state.spareParts[key];
                const urgentCost = +(base * 1.55).toFixed(2);
                return (
                  <div
                    key={key}
                    className={`bg-[#0B0E15] border rounded-xl p-3 space-y-2 ${
                      qty === 0 ? 'border-rose-500/70' : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">{label}</span>
                      <span
                        className={`font-mono-num text-sm font-black ${
                          qty === 0 ? 'text-rose-400 animate-pulse' : qty <= 1 ? 'text-amber-300' : 'text-emerald-400'
                        }`}
                      >
                        x{qty}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono-num">
                      <button
                        disabled={team.budget < base || team.costCapUsed + base > team.costCapLimit}
                        onClick={() => onManufactureSpare(key, false)}
                        className="py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer disabled:opacity-40"
                      >
                        +1 (${base}M)
                      </button>
                      <button
                        disabled={team.budget < urgentCost || team.costCapUsed + urgentCost > team.costCapLimit}
                        onClick={() => onManufactureSpare(key, true)}
                        className="py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-500/40 text-amber-300 font-bold cursor-pointer disabled:opacity-40"
                      >
                        ⚡x2 (${urgentCost}M)
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {state.spareParts.pendingPrototype && (
              <div className="bg-gradient-to-r from-amber-500/15 to-[#0B0E15] border border-amber-400/60 rounded-xl p-3.5 space-y-2.5">
                <div className="text-xs font-mono-num font-bold text-amber-300 uppercase">
                  🔥 ATTRIBUTION PIÈCE PROTOTYPE (GESTION DES EGOS)
                </div>
                <div className="text-sm font-bold text-white">
                  {state.spareParts.pendingPrototype.label} (+{state.spareParts.pendingPrototype.gain}{' '}
                  {DEPARTMENT_INFO[state.spareParts.pendingPrototype.dept].short})
                </div>
                <div className="flex flex-wrap gap-2">
                  {teamDrivers.map((td) => (
                    <button
                      key={td.id}
                      onClick={() => onAssignPrototype(td.id)}
                      className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      Confier à {td.firstName} {td.lastName} (#{td.seat}) →
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Engine Supplier Contract */}
          <div className="lg:col-span-5 bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-sky-400" /> Contrat Motoriste ({team.engineSupplier})
              </h3>
              <span className="text-[11px] font-mono-num text-slate-400">
                {state.engineContractRacesLeft} GP restant(s)
              </span>
            </div>
            <div className="space-y-2 max-h-[245px] overflow-y-auto pr-1">
              {ENGINE_SUPPLIER_OPTIONS.map((eng) => {
                const current = team.engineSupplier === eng.id;
                const fee = +(eng.annualFee * 0.45).toFixed(2);
                const canSwitch = !current && team.budget >= fee;
                return (
                  <div
                    key={eng.id}
                    className={`bg-[#0B0E15] border rounded-lg p-2.5 flex items-center justify-between gap-2 ${
                      current ? 'border-emerald-500/60' : 'border-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white">{eng.label}</div>
                      <div className="text-[10px] font-mono-num text-slate-400">
                        PU <strong className="text-sky-300">{eng.powerUnit}</strong> • Fiab.{' '}
                        <strong className="text-emerald-400">{eng.reliability}</strong>
                      </div>
                    </div>
                    <button
                      disabled={!canSwitch}
                      onClick={() => onSwitchEngine(eng.id)}
                      className={`px-2.5 py-1.5 rounded text-[10px] font-mono-num font-bold shrink-0 ${
                        current
                          ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                          : canSwitch
                          ? 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {current ? 'ACTUEL' : `Signer ($${fee}M)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* FIA Next-Season Regulation Preparation */}
        {state.upcomingRegulation && (
          <div className="bg-gradient-to-r from-[#141A28] to-[#11151E] border border-sky-500/40 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="flex items-center gap-2 text-[11px] font-mono-num uppercase text-sky-400 font-bold">
                <Scale className="w-4 h-4" /> RÉGLEMENTATION FIA {state.upcomingRegulation.seasonTarget} ({state.upcomingRegulation.severity})
              </div>
              <h3 className="font-display font-bold text-lg text-white">
                {state.upcomingRegulation.title}
              </h3>
              <p className="text-xs text-slate-400">{state.upcomingRegulation.description}</p>
              <div className="flex items-center gap-2 pt-1 text-[11px] font-mono-num">
                <span className="text-slate-400">Pôles impactés :</span>
                {state.upcomingRegulation.affectedDepts.map((d) => (
                  <span key={d} className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                    {DEPARTMENT_INFO[d].short}
                  </span>
                ))}
              </div>
            </div>

            <div className="w-full sm:w-64 space-y-2">
              <div className="flex justify-between text-xs font-mono-num">
                <span className="text-slate-400">Préparation {state.upcomingRegulation.seasonTarget}</span>
                <span className="font-bold text-emerald-400">{state.nextSeasonRegPrep}%</span>
              </div>
              <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all"
                  style={{ width: `${state.nextSeasonRegPrep}%` }}
                />
              </div>
              <button
                disabled={state.nextSeasonRegPrep >= 100 || team.budget < 3.0 || team.windTunnelHours < 10}
                onClick={onInvestNextReg}
                className={`w-full py-2 rounded-lg text-xs font-mono-num font-bold transition-colors ${
                  state.nextSeasonRegPrep >= 100
                    ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                    : team.budget >= 3.0 && team.windTunnelHours >= 10
                    ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                {state.nextSeasonRegPrep >= 100
                  ? '✓ Recherche 100% prête'
                  : 'Investir +25% ($3.0M • 10h ATR)'}
              </button>
            </div>
          </div>
        )}

        {/* FIA Power Unit & Gearbox Pool for both cars */}
        <PowerUnitPanel drivers={teamDrivers} onReplacePart={onReplacePuPart} />
      </div>
    );
  }

  // === FINANCES & SPONSORS TAB ===
  if (subTab === 'finances') {
    const capPct = Math.min(100, Math.round((team.costCapUsed / team.costCapLimit) * 100));
    const fixedSponsorPerRace = team.sponsors.reduce((s, sp) => s + sp.perRacePayout, 0);
    const totalRaces = Math.max(10, state.calendarCircuitIds.length);
    const driversAnnualSalary = teamDrivers.reduce((s, d) => s + d.salary, 0);
    const driversSalaryPerRace = +(driversAnnualSalary / totalRaces).toFixed(2);
    const staffAnnualSalary =
      team.staff.technicalDirector.salary +
      team.staff.headOfAero.salary +
      team.staff.chiefStrategist.salary;
    const staffSalaryPerRace = +(staffAnnualSalary / totalRaces).toFixed(2);
    const engOption = ENGINE_SUPPLIER_OPTIONS.find((e) => e.id === team.engineSupplier);
    const engineOpsPerRace = +(((engOption?.annualFee ?? 10.0) * 0.35 + 4.5) / totalRaces).toFixed(2);
    const netFixedPerRace = +(
      fixedSponsorPerRace -
      driversSalaryPerRace -
      staffSalaryPerRace -
      engineOpsPerRace
    ).toFixed(2);
    const loanTakenThisSeason = state.emergencyLoanTakenSeason === state.season;

    return (
      <div className="space-y-5">
        {subTabBar}
        <div className="grid md:grid-cols-3 gap-4">
          <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-2">
            <div className="text-xs text-slate-400 uppercase flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-emerald-400" /> Trésorerie Disponible
            </div>
            <div className="font-mono-num text-3xl font-black text-emerald-400">
              {formatMoney(team.budget)}
            </div>
            <div className="text-xs text-slate-400">
              Revenu sponsor fixe : +{formatMoney(fixedSponsorPerRace)} / GP
            </div>
            <button
              disabled={loanTakenThisSeason}
              onClick={onEmergencyInjection}
              className={`w-full mt-1 py-1.5 px-3 rounded-lg text-[11px] font-mono-num font-bold border transition-colors ${
                loanTakenThisSeason
                  ? 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/50 text-amber-300 cursor-pointer'
              }`}
            >
              {loanTakenThisSeason
                ? '✓ Avance Investisseurs déjà utilisée cette saison'
                : '💼 Lever +$10.0M Investisseurs (-6 Confiance)'}
            </button>
          </div>

          <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5">
            <div className="flex justify-between text-xs text-slate-400 uppercase mb-1.5">
              <span className="flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-amber-400" /> Plafond Budgétaire FIA
              </span>
              <span className="font-mono-num font-bold text-white">{capPct}%</span>
            </div>
            <div className="font-mono-num text-xl font-bold text-white mb-2">
              {formatMoney(team.costCapUsed)}{' '}
              <span className="text-xs text-slate-400">/ {formatMoney(team.costCapLimit)}</span>
            </div>
            <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${
                  capPct > 88 ? 'bg-rose-500' : capPct > 70 ? 'bg-amber-400' : 'bg-sky-400'
                }`}
                style={{ width: `${capPct}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-400 mt-2">
              Marge R&D & Pièces : <strong className="text-sky-300">{formatMoney(Math.max(0, team.costCapLimit - team.costCapUsed))}</strong>
            </div>
          </div>

          <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5">
            <div className="text-xs text-slate-400 uppercase mb-1 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-sky-400" /> Confiance du Conseil
            </div>
            <div className="font-mono-num text-3xl font-black text-white">
              {team.boardConfidence}<span className="text-base text-slate-500">/100</span>
            </div>
            <div className="text-xs text-amber-300 mt-1">{team.objective.label}</div>
          </div>
        </div>

        {/* Prévisionnel Cashflow par GP (P&L) */}
        <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display font-bold text-base uppercase text-white">
              📊 Compte de Résultat Prévisionnel par GP (Hors Primes Course)
            </h3>
            <span
              className={`font-mono-num text-xs font-black px-2.5 py-1 rounded-lg border ${
                netFixedPerRace >= 0
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
              }`}
            >
              Solde Fixe Net : {netFixedPerRace >= 0 ? '+' : ''}
              {formatMoney(netFixedPerRace)} / GP
            </span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs font-mono-num">
            <div className="bg-[#0B0E15] border border-slate-800 rounded-lg p-3">
              <div className="text-[10px] text-slate-400 uppercase">Sponsors Fixes / GP</div>
              <div className="text-lg font-black text-emerald-400 mt-0.5">
                +{formatMoney(fixedSponsorPerRace)}
              </div>
              <div className="text-[10px] text-slate-500">{team.sponsors.length} contrat(s) actifs</div>
            </div>
            <div className="bg-[#0B0E15] border border-slate-800 rounded-lg p-3">
              <div className="text-[10px] text-slate-400 uppercase">Salaires Pilotes / GP</div>
              <div className="text-lg font-black text-rose-400 mt-0.5">
                -{formatMoney(driversSalaryPerRace)}
              </div>
              <div className="text-[10px] text-slate-500">
                Total annuel : {formatMoney(driversAnnualSalary)}
              </div>
            </div>
            <div className="bg-[#0B0E15] border border-slate-800 rounded-lg p-3">
              <div className="text-[10px] text-slate-400 uppercase">Staff Technique / GP</div>
              <div className="text-lg font-black text-rose-400 mt-0.5">
                -{formatMoney(staffSalaryPerRace)}
              </div>
              <div className="text-[10px] text-slate-500">
                Total annuel : {formatMoney(staffAnnualSalary)}
              </div>
            </div>
            <div className="bg-[#0B0E15] border border-slate-800 rounded-lg p-3">
              <div className="text-[10px] text-slate-400 uppercase">Moteur & Usine / GP</div>
              <div className="text-lg font-black text-amber-300 mt-0.5">
                -{formatMoney(engineOpsPerRace)}
              </div>
              <div className="text-[10px] text-slate-500">Fournisseur : {team.engineSupplier}</div>
            </div>
          </div>
        </div>

        {/* Sponsors actifs + Marché Sponsors Direct */}
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="font-display font-bold text-base uppercase text-white">
              Contrats Sponsors Actifs ({team.sponsors.length})
            </h3>
            <div className="space-y-2.5">
              {team.sponsors.map((sp) => (
                <div
                  key={sp.id}
                  className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <span className="text-[10px] font-mono-num px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 uppercase">
                      {sp.tier} • {sp.racesRemaining} GP
                    </span>
                    <div className="font-bold text-sm text-white mt-1">{sp.name}</div>
                    <div className="text-xs text-slate-400">
                      Bonus ({formatMoney(sp.bonusPayout)}) : {sp.bonusCondition}
                    </div>
                  </div>
                  <div className="text-right font-mono-num shrink-0">
                    <div className="text-base font-bold text-emerald-400">+{formatMoney(sp.perRacePayout)}</div>
                    <div className="text-[10px] text-slate-400">par GP</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base uppercase text-white">
                🤝 Négocier un Nouveau Sponsor
              </h3>
              <span className="text-[11px] font-mono-num text-amber-300">
                Hype {state.relations.fanHype}/100
              </span>
            </div>
            <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
              {state.sponsorMarket.map((off) => {
                const alreadySigned = team.sponsors.some((s) => s.name === off.name);
                const eligible = state.relations.fanHype >= off.minFanHype && !alreadySigned;
                return (
                  <div
                    key={off.id}
                    className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span>{off.name}</span>
                        <span className="text-[9px] font-mono-num px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                          {off.tier}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono-num">
                        +{formatMoney(off.perRacePayout)}/GP • Bonus +{formatMoney(off.bonusPayout)} ({off.durationRaces} GP) • Min Hype {off.minFanHype}
                      </div>
                    </div>
                    <button
                      disabled={!eligible}
                      onClick={() => onSignTeamSponsor(off.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-[10px] font-mono-num font-bold shrink-0 ${
                        alreadySigned
                          ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                          : eligible
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {alreadySigned ? '✓ Actif' : eligible ? 'Signer' : `Hype ${off.minFanHype}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Ledger */}
        <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5">
          <h3 className="font-display font-bold text-base uppercase text-white mb-3">
            Journal Comptable & Flux Financiers
          </h3>
          <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[11px] uppercase text-slate-400 border-b border-slate-800 sticky top-0 bg-[#11151E]">
                <tr>
                  <th className="py-2 pr-3">GP</th>
                  <th className="py-2 pr-3">Catégorie</th>
                  <th className="py-2 pr-3">Libellé</th>
                  <th className="py-2 text-right">Montant</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {state.transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2 pr-3 font-mono-num text-slate-400">R{tx.round}</td>
                    <td className="py-2 pr-3">
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono-num text-slate-300">
                        {tx.category}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-slate-200">{tx.label}</td>
                    <td
                      className={`py-2 text-right font-mono-num font-bold ${
                        tx.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {tx.amount >= 0 ? '+' : ''}
                      {formatMoney(tx.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // === TEAM ROSTER, STAFF & DRIVER MARKET TAB ===
  const qLower = marketSearch.trim().toLowerCase();
  const marketDrivers = state.drivers
    .filter((d) => d.teamId !== team.id)
    .filter((d) => (marketFilter === 'FREE' ? d.teamId === null : true))
    .filter((d) =>
      qLower === ''
        ? true
        : `${d.firstName} ${d.lastName} ${d.nationality} ${d.code}`.toLowerCase().includes(qLower)
    )
    .sort((a, b) => {
      if (marketSort === 'POT') return b.potential - a.potential || getDriverOverall(b.stats) - getDriverOverall(a.stats);
      if (marketSort === 'SALARY') return a.salary - b.salary;
      return getDriverOverall(b.stats) - getDriverOverall(a.stats);
    });

  const rookieFp1Done = state.rookieFp1DoneThisSeason ?? 0;
  const eligibleRookies = [
    ...state.academyDriverIds
      .map((id) => state.drivers.find((d) => d.id === id))
      .filter((d): d is Driver => Boolean(d)),
    ...state.drivers.filter(
      (d) => d.teamId === null && d.age <= 25 && !state.academyDriverIds.includes(d.id)
    ),
  ].slice(0, 4);

  return (
    <div className="space-y-5">
      {subTabBar}
      {/* Active Drivers & Staff */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-[#E10600]" /> Duo Titulaire — {team.shortName}
            </h3>
            {/* Politique d'Équipe (Égalité vs Pilote #1) */}
            <div className="flex items-center gap-1 bg-[#0B0E15] p-1 rounded-lg border border-slate-800 text-[10px] font-mono-num">
              {(
                [
                  ['EQUAL', '⚖️ Égalité'],
                  ['SEAT1', '⭐ Prio #1'],
                  ['SEAT2', '⭐ Prio #2'],
                ] as [TeamPriorityPolicy, string][]
              ).map(([pol, lbl]) => {
                const active = (state.teamPriorityPolicy ?? 'EQUAL') === pol;
                return (
                  <button
                    key={pol}
                    onClick={() => onSetTeamPriority(pol)}
                    className={`px-2 py-1 rounded font-bold cursor-pointer ${
                      active ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {lbl}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {teamDrivers.map((d) => {
              const renewBonus = +Math.max(0.8, d.salary * 0.28).toFixed(2);
              const canRenew = d.contractYears < 5 && team.budget >= renewBonus;
              const curFocus = state.driverTrainingFocus?.[d.id] ?? 'pace';
              return (
                <div key={d.id} className="bg-[#0B0E15] border border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-mono-num text-slate-400">
                        BAQUET #{d.seat} • #{d.number} • Moral {d.morale}%
                      </span>
                      <div className="font-display font-bold text-base text-white flex items-center gap-1.5">
                        <CountryFlag code={d.flag} size="xs" /> {d.firstName} {d.lastName}
                      </div>
                    </div>
                    <div className="text-right font-mono-num">
                      <div className="text-xl font-black text-amber-400">{getDriverOverall(d.stats)}</div>
                      <div className="text-[10px] text-slate-400">POT {d.potential}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 text-center font-mono-num text-[11px]">
                    {[
                      ['PAC', d.stats.pace],
                      ['QUA', d.stats.qualiPace],
                      ['TIR', d.stats.tireManagement],
                      ['RAC', d.stats.racecraft],
                    ].map(([lbl, v]) => (
                      <div key={lbl as string} className="bg-[#11151E] py-1 rounded border border-slate-800">
                        <div className="text-[9px] text-slate-500">{lbl}</div>
                        <div className="font-bold text-slate-100">{v}</div>
                      </div>
                    ))}
                  </div>

                  {/* Programme d'Entraînement Individuel */}
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="text-slate-400 font-semibold">🎯 Focus Train. :</span>
                    <select
                      value={curFocus}
                      onChange={(e) => onSetDriverFocus(d.id, e.target.value as DriverTrainingFocus)}
                      className="bg-[#11151E] border border-slate-700 rounded px-2 py-1 text-[10px] text-sky-300 font-bold"
                    >
                      <option value="pace">Vitesse Course (PAC)</option>
                      <option value="qualiPace">Tour Chrono (QUA)</option>
                      <option value="tireManagement">Gestion Pneus (TIR)</option>
                      <option value="racecraft">Duels / Dépass. (RAC)</option>
                      <option value="consistency">Régularité (CON)</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1.5 border-t border-slate-800 gap-2">
                    <span>
                      {formatMoney(d.salary)}/an • <strong className="text-white">{d.contractYears} an(s)</strong>
                    </span>
                    <button
                      disabled={!canRenew}
                      onClick={() => onRenewDriver(d.id)}
                      className={`px-2 py-1 rounded text-[10px] font-mono-num font-bold ${
                        canRenew
                          ? 'bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/50 text-emerald-300 cursor-pointer'
                          : 'bg-slate-900 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      {d.contractYears >= 5 ? 'Max 5 ans' : `Prolonger +2a ($${renewBonus}M)`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#11151E] border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="space-y-3">
            <h3 className="font-display font-bold text-base uppercase text-white">
              Direction Technique & Staff Clé
            </h3>
            <div className="space-y-2.5 text-xs">
              {[
                ['Directeur Technique', team.staff.technicalDirector.name, team.staff.technicalDirector.rating, team.staff.technicalDirector.salary],
                ['Chef Aérodynamique', team.staff.headOfAero.name, team.staff.headOfAero.rating, team.staff.headOfAero.salary],
                ['Stratège en Chef', team.staff.chiefStrategist.name, team.staff.chiefStrategist.rating, team.staff.chiefStrategist.salary],
              ].map(([role, name, rating, salary]) => (
                <div
                  key={role as string}
                  className="bg-[#0B0E15] border border-slate-800 rounded-lg p-3 flex items-center justify-between"
                >
                  <div>
                    <div className="text-[10px] uppercase text-slate-400">{role}</div>
                    <div className="font-bold text-white">{name}</div>
                  </div>
                  <div className="text-right font-mono-num">
                    <div className="font-bold text-sky-400">Note {rating}/99</div>
                    <div className="text-[10px] text-slate-400">{formatMoney(Number(salary))}/an</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Prime de Motivation Usine & Mécaniciens */}
          <div className="bg-[#0B0E15] border border-amber-500/30 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-amber-300">🔥 Prime Usine & Stands</span>
              <span className="font-mono-num text-[10px] text-slate-400">Stands {team.staff.pitCrewRating}/99</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Verse une prime de $1.5M (1×/GP) : +6 Moral pilotes, +1 Stands & +5 Confiance.
            </p>
            <button
              disabled={state.lastMoraleBonusRound === state.currentRound || team.budget < 1.5}
              onClick={onGrantMoraleBonus}
              className={`w-full py-2 rounded-lg text-xs font-mono-num font-bold transition-colors ${
                state.lastMoraleBonusRound === state.currentRound
                  ? 'bg-emerald-500/15 text-emerald-300 cursor-default'
                  : team.budget >= 1.5
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              {state.lastMoraleBonusRound === state.currentRound
                ? '✓ Prime versée ce GP'
                : 'Verser Prime Motivation ($1.5M)'}
            </button>
          </div>
        </div>
      </div>

      {/* Youth Driver Academy (Manager) */}
      <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-amber-400" /> Académie Jeunes Pilotes ({state.academyDriverIds.length}/2)
            </h3>
            <p className="text-xs text-slate-400">
              Recrute des pépites F2 pour $0.8M : elles progressent de +2 OVR/saison et montent en F1 gratuitement ($0) !
            </p>
          </div>
        </div>

        {state.academyDriverIds.length === 0 ? (
          <div className="bg-[#0B0E15] border border-slate-800 rounded-lg p-4 text-xs text-slate-400">
            Aucun jeune pilote dans l’académie. Clique sur « + Académie ($0.8M) » sur un agent libre ci-dessous.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {state.academyDriverIds.map((aid) => {
              const ad = state.drivers.find((d) => d.id === aid);
              if (!ad) return null;
              return (
                <div
                  key={aid}
                  className="bg-[#0B0E15] border border-amber-500/40 rounded-xl p-3.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-white flex items-center gap-1.5">
                      <CountryFlag code={ad.flag} size="xs" /> {ad.firstName} {ad.lastName} ({ad.age} ans)
                    </div>
                    <div className="font-mono-num text-[11px] text-amber-300">
                      OVR {getDriverOverall(ad.stats)} • POT {ad.potential}
                    </div>
                  </div>
                  <button
                    onClick={() => onPromoteAcademy(aid, replaceSeat)}
                    className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] cursor-pointer"
                  >
                    Promouvoir Baquet #{replaceSeat} ($0)
                  </button>
                </div>
              );
            })}
          </div>
        )}
        {/* FIA Mandatory Rookie EL1 Sessions (2x/Season) */}
        <div className="pt-3 border-t border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-mono-num uppercase text-sky-300 font-bold">
                🧪 RÈGLE FIA — SÉANCES EL1 JEUNES PILOTES OBLIGATOIRES ({rookieFp1Done}/2)
              </div>
              <p className="text-[11px] text-slate-400">
                Fais rouler un rookie/académie en EL1 : +$0.8M/séance, +1 stat & +2 Expérience pour le jeune pilote, et +$2.5M bonus FIA à 2/2 !
              </p>
            </div>
            <span
              className={`text-[10px] font-mono-num font-bold px-2.5 py-1 rounded border ${
                rookieFp1Done >= 2
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                  : 'bg-sky-500/15 border-sky-400/40 text-sky-300'
              }`}
            >
              {rookieFp1Done >= 2 ? '✓ Quota FIA 2/2 Validé' : `Reste ${2 - rookieFp1Done} séance(s)`}
            </span>
          </div>
          {rookieFp1Done < 2 && eligibleRookies.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {eligibleRookies.map((rk) => {
                const blockedThisRound = state.lastRookieFp1Round === state.currentRound;
                return (
                  <button
                    key={rk.id}
                    disabled={blockedThisRound}
                    onClick={() => onRunRookieFp1(rk.id)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-colors ${
                      blockedThisRound
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        : 'bg-sky-600/25 hover:bg-sky-500/35 border border-sky-400/50 text-sky-200 cursor-pointer'
                    }`}
                  >
                    <CountryFlag code={rk.flag} size="xs" /> EL1 : {rk.firstName} {rk.lastName} (OVR {getDriverOverall(rk.stats)})
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Scouting & Driver Market */}
      <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-emerald-400" /> Scouting & Mercato Pilotes ({marketDrivers.length})
            </h3>
            <p className="text-xs text-slate-400">
              Recrute un agent libre / pépite F2 ou rachète le contrat d’un pilote de la grille.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={marketSearch}
              onChange={(e) => setMarketSearch(e.target.value)}
              placeholder="🔎 Chercher un pilote..."
              className="bg-[#0B0E15] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 w-44 focus:outline-none focus:border-sky-400"
            />
            <select
              value={marketSort}
              onChange={(e) => setMarketSort(e.target.value as 'OVR' | 'POT' | 'SALARY')}
              className="bg-[#0B0E15] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-200 font-mono-num"
            >
              <option value="OVR">Tri : Note OVR</option>
              <option value="POT">Tri : Potentiel</option>
              <option value="SALARY">Tri : Salaire ↑</option>
            </select>
            <div className="flex items-center gap-1.5 text-xs bg-[#0B0E15] p-1 rounded-lg border border-slate-800">
              <span className="text-slate-400 px-1.5">Baquet :</span>
              {([1, 2] as const).map((seat) => (
                <button
                  key={seat}
                  onClick={() => setReplaceSeat(seat)}
                  className={`px-2 py-1 rounded font-bold cursor-pointer ${
                    replaceSeat === seat ? 'bg-[#E10600] text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  #{seat} ({teamDrivers.find((d) => d.seat === seat)?.code ?? '-'})
                </button>
              ))}
            </div>

            <div className="flex bg-[#0B0E15] p-1 rounded-lg border border-slate-800 text-xs">
              <button
                onClick={() => setMarketFilter('FREE')}
                className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                  marketFilter === 'FREE' ? 'bg-slate-700 text-white' : 'text-slate-400'
                }`}
              >
                Agents Libres / F2
              </button>
              <button
                onClick={() => setMarketFilter('ALL')}
                className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                  marketFilter === 'ALL' ? 'bg-slate-700 text-white' : 'text-slate-400'
                }`}
              >
                Toute la Grille
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[11px] uppercase text-slate-400 border-b border-slate-800 sticky top-0 bg-[#11151E]">
              <tr>
                <th className="py-2 pr-3">Pilote</th>
                <th className="py-2 pr-3">Écurie</th>
                <th className="py-2 pr-3 text-center">Âge</th>
                <th className="py-2 pr-3 text-center">OVR</th>
                <th className="py-2 pr-3 text-center">POT</th>
                <th className="py-2 pr-3 text-center">PAC / QUA / TIR</th>
                <th className="py-2 pr-3 text-right">Prime Signature</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {marketDrivers.map((d) => {
                const curTeam = state.teams.find((t) => t.id === d.teamId);
                const fee = +(d.salary * 0.45 + (d.teamId ? 3.5 : 0.8)).toFixed(2);
                const affordable = team.budget >= fee;
                return (
                  <tr key={d.id} className="hover:bg-slate-800/30">
                    <td className="py-2.5 pr-3 font-semibold text-white">
                      <span className="inline-flex items-center gap-1.5">
                        <CountryFlag code={d.flag} size="xs" /> {d.firstName} {d.lastName}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-400">
                      {curTeam ? curTeam.shortName : <span className="text-emerald-400">Agent Libre / F2</span>}
                    </td>
                    <td className="py-2.5 pr-3 text-center font-mono-num text-slate-300">{d.age}</td>
                    <td className="py-2.5 pr-3 text-center font-mono-num font-bold text-amber-400">
                      {getDriverOverall(d.stats)}
                    </td>
                    <td className="py-2.5 pr-3 text-center font-mono-num text-sky-400">{d.potential}</td>
                    <td className="py-2.5 pr-3 text-center font-mono-num text-slate-300">
                      {d.stats.pace} / {d.stats.qualiPace} / {d.stats.tireManagement}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono-num text-slate-200">
                      {formatMoney(fee)}
                    </td>
                    <td className="py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {d.teamId === null &&
                          d.age <= 26 &&
                          !state.academyDriverIds.includes(d.id) &&
                          state.academyDriverIds.length < 2 && (
                            <button
                              disabled={team.budget < 0.8}
                              onClick={() => onRecruitAcademy(d.id)}
                              className={`px-2 py-1 rounded text-[10px] font-bold ${
                                team.budget >= 0.8
                                  ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 cursor-pointer'
                                  : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                              }`}
                            >
                              + Acad. $0.8M
                            </button>
                          )}
                        <button
                          onClick={() => setNegotiatingDriver(d)}
                          className="px-2.5 py-1 rounded text-[11px] font-bold inline-flex items-center gap-1 bg-sky-600 hover:bg-sky-500 text-white cursor-pointer"
                        >
                          <CheckCircle className="w-3 h-3" /> Négocier
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* COMMISSION F1 (VOTES FIA + RÉCLAMATION) + MARCHÉ STAFF (GARDENING LEAVE) + SCOUTING */}
      <div className="space-y-5">
        {/* FIA Commission Vote + Protest */}
        <div className="bg-[#11151E] border border-sky-500/35 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
                <Scale className="w-4 h-4 text-sky-400" /> Commission F1, Règles FIA & Réclamations
              </h3>
              <p className="text-xs text-slate-400">
                Pèse sur le règlement officiel de la saison et dépose des réclamations techniques contre tes rivaux.
              </p>
            </div>
            {state.activeFiaRules.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {state.activeFiaRules.map((r) => (
                  <span
                    key={r}
                    className="text-[10px] font-mono-num font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                  >
                    ✓ {r}
                  </span>
                ))}
              </div>
            )}
          </div>

          {state.pendingFiaVote && (
            <div className="bg-[#0B0E15] border border-amber-400/60 rounded-xl p-4 space-y-3">
              <div className="text-xs font-mono-num font-bold text-amber-300 uppercase">
                ⚖️ VOTE COMMISSION F1 EN COURS — {state.pendingFiaVote.title}
              </div>
              <p className="text-xs text-slate-300">{state.pendingFiaVote.description}</p>
              <div className="grid md:grid-cols-3 gap-2.5">
                {state.pendingFiaVote.options.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => onVoteFia(opt.id)}
                    className="text-left p-3 rounded-lg bg-[#11151E] hover:bg-sky-500/15 border border-slate-700 hover:border-sky-400 cursor-pointer transition-colors"
                  >
                    <div className="text-xs font-bold text-white">{opt.label}</div>
                    <div className="text-[10px] text-emerald-400 font-mono-num mt-1">{opt.summary}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* File FIA Technical Protest */}
          <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-300">
              <strong>Déposer une réclamation FIA ($0.5M)</strong> : 48% de chances de faire sanctionner l’aéro d’un rival (-1.3 Aéro Rapide).
            </div>
            <div className="flex items-center gap-2">
              <select
                value={protestTargetId}
                onChange={(e) => setProtestTargetId(e.target.value)}
                className="bg-[#11151E] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
              >
                {rivalTeams.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.name}
                  </option>
                ))}
              </select>
              <button
                disabled={state.lastFiaProtestRound === state.currentRound || team.budget < 0.5}
                onClick={() => onFileFiaProtest(protestTargetId)}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold uppercase cursor-pointer disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed"
              >
                ⚖️ Réclamation FIA
              </button>
            </div>
          </div>
        </div>

        {/* Staff Market (Gardening Leave) + World Scouting */}
        <div className="grid lg:grid-cols-12 gap-5">
          {/* Staff Market */}
          <div className="lg:col-span-6 bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-purple-400" /> Marché du Staff Technique (Gardening Leave)
            </h3>
            {state.pendingStaffArrivals.length > 0 && (
              <div className="bg-purple-500/10 border border-purple-500/40 rounded-lg p-2.5 text-xs text-purple-200 space-y-1">
                {state.pendingStaffArrivals.map((arr) => (
                  <div key={arr.candidate.id}>
                    ⏳ <strong>{arr.candidate.name}</strong> ({arr.candidate.roleLabel} {arr.candidate.rating}) arrive au GP #{arr.arrivesAtRound}
                  </div>
                ))}
              </div>
            )}
            <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
              {state.staffMarket.map((c) => {
                const canHire = team.budget >= c.buyoutFee;
                return (
                  <div
                    key={c.id}
                    className="bg-[#0B0E15] border border-slate-800 rounded-lg p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span>{c.name}</span>
                        <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                          {c.rating}/99
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {c.roleLabel} • {c.originTeam} • Préavis {c.gardeningRounds} GP
                      </div>
                    </div>
                    <button
                      disabled={!canHire}
                      onClick={() => onHireStaff(c.id)}
                      className={`px-2.5 py-1.5 rounded text-[10px] font-mono-num font-bold shrink-0 ${
                        canHire
                          ? 'bg-purple-600 hover:bg-purple-500 text-white cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      Débaucher (${c.buyoutFee}M)
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* World Scouting (Hidden Potential ??) */}
          <div className="lg:col-span-6 bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-emerald-400" /> Scouting Jeunes Pépites (Potentiel Caché)
            </h3>
            <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
              {state.scoutedProspects.map((sp) => {
                const potText =
                  sp.scoutedLevel === 0
                    ? '??'
                    : sp.scoutedLevel === 1
                    ? `${Math.max(80, sp.truePotential - 4)}–${Math.min(99, sp.truePotential + 3)}`
                    : `${sp.truePotential}/99 ★`;
                return (
                  <div
                    key={sp.id}
                    className="bg-[#0B0E15] border border-slate-800 rounded-lg p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <CountryFlag code={sp.flag} size="xs" /> {sp.name}
                        <span className="text-[10px] font-mono-num text-slate-400">
                          ({sp.series}, {sp.age} ans)
                        </span>
                      </div>
                      <div className="text-[10px] font-mono-num text-slate-400">
                        Actuel <strong className="text-white">{sp.currentOvr}</strong> • Potentiel :{' '}
                        <strong className={sp.scoutedLevel === 2 ? 'text-emerald-400' : 'text-amber-300'}>
                          {potText}
                        </strong>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!sp.signed && sp.scoutedLevel < 2 && (
                        <button
                          disabled={team.budget < 0.35}
                          onClick={() => onScoutProspect(sp.id)}
                          className="px-2 py-1 rounded bg-sky-600/25 hover:bg-sky-600/40 border border-sky-500/40 text-sky-300 text-[10px] font-bold cursor-pointer disabled:opacity-40"
                        >
                          🔭 Observer ($0.35M)
                        </button>
                      )}
                      {sp.signed ? (
                        <span className="text-[10px] font-mono-num text-emerald-400 font-bold">✓ Signé</span>
                      ) : (
                        <button
                          disabled={team.budget < sp.signingCost || state.academyDriverIds.length >= 2}
                          onClick={() => onSignProspect(sp.id)}
                          className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer disabled:bg-slate-800 disabled:text-slate-500"
                        >
                          + Acad. (${sp.signingCost}M)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {negotiatingDriver && (
        <ContractNegotiationModal
          mode="manager"
          driver={negotiatingDriver}
          teamName={team.name}
          teamColor={team.color}
          teamBudget={team.budget}
          initialSeat={replaceSeat}
          onAcceptTerms={(terms) => {
            onSignDriver(negotiatingDriver.id, terms.seatOrRole, {
              salary: terms.salary,
              years: terms.years,
              signingFee: terms.signingFee,
            });
            setNegotiatingDriver(null);
          }}
          onClose={() => setNegotiatingDriver(null)}
        />
      )}
    </div>
  );
};
