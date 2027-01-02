import React, { useEffect, useMemo, useState } from 'react';
import { Award, Briefcase, CheckCircle2, Flame, Plus, Sparkles, TrendingUp, Users } from 'lucide-react';
import { DRIVER_TRAITS, PERSONAL_AGENTS } from '../data/careerDeepData';
import {
  DEPARTMENT_INFO,
  DRIVER_STAT_LABELS,
  formatMoney,
  getCarOverall,
  getDriverOverall,
} from '../data/constants';
import { getSkillPointCost } from '../engine/careerEngine';
import { CarDepartment, CareerState, ContractOffer, DriverStats } from '../types/f1';
import { ContractNegotiationModal } from './ContractNegotiationModal';
import { CountryFlag } from './CountryFlag';
import { PowerUnitPanel } from './PowerUnitPanel';
import { DriverComparisonRadar } from './TelemetryCharts';

interface DriverPanelsProps {
  state: CareerState;
  tab: 'profile' | 'contracts';
  onInvestSkill: (stat: keyof DriverStats) => void;
  onAcceptOffer: (
    offerId: string,
    customTerms?: { salary: number; years: number; seatOrRole: 1 | 2 }
  ) => void;
  onReplacePuPart: (driverId: string, part: 'ice' | 'ers' | 'gearbox') => void;
  onSetDriverRdPref: (dept: CarDepartment) => void;
  onHireAgent: (agentId: string) => void;
  onAgentProbe: (targetTeamId: string) => void;
  onAgentLeak: () => void;
}

