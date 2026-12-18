import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Crown,
  Dumbbell,
  Gift,
  Heart,
  Landmark,
  MapPin,
  PawPrint,
  Receipt,
  Rocket,
  Shirt,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  getLifestyleStatusLabel,
  HOBBY_OPTIONS,
  INVESTMENT_ASSETS,
  LIFESTYLE_ITEMS,
  PERSONAL_PERK_ACTIONS,
  PET_OPTIONS,
  RELATIONSHIP_OPTIONS,
  RESIDENCE_OPTIONS,
  STYLE_OPTIONS,
} from '../data/lifestyleCatalog';
import {
  CareerState,
  DriverHobbyId,
  DriverPetId,
  DriverRelationshipStatus,
  DriverResidenceCity,
  DriverStyleId,
} from '../types/f1';
import { CountryFlag } from './CountryFlag';

interface LifestyleAndWealthPanelProps {
  state: CareerState;
  onBuyLifestyle: (itemId: string) => void;
  onInvestAsset: (assetId: string) => void;
  onSellAsset: (assetId: string) => void;
  onTriggerPerk: (perkId: string) => void;
  onFoundJuniorTeam: (name: string, color: string) => void;
  onUpgradeJuniorTeam: () => void;
  onConvertToManager?: (targetTeamId: string) => void;
  onSetRelationship?: (rel: DriverRelationshipStatus, partnerName?: string) => void;
  onSetResidence?: (city: DriverResidenceCity) => void;
  onSetHobby?: (hobby: DriverHobbyId) => void;
  onSetPet?: (pet: DriverPetId, petName?: string) => void;
  onSetStyle?: (style: DriverStyleId) => void;
}

type WealthTab = 'LIFE' | 'LIFESTYLE' | 'INVEST' | 'FUTURE';
type LifeSectionFilter = 'ALL' | 'RELATION' | 'STYLE' | 'EVENTS';
type ShopFilter = 'ALL' | 'PERF' | 'LUXURY' | 'OWNED';

function fmtPersonalMoney(millions: number): string {
  const abs = Math.abs(millions);
  const sign = millions < 0 ? '-' : '';
  if (abs >= 1) return `${sign}$${abs.toFixed(2)}M`;
  return `${sign}$${Math.round(abs * 1000)}k`;
}