export const DriverPanels: React.FC<DriverPanelsProps> = ({
  state,
  tab,
  onInvestSkill,
  onAcceptOffer,
  onReplacePuPart,
  onSetDriverRdPref,
  onHireAgent,
  onAgentProbe,
  onAgentLeak,
}) => {
  const player = state.drivers.find((d) => d.id === state.playerDriverId)!;
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const teammate = state.drivers.find((d) => d.teamId === team.id && d.id !== player.id) ?? null;
  const [negotiatingOffer, setNegotiatingOffer] = useState<ContractOffer | null>(null);
  const rivalTeams = state.teams.filter((t) => t.id !== team.id);
  const [probeTeamId, setProbeTeamId] = useState<string>(rivalTeams[0]?.id ?? '');
  const [subTab, setSubTab] = useState<'profile' | 'contracts'>(tab);

  useEffect(() => {
    setSubTab(tab);
  }, [tab]);

  // Head-to-Head statistics across completed races
  const h2h = useMemo(() => {
    let qualiWins = 0;
    let qualiLosses = 0;
    let raceWins = 0;
    let raceLosses = 0;
    let avgQualiDeltaSum = 0;
    let qualiSamples = 0;

    if (!teammate) return { qualiWins, qualiLosses, raceWins, raceLosses, avgQualiDelta: 0 };

    for (const race of state.completedRaces) {
      const pq = race.qualifying.find((q) => q.driverId === player.id);
      const tq = race.qualifying.find((q) => q.driverId === teammate.id);
      if (pq && tq) {
        if (pq.gridPosition < tq.gridPosition) qualiWins++;
        else qualiLosses++;
        avgQualiDeltaSum += pq.bestTime - tq.bestTime;
        qualiSamples++;
      }

      const pr = race.results.find((r) => r.driverId === player.id);
      const tr = race.results.find((r) => r.driverId === teammate.id);
      if (pr && tr) {
        if (!pr.dnf && (tr.dnf || pr.position < tr.position)) raceWins++;
        else if (!tr.dnf && (pr.dnf || tr.position < pr.position)) raceLosses++;
      }
    }

    return {
      qualiWins,
      qualiLosses,
      raceWins,
      raceLosses,
      avgQualiDelta: qualiSamples > 0 ? avgQualiDeltaSum / qualiSamples : 0,
    };
  }, [state.completedRaces, player.id, teammate]);

  const subTabBar = (
    <div className="flex flex-wrap gap-2 bg-[#11151E] border border-slate-800 rounded-2xl p-2">
      <button
        onClick={() => setSubTab('profile')}
        className={`flex-1 min-w-[155px] px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
          subTab === 'profile'
            ? 'bg-[#E10600] text-white shadow-md shadow-red-950/50'
            : 'bg-[#0B0E15] text-slate-400 hover:text-white border border-slate-800'
        }`}
      >
        <span>🏎️ Profil, Compétences & PU</span>
        {(player.skillPoints ?? 0) > 0 && (
          <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 font-black">
            +{player.skillPoints} pt
          </span>
        )}
      </button>
      <button
        onClick={() => setSubTab('contracts')}
        className={`flex-1 min-w-[155px] px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
          subTab === 'contracts'
            ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-950/40'
            : 'bg-[#0B0E15] text-slate-400 hover:text-white border border-slate-800'
        }`}
      >
        <span>📝 Contrats, Cote & Agent</span>
        {state.contractOffers.length > 0 && (
          <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black">
            {state.contractOffers.length} offre{state.contractOffers.length > 1 ? 's' : ''}
          </span>
        )}
      </button>
    </div>
  );

  if (subTab === 'contracts') {
    return (
      <div className="space-y-5">
        {subTabBar}
        {/* Current Contract & Reputation Banner */}
        <div className="grid md:grid-cols-3 gap-4">
          <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5">
            <div className="text-xs text-slate-400 uppercase font-semibold mb-1">Écurie Actuelle</div>
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-8 rounded-full" style={{ backgroundColor: team.color }} />
              <div>
                <div className="font-display font-bold text-lg text-white">{team.name}</div>
                <div className="text-xs font-mono-num text-slate-400">
                  Baquet #{player.seat} • {player.contractYears} an(s) restant(s)
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5">
            <div className="text-xs text-slate-400 uppercase font-semibold mb-1">Salaire Annuel</div>
            <div className="font-mono-num font-bold text-2xl text-emerald-400">
              {formatMoney(player.salary)} <span className="text-xs text-slate-400">/ saison</span>
            </div>
            <div className="text-xs text-slate-400 mt-1">Moral : {player.morale}/100</div>
          </div>

          <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-400 uppercase font-semibold mb-2">
              <span>Cote Paddock & Réputation</span>
              <span className="font-mono-num text-amber-400 font-bold">{player.reputation}/100</span>
            </div>
            <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#E10600] via-amber-400 to-emerald-400"
                style={{ width: `${player.reputation}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Bats ton coéquipier et score des points pour attirer les top teams (Ferrari, McLaren, Red Bull, Mercedes).
            </p>
          </div>
        </div>

        {/* PERSONAL F1 SUPER-AGENT & SECRET TOP-TEAM NEGOTIATIONS */}
        <div className="bg-[#11151E] border border-amber-500/35 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
                🤝 Agent Personnel F1 & Approches Secrètes
              </h3>
              <p className="text-xs text-slate-400">
                Engage un agent sur ton compte personnel (${state.personalFinances.cash.toFixed(2)}M) pour sonder Ferrari, McLaren, Red Bull ou provoquer des fuites presse.
              </p>
            </div>
            {state.activeAgentId && (
              <span className="text-xs font-mono-num px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-bold">
                Actif : {PERSONAL_AGENTS.find((a) => a.id === state.activeAgentId)?.name}
              </span>
            )}
          </div>

          <div className="grid md:grid-cols-3 gap-3">
            {PERSONAL_AGENTS.map((ag) => {
              const isMine = state.activeAgentId === ag.id;
              const canHire = !isMine && state.personalFinances.cash >= ag.signCost;
              return (
                <div
                  key={ag.id}
                  className={`bg-[#0B0E15] border rounded-xl p-3.5 flex flex-col justify-between gap-2.5 ${
                    isMine ? 'border-emerald-400' : 'border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-mono-num">
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                        {ag.tier}
                      </span>
                      <span className="text-emerald-400 font-bold">${ag.signCost.toFixed(2)}M Perso</span>
                    </div>
                    <div className="font-bold text-sm text-white mt-1">{ag.name}</div>
                    <p className="text-[11px] text-slate-400 mt-1">{ag.description}</p>
                    <div className="text-[10px] font-mono-num text-sky-300 mt-1.5">{ag.perks}</div>
                  </div>
                  <button
                    disabled={!canHire}
                    onClick={() => onHireAgent(ag.id)}
                    className={`w-full py-1.5 rounded-lg text-xs font-bold uppercase ${
                      isMine
                        ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                        : canHire
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {isMine ? '✓ Ton Agent Actuel' : `Engager ($${ag.signCost.toFixed(2)}M)`}
                  </button>
                </div>
              );
            })}
          </div>

          {state.activeAgentId && (
            <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={probeTeamId}
                  onChange={(e) => setProbeTeamId(e.target.value)}
                  className="bg-[#11151E] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                >
                  {rivalTeams.map((rt) => (
                    <option key={rt.id} value={rt.id}>
                      {rt.name} (Voiture {getCarOverall(rt.car)}/100)
                    </option>
                  ))}
                </select>
                <button
                  disabled={state.lastAgentActionRound === state.currentRound}
                  onClick={() => onAgentProbe(probeTeamId)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold uppercase ${
                    state.lastAgentActionRound === state.currentRound
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                  }`}
                >
                  🕵️ Sonder cette Écurie (1/GP)
                </button>
              </div>
              <button
                disabled={state.lastAgentActionRound === state.currentRound}
                onClick={onAgentLeak}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold uppercase ${
                  state.lastAgentActionRound === state.currentRound
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-purple-600 hover:bg-purple-500 text-white cursor-pointer'
                }`}
              >
                📰 Fuite Presse Salaire (+7 Hype, +4 Rép, -4 Confiance)
              </button>
            </div>
          )}
        </div>

        {/* Incoming Contract Offers */}
        <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-[#E10600]" /> Offres de Contrats Paddock
              </h3>
              <p className="text-xs text-slate-400">
                Les écuries rivales te contactent dès la 4e course si tes performances dépassent les attentes.
              </p>
            </div>
            <span className="font-mono-num text-xs px-2.5 py-1 rounded bg-slate-800 text-slate-300">
              {state.contractOffers.length} offre(s) active(s)
            </span>
          </div>

          {state.contractOffers.length === 0 ? (
            <div className="bg-[#0B0E15] border border-slate-800/80 rounded-xl p-8 text-center">
              <p className="text-sm text-slate-300 font-semibold">Aucune offre sur la table pour le moment.</p>
              <p className="text-xs text-slate-500 mt-1">
                Continue d’enchaîner les Grands Prix et de dominer ton coéquipier pour déclencher des approches d’écuries.
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {state.contractOffers.map((offer) => {
                const offerTeam = state.teams.find((t) => t.id === offer.teamId);
                const isPromotion = offer.targetCategory !== state.category;
                const displayName = offerTeam?.name ?? offer.teamName ?? offer.teamId;
                const displayColor = offerTeam?.color ?? (offer.targetCategory === 'F1' ? '#E10600' : '#38BDF8');

                return (
                  <div
                    key={offer.id}
                    className={`bg-[#0B0E15] border rounded-xl p-4 flex flex-col justify-between gap-4 ${
                      isPromotion ? 'border-amber-400/70' : 'border-slate-700/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-2 h-10 rounded-full"
                          style={{ backgroundColor: displayColor }}
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-display font-bold text-base text-white">
                              {displayName}
                            </span>
                            {isPromotion && (
                              <span className="text-[10px] font-mono-num font-black px-2 py-0.5 rounded bg-amber-400 text-slate-950 uppercase">
                                PROMOTION {offer.targetCategory}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400">
                            {offerTeam
                              ? `Monoplace ${getCarOverall(offerTeam.car)}/100 • PU ${offerTeam.engineSupplier}`
                              : `Catégorie ${offer.targetCategory} • ${offer.minExpectation}`}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono-num px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        Expire GP #{offer.expiresRound}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs font-mono-num">
                      <div className="bg-[#11151E] p-2 rounded border border-slate-800">
                        <div className="text-[10px] text-slate-400">Salaire</div>
                        <div className="font-bold text-emerald-400">{formatMoney(offer.salary)}/an</div>
                      </div>
                      <div className="bg-[#11151E] p-2 rounded border border-slate-800">
                        <div className="text-[10px] text-slate-400">Durée</div>
                        <div className="font-bold text-white">{offer.years} saison(s)</div>
                      </div>
                      <div className="bg-[#11151E] p-2 rounded border border-slate-800">
                        <div className="text-[10px] text-slate-400">Statut</div>
                        <div className="font-bold text-sky-300">
                          {offer.role === 'NUMBER_1' ? 'Pilote #1' : offer.role === 'EQUAL' ? 'Égalité' : 'Pilote #2'}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setNegotiatingOffer(offer)}
                        className="py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
                      >
                        Négocier
                      </button>
                      <button
                        onClick={() => onAcceptOffer(offer.id)}
                        className="py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Signer direct
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {negotiatingOffer && (
          <ContractNegotiationModal
            mode="driver"
            offer={negotiatingOffer}
            teamName={
              state.teams.find((t) => t.id === negotiatingOffer.teamId)?.name ??
              negotiatingOffer.teamName ??
              negotiatingOffer.teamId
            }
            teamColor={
              state.teams.find((t) => t.id === negotiatingOffer.teamId)?.color ?? '#E10600'
            }
            onAcceptTerms={(terms) => {
              onAcceptOffer(negotiatingOffer.id, {
                salary: terms.salary,
                years: terms.years,
                seatOrRole: terms.seatOrRole,
              });
              setNegotiatingOffer(null);
            }}
            onClose={() => setNegotiatingOffer(null)}
          />
        )}
      </div>
    );
  }

  // PROFILE & TELEMETRY H2H TAB
  const xpPct = Math.min(100, Math.round(((player.xp ?? 0) / 350) * 100));

  return (
    <div className="space-y-5">
      {subTabBar}
      {/* Top Driver Hero + KPIs */}
      <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center font-display font-black text-2xl text-white border-2"
            style={{ backgroundColor: `${team.color}25`, borderColor: team.color }}
          >
            #{player.number}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <CountryFlag code={player.flag} size="md" />
              <h2 className="font-display font-black text-2xl text-white">
                {player.firstName} {player.lastName}
              </h2>
              <span className="font-mono-num text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold">
                {player.code}
              </span>
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              {team.name} • {player.age} ans • Potentiel {player.potential}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="text-center px-4 py-2 bg-[#0B0E15] rounded-xl border border-slate-800">
            <div className="text-[10px] uppercase text-slate-400">Overall</div>
            <div className="font-mono-num font-black text-2xl text-white">
              {getDriverOverall(player.stats)}
            </div>
          </div>
          <div className="text-center px-4 py-2 bg-[#0B0E15] rounded-xl border border-slate-800">
            <div className="text-[10px] uppercase text-slate-400">Pts Compétence</div>
            <div className="font-mono-num font-black text-2xl text-amber-400">
              {player.skillPoints ?? 0}
            </div>
          </div>
          <div className="w-44 bg-[#0B0E15] px-3.5 py-2.5 rounded-xl border border-slate-800">
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-slate-400 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-400" /> XP Prochain Pt
              </span>
              <span className="font-mono-num text-white font-bold">{player.xp ?? 0}/350</span>
            </div>
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-amber-400 transition-all" style={{ width: `${xpPct}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Career Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 font-mono-num">
        {[
          ['Départs', player.careerStats.races],
          ['Victoires', player.careerStats.wins],
          ['Podiums', player.careerStats.podiums],
          ['Poles', player.careerStats.poles],
          ['Meill. Tours', player.careerStats.fastestLaps],
          ['Points', player.careerStats.points],
          ['Meill. Rés.', player.careerStats.races > 0 ? `P${player.careerStats.bestFinish}` : '-'],
        ].map(([label, val]) => (
          <div key={label as string} className="bg-[#11151E] border border-slate-800 rounded-xl p-3 text-center">
            <div className="text-[10px] uppercase text-slate-400">{label}</div>
            <div className="text-lg font-bold text-white mt-0.5">{val}</div>
          </div>
        ))}
      </div>

      {/* Main Split: Skill Investment + Teammate Radar & H2H */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* 8 Attributes Progression */}
        <div className="lg:col-span-7 bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#E10600]" /> Développement des 8 Attributs
              </h3>
              <p className="text-xs text-slate-400">
                Investis tes points de compétence gagnés en piste (plafond potentiel : {player.potential}).
              </p>
            </div>
            {(player.skillPoints ?? 0) > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-mono-num font-bold animate-pulse">
                {player.skillPoints} pt(s) disponible(s)
              </span>
            )}
          </div>

          <div className="space-y-3">
            {(Object.keys(DRIVER_STAT_LABELS) as (keyof DriverStats)[]).map((key) => {
              const info = DRIVER_STAT_LABELS[key];
              const val = player.stats[key];
              const tmVal = teammate?.stats[key];
              const spCost = getSkillPointCost(val);
              const canUpgrade = (player.skillPoints ?? 0) >= spCost && val < player.potential;

              return (
                <div key={key} className="bg-[#0B0E15] border border-slate-800/80 rounded-lg p-3">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div>
                      <span className="text-xs font-bold text-white">{info.label}</span>
                      <span className="text-[11px] text-slate-500 ml-2 hidden sm:inline">{info.desc}</span>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      {tmVal !== undefined && (
                        <span
                          className={`text-[11px] font-mono-num ${
                            val >= tmVal ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {val >= tmVal ? `+${val - tmVal}` : val - tmVal} vs {teammate?.code}
                        </span>
                      )}
                      <span className="font-mono-num font-bold text-sm text-white w-7 text-right">
                        {val}
                      </span>
                      <button
                        disabled={!canUpgrade}
                        onClick={() => onInvestSkill(key)}
                        title={`Coût progressif : ${spCost} pt(s) de compétence (≥85: 2 pts, ≥92: 3 pts)`}
                        className={`px-2 h-7 rounded-md flex items-center justify-center gap-0.5 text-[10px] font-mono-num font-bold transition-colors ${
                          canUpgrade
                            ? 'bg-[#E10600] hover:bg-red-500 text-white cursor-pointer'
                            : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        <Plus className="w-3 h-3" />
                        <span>{spCost}pt</span>
                      </button>
                    </div>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${val}%`, backgroundColor: team.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Teammate Radar & Head-to-Head Telemetry */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5">
            <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2 mb-1">
              <Users className="w-4 h-4 text-sky-400" /> Radar vs Coéquipier
            </h3>
            <p className="text-xs text-slate-400 mb-3">
              {teammate
                ? `${player.lastName} (OVR ${getDriverOverall(player.stats)}) vs ${teammate.lastName} (OVR ${getDriverOverall(teammate.stats)})`
                : 'Comparaison vs moyenne grille'}
            </p>
            <DriverComparisonRadar
              driverA={player}
              driverB={teammate}
              colorA={team.color}
              colorB="#94A3B8"
            />
          </div>

          {teammate && (
            <div className="bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-3">
              <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-400" /> Duel Interne {team.shortName}
              </h3>

              <div className="grid grid-cols-2 gap-3 font-mono-num">
                <div className="bg-[#0B0E15] p-3 rounded-lg border border-slate-800 text-center">
                  <div className="text-[10px] uppercase text-slate-400">Qualifs H2H</div>
                  <div className="text-xl font-black text-white mt-0.5">
                    <span className="text-emerald-400">{h2h.qualiWins}</span> -{' '}
                    <span className="text-rose-400">{h2h.qualiLosses}</span>
                  </div>
                </div>
                <div className="bg-[#0B0E15] p-3 rounded-lg border border-slate-800 text-center">
                  <div className="text-[10px] uppercase text-slate-400">Courses H2H</div>
                  <div className="text-xl font-black text-white mt-0.5">
                    <span className="text-emerald-400">{h2h.raceWins}</span> -{' '}
                    <span className="text-rose-400">{h2h.raceLosses}</span>
                  </div>
                </div>
              </div>

              <div className="bg-[#0B0E15] p-3 rounded-lg border border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-sky-400" /> Écart moyen en Qualif
                </span>
                <span
                  className={`font-mono-num font-bold ${
                    h2h.avgQualiDelta <= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {state.completedRaces.length === 0
                    ? '—'
                    : `${h2h.avgQualiDelta > 0 ? '+' : ''}${h2h.avgQualiDelta.toFixed(3)}s`}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* DRIVER TRAITS (PERKS) & #1 PRIVILEGE R&D ORIENTATION */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" /> Traits & Spécialisations Pilote ({state.unlockedTraits.length}/{DRIVER_TRAITS.length})
            </h3>
            <span className="text-[11px] font-mono-num text-slate-400">Bonus permanents en piste</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {DRIVER_TRAITS.map((tr) => {
              const unlocked = state.unlockedTraits.includes(tr.id);
              return (
                <div
                  key={tr.id}
                  className={`rounded-xl p-3 border ${
                    unlocked
                      ? 'bg-emerald-500/10 border-emerald-500/50'
                      : 'bg-[#0B0E15] border-slate-800 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-white">
                      {tr.icon} {tr.name}
                    </span>
                    <span
                      className={`text-[10px] font-mono-num px-1.5 py-0.5 rounded ${
                        unlocked ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {unlocked ? 'ACTIF' : 'VERROUILLÉ'}
                    </span>
                  </div>
                  <div className="text-[11px] text-emerald-300 font-mono-num mt-1">{tr.bonusLabel}</div>
                  {!unlocked && (
                    <div className="text-[10px] text-slate-500 mt-0.5">Condition : {tr.unlockCondition}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#11151E] border border-slate-800 rounded-xl p-5 space-y-3">
          <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
            👑 Privilège Pilote : Orientation R&D Usine
          </h3>
          <p className="text-xs text-slate-400">
            {player.seat === 1 || h2h.raceWins >= h2h.raceLosses
              ? `En tant que référence chez ${team.shortName}, oriente le département prioritaire de la monoplace (+0.4 tous les 2 GP) !`
              : `Prends l’avantage H2H sur ${teammate?.lastName ?? 'ton coéquipier'} pour influencer encore plus l’usine.`}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {(['aeroHigh', 'aeroLow', 'chassis', 'dragEfficiency', 'powerUnit', 'reliability'] as CarDepartment[]).map(
              (dept) => {
                const active = state.driverRdPreference === dept;
                return (
                  <button
                    key={dept}
                    onClick={() => onSetDriverRdPref(dept)}
                    className={`p-2.5 rounded-lg border text-left text-xs font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#E10600]/20 border-[#E10600] text-white'
                        : 'bg-[#0B0E15] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div>{DEPARTMENT_INFO[dept].short}</div>
                    <div className="text-[10px] font-normal text-slate-400 truncate">
                      {DEPARTMENT_INFO[dept].label}
                    </div>
                  </button>
                );
              }
            )}
          </div>
        </div>
      </div>

      {/* Driver's Power Unit & Gearbox Allocation */}
      <PowerUnitPanel drivers={[player]} onReplacePart={onReplacePuPart} />
    </div>
  );
};