export const LifestyleAndWealthPanel: React.FC<LifestyleAndWealthPanelProps> = ({
  state,
  onBuyLifestyle,
  onInvestAsset,
  onSellAsset,
  onTriggerPerk,
  onFoundJuniorTeam,
  onUpgradeJuniorTeam,
  onConvertToManager,
  onSetRelationship,
  onSetResidence,
  onSetHobby,
  onSetPet,
  onSetStyle,
}) => {
  const [subTab, setSubTab] = useState<WealthTab>('LIFE');
  const [lifeFilter, setLifeFilter] = useState<LifeSectionFilter>('ALL');
  const [shopFilter, setShopFilter] = useState<ShopFilter>('ALL');
  const [customPartner, setCustomPartner] = useState('');
  const [customPetName, setCustomPetName] = useState('');
  const [jrName, setJrName] = useState(`${state.managerName.split(' ')[1] ?? 'Apex'} Junior GP`);
  const [jrColor, setJrColor] = useState('#10B981');
  const [takeoverTeamId, setTakeoverTeamId] = useState(state.playerTeamId);
  const pf = state.personalFinances;
  const life = pf.personalLife ?? {
    relationship: 'SINGLE_FOCUS' as DriverRelationshipStatus,
    residence: 'LONDON' as DriverResidenceCity,
    hobby: 'SIMRACING' as DriverHobbyId,
    pet: 'NONE' as DriverPetId,
    style: 'MINIMAL' as DriverStyleId,
    lastSocialActivityRound: 0,
  };
  const activeRelMeta = RELATIONSHIP_OPTIONS.find((r) => r.id === life.relationship);
  const activeResMeta = RESIDENCE_OPTIONS.find((r) => r.id === life.residence);
  const activeHobbyMeta = HOBBY_OPTIONS.find((h) => h.id === life.hobby);
  const activePetMeta = PET_OPTIONS.find((p) => p.id === (life.pet ?? 'NONE'));
  const activeStyleMeta = STYLE_OPTIONS.find((s) => s.id === (life.style ?? 'MINIMAL'));
  const status = getLifestyleStatusLabel(pf.prestige);
  const auraPct =
    status.nextThreshold === null
      ? 100
      : Math.max(
          4,
          Math.min(
            100,
            Math.round(
              ((pf.prestige - status.prevThreshold) /
                Math.max(1, status.nextThreshold - status.prevThreshold)) *
                100
            )
          )
        );
  const calLen = Math.max(6, state.calendarCircuitIds.length);

  const playerDriver = state.playerDriverId
    ? state.drivers.find((d) => d.id === state.playerDriverId)
    : null;
  const activeAnnualSalary =
    state.mode === 'driver' && playerDriver ? playerDriver.salary : pf.annualPersonalSalary;
  const salaryPerRace = +(activeAnnualSalary / calLen).toFixed(2);

  const portfolioValue = useMemo(
    () =>
      +pf.investments
        .reduce((acc, inv) => acc + inv.currentPrice * inv.stakes, 0)
        .toFixed(2),
    [pf.investments]
  );

  const assetsValue = useMemo(
    () =>
      +pf.ownedLifestyleIds
        .reduce((acc, id) => {
          const item = LIFESTYLE_ITEMS.find((i) => i.id === id);
          return acc + (item && item.category === 'LUXURY' ? item.cost : 0);
        }, 0)
        .toFixed(2),
    [pf.ownedLifestyleIds]
  );

  const netWorth = +(pf.cash + portfolioValue + assetsValue).toFixed(2);

  const estDividendsPerRace = useMemo(() => {
    return +pf.investments
      .reduce((acc, inv) => {
        const asset = INVESTMENT_ASSETS.find((a) => a.id === inv.assetId);
        if (!asset) return acc;
        const hypeMult = asset.scalesWithHype && state.relations.fanHype >= 70 ? 1.35 : 1;
        return acc + asset.baseDividendPerRace * inv.stakes * hypeMult;
      }, 0)
      .toFixed(2);
  }, [pf.investments, state.relations.fanHype]);

  const upkeepPerRace = useMemo(() => {
    return +pf.ownedLifestyleIds
      .reduce((acc, id) => {
        const item = LIFESTYLE_ITEMS.find((i) => i.id === id);
        return acc + (item?.upkeepPerRace ?? 0);
      }, 0)
      .toFixed(2);
  }, [pf.ownedLifestyleIds]);

  const netPerRace = +(salaryPerRace + estDividendsPerRace - upkeepPerRace).toFixed(2);
  const perkUsedThisRound = pf.lastPerkActionRound === state.currentRound;

  const luxuryItems = LIFESTYLE_ITEMS.filter((i) => i.category === 'LUXURY');
  const perfItems = LIFESTYLE_ITEMS.filter((i) => i.category === 'PERFORMANCE');

  const isManager = state.mode === 'manager';
  return (
    <div className="space-y-4">
      {/* VIP / Executive Lifestyle Pass Hero Header */}
      <div className={`rounded-2xl p-4 sm:p-5 space-y-3.5 relative overflow-hidden ${isManager ? 'f1-card border-sky-400/40 shadow-[0_18px_40px_-22px_rgba(56,189,248,0.4)]' : 'f1-hero-gold'}`}>
        <div className={`h-1 w-full absolute top-0 left-0 right-0 ${isManager ? 'bg-gradient-to-r from-sky-400 via-amber-300 to-emerald-400' : 'f1-gold-stripe'}`} />
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className={`text-[10px] font-mono-num uppercase font-bold flex items-center gap-1.5 tracking-wider ${isManager ? 'text-sky-300' : 'text-amber-300'}`}>
              <Crown className="w-3.5 h-3.5" />{' '}
              {isManager ? 'PASS EXÉCUTIF • VIE PRIVÉE & PATRIMOINE MANAGER' : 'PASS VIP • VIE PRIVÉE & PATRIMOINE'}
            </div>
            <h2 className="font-display italic font-black text-2xl text-white leading-tight mt-0.5">
              {state.managerName}
            </h2>
          </div>
          <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono-num font-bold ${status.badgeClass}`}>
            👑 {status.title}
          </span>
        </div>

        {/* Active Life Profile Chips */}
        <div className="flex flex-wrap gap-1.5 text-[10px] font-mono-num">
          {activeRelMeta && (
            <span className="px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/35 text-rose-200">
              {activeRelMeta.icon} {life.partnerName || activeRelMeta.label}
            </span>
          )}
          {activeResMeta && (
            <span className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/35 text-sky-200 inline-flex items-center gap-1">
              <CountryFlag code={activeResMeta.flag} size="xs" /> {activeResMeta.city.split(' (')[0]}
            </span>
          )}
          {activePetMeta && activePetMeta.id !== 'NONE' && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-200">
              {activePetMeta.icon} {life.petName || activePetMeta.label}
            </span>
          )}
          {activeStyleMeta && (
            <span className="px-2 py-0.5 rounded-full bg-purple-500/15 border border-purple-400/35 text-purple-200">
              {activeStyleMeta.icon} {activeStyleMeta.label.split(' &')[0]}
            </span>
          )}
          {activeHobbyMeta && (
            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-200">
              {activeHobbyMeta.icon} {activeHobbyMeta.label.split(' &')[0]}
            </span>
          )}
        </div>

        {/* Prestige Aura Progress Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] font-mono-num">
            <span className="text-amber-200/90 font-bold">
              PRESTIGE & AURA : {pf.prestige} pts
            </span>
            <span className="text-slate-400">
              {status.nextThreshold ? `Prochain palier : ${status.nextThreshold} pts (${auraPct}%)` : 'Rang Ultime Atteint ✨'}
            </span>
          </div>
          <div className="h-1.5 bg-[#090C12] rounded-full overflow-hidden border border-white/5">
            <div
              className="h-full f1-gold-stripe rounded-full transition-all duration-300"
              style={{ width: `${auraPct}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 font-mono-num">
          <div className="bg-[#090C14]/85 border border-emerald-500/35 rounded-xl p-2.5 shadow-inner">
            <div className="text-[9px] uppercase text-slate-400 flex items-center gap-1">
              <Wallet className="w-3 h-3 text-emerald-400" /> Dispo
            </div>
            <div className="text-base sm:text-xl font-black text-emerald-400">
              {fmtPersonalMoney(pf.cash)}
            </div>
          </div>
          <div className="bg-[#090C14]/85 border border-slate-700/70 rounded-xl p-2.5 shadow-inner">
            <div className="text-[9px] uppercase text-slate-400 flex items-center gap-1">
              <Landmark className="w-3 h-3 text-amber-400" /> Patrimoine
            </div>
            <div className="text-base sm:text-xl font-black text-white">
              {fmtPersonalMoney(netWorth)}
            </div>
          </div>
          <div className="bg-[#090C14]/85 border border-slate-700/70 rounded-xl p-2.5 shadow-inner">
            <div className="text-[9px] uppercase text-slate-400 flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-sky-400" /> Flux/GP
            </div>
            <div className={`text-base sm:text-xl font-black ${netPerRace >= 0 ? 'text-sky-400' : 'text-rose-400'}`}>
              {netPerRace >= 0 ? '+' : ''}
              {fmtPersonalMoney(netPerRace)}
            </div>
          </div>
        </div>
      </div>

      {/* CLEAN 4-TAB NAVIGATION */}
      <div className="grid grid-cols-4 f1-card p-1 rounded-xl text-[11px] sm:text-xs gap-1">
        <button
          onClick={() => setSubTab('LIFE')}
          className={`py-2 px-1.5 rounded-lg font-bold cursor-pointer flex items-center justify-center gap-1 ${
            subTab === 'LIFE' ? 'f1-glow-btn-red text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Heart className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{isManager ? 'Vie Exec' : 'Vie Perso'}</span>
        </button>
        <button
          onClick={() => setSubTab('LIFESTYLE')}
          className={`py-2 px-1.5 rounded-lg font-bold cursor-pointer flex items-center justify-center gap-1 ${
            subTab === 'LIFESTYLE' ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Building2 className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Luxe ({pf.ownedLifestyleIds.length}/{LIFESTYLE_ITEMS.length})</span>
        </button>
        <button
          onClick={() => setSubTab('INVEST')}
          className={`py-2 px-1.5 rounded-lg font-bold cursor-pointer flex items-center justify-center gap-1 ${
            subTab === 'INVEST' ? 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-md' : 'text-slate-400 hover:text-white'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Business</span>
        </button>
        <button
          onClick={() => setSubTab('FUTURE')}
          className={`py-2 px-1.5 rounded-lg font-bold cursor-pointer flex items-center justify-center gap-1 ${
            subTab === 'FUTURE' ? 'bg-gradient-to-r from-purple-600 to-fuchsia-500 text-white shadow-md' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Rocket className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Futur</span>
        </button>
      </div>

      {/* TAB 1: DRIVER PERSONAL LIFE (Couple, Residence, Pet, Style, Hobby & Activities) */}
      {subTab === 'LIFE' && (
        <div className="space-y-4">
          {/* Quick Section Filter Pills */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 text-[11px] font-bold">
            {(
              [
                ['ALL', '✨ Tout voir'],
                ['RELATION', '❤️ Couple & Ville'],
                ['STYLE', '🐾 Animal, Style & Loisirs'],
                ['EVENTS', '🥂 Sorties & Banque'],
              ] as [LifeSectionFilter, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setLifeFilter(id)}
                className={`px-3 py-1.5 rounded-full border whitespace-nowrap cursor-pointer ${
                  lifeFilter === id
                    ? 'bg-white text-slate-950 border-white'
                    : 'bg-[#11151E] text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* 1. Relationship / Couple */}
          {(lifeFilter === 'ALL' || lifeFilter === 'RELATION') && (
          <div className="f1-card rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-bold text-sm uppercase text-white flex items-center gap-2">
                <Heart className="w-4 h-4 text-rose-400" /> Vie Sentimentale & Entourage Proche
              </h3>
              {life.relationship !== 'SINGLE_FOCUS' && (
                <div className="flex items-center gap-1.5">
                  <input
                    value={customPartner}
                    onChange={(e) => setCustomPartner(e.target.value)}
                    placeholder={life.partnerName || 'Prénom partenaire...'}
                    className="bg-[#0B0E15] border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-white w-36"
                  />
                  <button
                    onClick={() => {
                      if (customPartner.trim()) {
                        onSetRelationship?.(life.relationship, customPartner.trim());
                        setCustomPartner('');
                      }
                    }}
                    className="px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/40 border border-rose-400/40 text-rose-200 text-[10px] font-bold cursor-pointer"
                  >
                    OK
                  </button>
                </div>
              )}
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {RELATIONSHIP_OPTIONS.map((rel) => {
                const active = life.relationship === rel.id;
                return (
                  <button
                    key={rel.id}
                    onClick={() => onSetRelationship?.(rel.id, rel.defaultPartner)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-br from-rose-500/20 to-rose-950/20 border-rose-400 text-white shadow-[0_8px_20px_-14px_rgba(244,63,94,0.8)]'
                        : 'bg-[#0B0E15]/90 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xl">{rel.icon}</span>
                      {active && (
                        <span className="text-[9px] font-mono-num px-1.5 py-0.5 rounded bg-rose-500 text-white font-bold">
                          ACTIF
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-xs text-white">{rel.label}</div>
                    {active && life.partnerName ? (
                      <div className="text-[10px] text-rose-300 font-semibold">{life.partnerName}</div>
                    ) : rel.defaultPartner ? (
                      <div className="text-[10px] text-rose-300/80 font-semibold">{rel.defaultPartner}</div>
                    ) : null}
                    <p className="text-[11px] text-slate-400 mt-1">{rel.description}</p>
                    <div className="text-[10px] font-mono-num text-emerald-400 font-bold mt-2">
                      {rel.perRaceBonus}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          )}

          {/* 2. Residence City */}
          {(lifeFilter === 'ALL' || lifeFilter === 'RELATION') && (
          <div className="f1-card rounded-2xl p-4 space-y-3">
            <h3 className="font-display font-bold text-sm uppercase text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-sky-400" /> Résidence Principale (Ville de Vie)
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {RESIDENCE_OPTIONS.map((city) => {
                const active = life.residence === city.id;
                const canMove = !active && pf.cash >= city.moveCost;
                return (
                  <button
                    key={city.id}
                    disabled={!active && !canMove}
                    onClick={() => onSetResidence?.(city.id)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      active
                        ? 'bg-gradient-to-br from-sky-500/20 to-slate-900/50 border-sky-400 text-white cursor-default shadow-[0_8px_20px_-14px_rgba(56,189,248,0.8)]'
                        : canMove
                        ? 'bg-[#0B0E15]/90 border-slate-800 text-slate-300 hover:border-slate-600 cursor-pointer'
                        : 'bg-[#0B0E15]/70 border-slate-800 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-xs text-white flex items-center gap-1.5">
                        <CountryFlag code={city.flag} size="xs" /> {city.city}
                      </span>
                      <span className="text-[10px] font-mono-num font-bold text-amber-300">
                        {active ? '✓ DOMICILE' : city.moveCost === 0 ? 'Gratuit' : `$${city.moveCost.toFixed(1)}M`}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">{city.description}</p>
                    <div className="text-[10px] font-mono-num text-emerald-400 font-bold mt-1.5">
                      {city.perRaceBonus}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          )}

          {/* 3. Pet / Paddock Companion */}
          {(lifeFilter === 'ALL' || lifeFilter === 'STYLE') && (
          <div className="f1-card rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-bold text-sm uppercase text-white flex items-center gap-2">
                <PawPrint className="w-4 h-4 text-emerald-400" /> Compagnon & Mascotte du Paddock
              </h3>
              {(life.pet ?? 'NONE') !== 'NONE' && (
                <div className="flex items-center gap-1.5">
                  <input
                    value={customPetName}
                    onChange={(e) => setCustomPetName(e.target.value)}
                    placeholder={life.petName || 'Nom animal...'}
                    className="bg-[#0B0E15] border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-white w-32"
                  />
                  <button
                    onClick={() => {
                      if (customPetName.trim()) {
                        onSetPet?.(life.pet ?? 'NONE', customPetName.trim());
                        setCustomPetName('');
                      }
                    }}
                    className="px-2 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/40 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold cursor-pointer"
                  >
                    Nommer
                  </button>
                </div>
              )}
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2">
              {PET_OPTIONS.map((pet) => {
                const active = (life.pet ?? 'NONE') === pet.id;
                const canAdopt = !active && pf.cash >= pet.cost;
                return (
                  <button
                    key={pet.id}
                    disabled={!active && !canAdopt}
                    onClick={() => onSetPet?.(pet.id, pet.defaultName)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      active
                        ? 'bg-gradient-to-br from-emerald-500/20 to-slate-900/50 border-emerald-400 text-white cursor-default'
                        : canAdopt
                        ? 'bg-[#0B0E15]/90 border-slate-800 text-slate-300 hover:border-slate-600 cursor-pointer'
                        : 'bg-[#0B0E15]/70 border-slate-800 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xl">{pet.icon}</span>
                      <span className="text-[9px] font-mono-num font-bold text-amber-300">
                        {active ? '✓ ACTIF' : pet.cost === 0 ? 'Gratuit' : fmtPersonalMoney(pet.cost)}
                      </span>
                    </div>
                    <div className="font-bold text-xs text-white leading-tight">{pet.label}</div>
                    {active && life.petName && (
                      <div className="text-[10px] text-emerald-300 font-semibold mt-0.5">{life.petName}</div>
                    )}
                    <div className="text-[10px] font-mono-num text-emerald-400 mt-1">{pet.perRaceBonus}</div>
                  </button>
                );
              })}
            </div>
          </div>
          )}

          {/* 4. Signature Paddock Fashion & Watch Style */}
          {(lifeFilter === 'ALL' || lifeFilter === 'STYLE') && (
          <div className="f1-card rounded-2xl p-4 space-y-3">
            <h3 className="font-display font-bold text-sm uppercase text-white flex items-center gap-2">
              <Shirt className="w-4 h-4 text-purple-400" /> Style Vestimentaire & Montre Signature
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {STYLE_OPTIONS.map((st) => {
                const active = (life.style ?? 'MINIMAL') === st.id;
                const canPick = !active && pf.cash >= st.cost;
                return (
                  <button
                    key={st.id}
                    disabled={!active && !canPick}
                    onClick={() => onSetStyle?.(st.id)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      active
                        ? 'bg-gradient-to-br from-purple-500/20 to-slate-900/50 border-purple-400 text-white cursor-default'
                        : canPick
                        ? 'bg-[#0B0E15]/90 border-slate-800 text-slate-300 hover:border-slate-600 cursor-pointer'
                        : 'bg-[#0B0E15]/70 border-slate-800 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xl">{st.icon}</span>
                      <span className="text-[9px] font-mono-num font-bold text-purple-300">
                        {active ? '✓ LOOK' : st.cost === 0 ? 'Gratuit' : fmtPersonalMoney(st.cost)}
                      </span>
                    </div>
                    <div className="font-bold text-xs text-white leading-tight">{st.label}</div>
                    <p className="text-[11px] text-slate-400 mt-1">{st.description}</p>
                    <div className="text-[10px] font-mono-num text-emerald-400 font-bold mt-1.5">
                      {st.perRaceBonus}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          )}

          {/* 5. Off-Track Hobby */}
          {(lifeFilter === 'ALL' || lifeFilter === 'STYLE') && (
          <div className="f1-card rounded-2xl p-4 space-y-3">
            <h3 className="font-display font-bold text-sm uppercase text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" /> Passion & Loisir Hors-Circuit
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2">
              {HOBBY_OPTIONS.map((hb) => {
                const active = life.hobby === hb.id;
                return (
                  <button
                    key={hb.id}
                    onClick={() => onSetHobby?.(hb.id)}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                      active
                        ? 'bg-gradient-to-br from-amber-500/20 to-slate-900/50 border-amber-400 text-white'
                        : 'bg-[#0B0E15]/90 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="text-xl mb-1">{hb.icon}</div>
                    <div className="font-bold text-xs text-white">{hb.label}</div>
                    <div className="text-[10px] font-mono-num text-emerald-400 mt-1">{hb.perRaceBonus}</div>
                  </button>
                );
              })}
            </div>
          </div>
          )}

          {/* 6. Weekly Social / Paddock Activities (1/GP) */}
          {(lifeFilter === 'ALL' || lifeFilter === 'EVENTS') && (
          <div className="grid lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 f1-card rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-sm uppercase text-white flex items-center gap-2">
                  <Gift className="w-4 h-4 text-[#E10600]" /> Activités & Sorties (1/GP)
                </h3>
                {perkUsedThisRound && (
                  <span className="text-[11px] font-mono-num text-emerald-400 font-bold">✓ Fait ce GP</span>
                )}
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {PERSONAL_PERK_ACTIONS.map((perk) => {
                  const canDo = !perkUsedThisRound && (perk.cost <= 0 || pf.cash >= perk.cost);
                  const paysPlayer = perk.cost < 0;
                  return (
                    <div
                      key={perk.id}
                      className={`rounded-xl p-3 flex flex-col justify-between gap-2.5 border ${
                        paysPlayer
                          ? 'bg-emerald-950/20 border-emerald-500/35'
                          : 'bg-[#0B0E15]/90 border-slate-800'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2 font-bold text-xs text-white">
                          <span className="text-lg">{perk.icon}</span>
                          <span>{perk.name}</span>
                        </div>
                        <div className="text-[10px] font-mono-num text-emerald-400 mt-1">{perk.effectsSummary}</div>
                      </div>
                      <button
                        disabled={!canDo}
                        onClick={() => onTriggerPerk(perk.id)}
                        className={`w-full py-1.5 rounded-lg text-[11px] font-mono-num font-bold ${
                          canDo
                            ? paysPlayer
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                              : 'f1-glow-btn-red text-white cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {perkUsedThisRound
                          ? 'Prochain GP'
                          : paysPlayer
                          ? `Accepter (+${fmtPersonalMoney(-perk.cost)})`
                          : `Financer (${fmtPersonalMoney(perk.cost)})`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 f1-card rounded-2xl p-4 space-y-2.5">
              <h3 className="font-display font-bold text-sm uppercase text-white flex items-center gap-2">
                <Receipt className="w-4 h-4 text-amber-400" /> Relevé Bancaire Perso
              </h3>
              <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
                {pf.transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="bg-[#0B0E15]/90 border border-slate-800/80 rounded-lg px-2.5 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-200 truncate">{tx.label}</div>
                      <div className="text-[10px] font-mono-num text-slate-500">
                        S{tx.season} • R{tx.round}
                      </div>
                    </div>
                    <span className={`font-mono-num font-bold shrink-0 ${tx.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {tx.amount >= 0 ? '+' : ''}
                      {fmtPersonalMoney(tx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          )}
        </div>
      )}

      {/* TAB 1: INVESTMENTS & BUSINESS */}
      {subTab === 'INVEST' && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {INVESTMENT_ASSETS.map((asset) => {
            const holding = pf.investments.find((i) => i.assetId === asset.id);
            const stakes = holding?.stakes ?? 0;
            const currentPrice = holding?.currentPrice ?? asset.basePrice;
            const canBuy = pf.cash >= currentPrice && stakes < asset.maxStakes;
            const hypeActive = asset.scalesWithHype && state.relations.fanHype >= 70;
            const estDivUnit = +(asset.baseDividendPerRace * (hypeActive ? 1.35 : 1)).toFixed(3);
            const pnlTotal = holding
              ? +((holding.currentPrice - holding.avgPurchasePrice) * holding.stakes).toFixed(2)
              : 0;

            return (
              <div
                key={asset.id}
                className={`bg-[#11151E] border rounded-2xl p-4 flex flex-col justify-between gap-3.5 ${
                  stakes > 0 ? 'border-emerald-500/40' : 'border-slate-800'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{asset.icon}</span>
                      <div>
                        <div className="text-[10px] font-mono-num uppercase text-slate-400">
                          {asset.sector} • Risque {asset.riskLabel}
                        </div>
                        <h3 className="font-display font-bold text-sm text-white leading-tight">
                          {asset.name}
                        </h3>
                      </div>
                    </div>
                    <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-200 shrink-0">
                      {stakes}/{asset.maxStakes}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">{asset.description}</p>

                  <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-2.5 grid grid-cols-2 gap-2 font-mono-num text-[11px]">
                    <div>
                      <div className="text-[10px] text-slate-500">PRIX ACTUEL / PART</div>
                      <div className="font-bold text-white flex items-center gap-1">
                        {fmtPersonalMoney(currentPrice)}
                        {holding && holding.lastChangePct !== 0 && (
                          <span
                            className={`text-[10px] inline-flex items-center ${
                              holding.lastChangePct > 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {holding.lastChangePct > 0 ? (
                              <ArrowUpRight className="w-3 h-3" />
                            ) : (
                              <ArrowDownRight className="w-3 h-3" />
                            )}
                            {holding.lastChangePct > 0 ? '+' : ''}
                            {holding.lastChangePct}%
                          </span>
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">REVENU / PART / GP</div>
                      <div className="font-bold text-emerald-400">
                        +{fmtPersonalMoney(estDivUnit)}
                        {hypeActive && <span className="text-[9px] text-amber-300 ml-1">🔥x1.35</span>}
                      </div>
                    </div>
                  </div>

                  {holding && (
                    <div className="flex items-center justify-between text-[11px] font-mono-num px-1">
                      <span className="text-slate-400">
                        Plus-value latente :{' '}
                        <strong className={pnlTotal >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                          {pnlTotal >= 0 ? '+' : ''}
                          {fmtPersonalMoney(pnlTotal)}
                        </strong>
                      </span>
                      <span className="text-sky-300">
                        Reçus : {fmtPersonalMoney(holding.totalDividendsEarned)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                  <button
                    disabled={!canBuy}
                    onClick={() => onInvestAsset(asset.id)}
                    className={`flex-1 py-2 rounded-xl text-xs font-display font-bold uppercase tracking-wider transition-colors ${
                      canBuy
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {stakes >= asset.maxStakes
                      ? 'Max Atteint'
                      : `Investir (${fmtPersonalMoney(currentPrice)})`}
                  </button>
                  {stakes > 0 && (
                    <button
                      onClick={() => onSellAsset(asset.id)}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-rose-600/80 text-slate-200 hover:text-white text-xs font-bold cursor-pointer transition-colors"
                      title={`Revendre 1 part au prix actuel (${fmtPersonalMoney(currentPrice)})`}
                    >
                      Vendre
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: LUXE, IMMOBILIER & ENTOURAGE PRO */}
      {subTab === 'LIFESTYLE' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar text-[11px] font-bold">
              {(
                [
                  ['ALL', `Tous (${LIFESTYLE_ITEMS.length})`],
                  ['PERF', `Staff Pro (${perfItems.length})`],
                  ['LUXURY', `Luxe & Garage (${luxuryItems.length})`],
                  ['OWNED', `Possédés (${pf.ownedLifestyleIds.length})`],
                ] as [ShopFilter, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setShopFilter(id)}
                  className={`px-3 py-1.5 rounded-full border whitespace-nowrap cursor-pointer ${
                    shopFilter === id
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-[#11151E] text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-mono-num text-slate-400">
              Entretien : <strong className="text-rose-300">{fmtPersonalMoney(upkeepPerRace)}/GP</strong>
            </span>
          </div>

          {(shopFilter === 'ALL' || shopFilter === 'PERF' || shopFilter === 'OWNED') && (
          <div>
            <h3 className="font-display font-bold text-sm uppercase text-sky-300 mb-2.5 flex items-center gap-1.5">
              <Dumbbell className="w-4 h-4" /> Entourage Performance & Santé
            </h3>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {perfItems
                .filter((item) => shopFilter !== 'OWNED' || pf.ownedLifestyleIds.includes(item.id))
                .map((item) => {
                const owned = pf.ownedLifestyleIds.includes(item.id);
                const canBuy = !owned && pf.cash >= item.cost;
                return (
                  <div
                    key={item.id}
                    className={`f1-card f1-card-hover rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                      owned ? 'border-sky-400/60 shadow-[0_8px_22px_-16px_rgba(56,189,248,0.65)]' : ''
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center text-xl shrink-0">
                            {item.icon}
                          </span>
                          <div>
                            <h4 className="font-display font-bold text-sm text-white leading-tight">{item.name}</h4>
                            <div className="text-[10px] font-mono-num text-sky-300">
                              {fmtPersonalMoney(item.upkeepPerRace)}/GP • +{item.prestige} Prestige
                            </div>
                          </div>
                        </div>
                        {owned && <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug">{item.description}</p>
                      <div className="text-[11px] font-mono-num text-emerald-400">{item.perksSummary}</div>
                    </div>
                    <button
                      disabled={!canBuy}
                      onClick={() => onBuyLifestyle(item.id)}
                      className={`w-full py-2 rounded-xl font-display font-bold uppercase text-xs ${
                        owned
                          ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30 cursor-default'
                          : canBuy
                          ? 'bg-gradient-to-r from-sky-500 to-cyan-400 hover:from-sky-400 hover:to-cyan-300 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {owned ? '✓ Actif' : `Engager — ${fmtPersonalMoney(item.cost)}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
          )}

          {(shopFilter === 'ALL' || shopFilter === 'LUXURY' || shopFilter === 'OWNED') && (
          <div>
            <h3 className="font-display font-bold text-sm uppercase text-amber-300 mb-2.5 flex items-center gap-1.5">
              <Building2 className="w-4 h-4" /> Immobilier, Garages & Collection Luxe
            </h3>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {luxuryItems
                .filter((item) => shopFilter !== 'OWNED' || pf.ownedLifestyleIds.includes(item.id))
                .map((item) => {
                const owned = pf.ownedLifestyleIds.includes(item.id);
                const canBuy = !owned && pf.cash >= item.cost;
                return (
                  <div
                    key={item.id}
                    className={`f1-card f1-card-hover rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                      owned ? 'border-amber-400/60 shadow-[0_8px_22px_-16px_rgba(245,158,11,0.65)]' : ''
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-xl shrink-0">
                            {item.icon}
                          </span>
                          <div>
                            <h4 className="font-display font-bold text-sm text-white leading-tight">{item.name}</h4>
                            <div className="text-[10px] font-mono-num text-amber-300">
                              +{item.prestige} Prestige • {item.upkeepPerRace > 0 ? `${fmtPersonalMoney(item.upkeepPerRace)}/GP` : 'Sans frais'}
                            </div>
                          </div>
                        </div>
                        {owned && <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug">{item.description}</p>
                      <div className="text-[11px] font-mono-num text-emerald-400">{item.perksSummary}</div>
                    </div>
                    <button
                      disabled={!canBuy}
                      onClick={() => onBuyLifestyle(item.id)}
                      className={`w-full py-2 rounded-xl font-display font-bold uppercase text-xs ${
                        owned
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30 cursor-default'
                          : canBuy
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {owned ? '✓ Possédé' : `Acquérir — ${fmtPersonalMoney(item.cost)}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
          )}
        </div>
      )}

      {/* TAB 4: FUTUR — MON ÉCURIE F3/F2 & RECONVERSION TEAM PRINCIPAL */}
      {subTab === 'FUTURE' && (
        <div className="bg-[#11151E] border border-purple-500/35 rounded-2xl p-6 space-y-5">
          {!state.juniorTeam ? (
            <div className="max-w-2xl space-y-4">
              <div>
                <div className="text-xs font-mono-num uppercase text-purple-300 font-bold">
                  PROJET DYNASTIE MOTORSPORT • $8.50M PERSO
                </div>
                <h3 className="font-display font-black text-2xl text-white mt-0.5">
                  Fonde ta propre Écurie Junior en Formule 3 !
                </h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  Utilise ta fortune personnelle pour racheter une structure F3 (promue en F2 au Niveau 3).
                  Tes 2 jeunes espoirs disputent un championnat en parallèle de chaque GP et te reversent des
                  bénéfices nets à chaque manche !
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">
                    Nom de ton Écurie Junior
                  </label>
                  <input
                    value={jrName}
                    onChange={(e) => setJrName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B0E15] border border-slate-700 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">
                    Couleur de Livrée
                  </label>
                  <div className="flex items-center gap-2 pt-1">
                    {['#10B981', '#E10600', '#38BDF8', '#F59E0B', '#A855F7', '#EC4899'].map((hex) => (
                      <button
                        key={hex}
                        onClick={() => setJrColor(hex)}
                        className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                          jrColor === hex ? 'border-white scale-110' : 'border-slate-700'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <button
                disabled={pf.cash < 8.5}
                onClick={() => onFoundJuniorTeam(jrName, jrColor)}
                className={`px-6 py-3 rounded-xl font-display font-black uppercase text-xs tracking-wider transition-colors ${
                  pf.cash >= 8.5
                    ? 'bg-purple-600 hover:bg-purple-500 text-white cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                {pf.cash >= 8.5
                  ? `🚀 Fonder « ${jrName} » ($8.50M Perso)`
                  : `Fonds insuffisants ($${pf.cash.toFixed(2)}M / $8.50M requis)`}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <span
                    className="w-3 h-12 rounded-full"
                    style={{ backgroundColor: state.juniorTeam.color }}
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-black text-xl text-white">
                        {state.juniorTeam.name}
                      </h3>
                      <span className="text-[11px] font-mono-num font-black px-2 py-0.5 rounded bg-purple-600 text-white">
                        {state.juniorTeam.category} • NIV {state.juniorTeam.level}/5
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {state.juniorTeam.lastRaceSummary}
                    </div>
                  </div>
                </div>

                {state.juniorTeam.level < 5 && (() => {
                  const upgCost = +(2.5 + state.juniorTeam!.level * 1.5).toFixed(2);
                  const canUpg = pf.cash >= upgCost;
                  return (
                    <button
                      disabled={!canUpg}
                      onClick={onUpgradeJuniorTeam}
                      className={`px-4 py-2.5 rounded-xl font-display font-bold uppercase text-xs ${
                        canUpg
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {state.juniorTeam.level === 2
                        ? `Promouvoir en F2 ($${upgCost}M)`
                        : `Améliorer Niv.${state.juniorTeam.level + 1} ($${upgCost}M)`}
                    </button>
                  );
                })()}
              </div>

              <div className="grid sm:grid-cols-3 gap-3 font-mono-num">
                <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3.5">
                  <div className="text-[10px] text-slate-400">CLASSEMENT {state.juniorTeam.category}</div>
                  <div className="text-2xl font-black text-amber-300">P{state.juniorTeam.standingsPos}</div>
                </div>
                <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3.5">
                  <div className="text-[10px] text-slate-400">POINTS ÉCURIE</div>
                  <div className="text-2xl font-black text-white">{state.juniorTeam.teamPoints} pts</div>
                </div>
                <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3.5">
                  <div className="text-[10px] text-slate-400">PROFITS CUMULÉS</div>
                  <div className="text-2xl font-black text-emerald-400">
                    +{fmtPersonalMoney(state.juniorTeam.totalProfit)}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {state.juniorTeam.drivers.map((jd) => (
                  <div
                    key={jd.id}
                    className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3.5 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-sm text-white flex items-center gap-2">
                        <CountryFlag code={jd.flag} size="xs" /> {jd.name}
                      </div>
                      <div className="text-xs text-slate-400">{jd.age} ans • Espoir Académie</div>
                    </div>
                    <div className="text-right font-mono-num">
                      <div className="text-base font-black text-sky-300">{jd.rating}/99</div>
                      <div className="text-[11px] text-emerald-400">{jd.points} pts</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DRIVER -> TEAM PRINCIPAL CAREER RECONVERSION (Same Save!) */}
          {state.mode === 'driver' && state.category === 'F1' && onConvertToManager && (
            <div className="pt-5 mt-5 border-t border-slate-800 space-y-3">
              <div className="text-xs font-mono-num uppercase text-amber-300 font-bold">
                🔄 RECONVERSION LÉGENDE — PILOTE → TEAM PRINCIPAL F1 (MÊME SAUVEGARDE !)
              </div>
              <h4 className="font-display font-black text-lg text-white">
                Raccrocher le Casque & Prendre la Direction d’une Écurie F1
              </h4>
              <p className="text-xs text-slate-400 max-w-2xl">
                Entre au Hall of Fame des retraités et bascule instantanément en mode <strong>Manager / Team Principal</strong> tout en conservant ta fortune perso, tes trophées, ton casque, tes business et ton Écurie Junior !
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={takeoverTeamId}
                  onChange={(e) => setTakeoverTeamId(e.target.value)}
                  className="bg-[#0B0E15] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                >
                  {state.teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.id === state.playerTeamId ? '$2.50M interne' : '$6.00M rachat'})
                    </option>
                  ))}
                </select>
                {(() => {
                  const needed = takeoverTeamId === state.playerTeamId ? 2.5 : 6.0;
                  const canDo = pf.cash >= needed;
                  return (
                    <button
                      disabled={!canDo}
                      onClick={() => onConvertToManager(takeoverTeamId)}
                      className={`px-4 py-2 rounded-xl font-display font-black uppercase text-xs tracking-wider ${
                        canDo
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {canDo
                        ? `👔 Devenir Team Principal ($${needed.toFixed(2)}M)`
                        : `Fonds insuffisants ($${pf.cash.toFixed(2)}M / $${needed.toFixed(2)}M)`}
                    </button>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
