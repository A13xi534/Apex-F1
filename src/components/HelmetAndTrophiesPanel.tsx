import React, { useState } from 'react';
import { Award, Check, Copy, Crown, Palette, ShieldCheck, Sparkles, Trophy, Upload } from 'lucide-react';
import { ACHIEVEMENTS_CATALOG } from '../data/achievementsCatalog';
import { LIFESTYLE_ITEMS } from '../data/lifestyleCatalog';
import { CarLiveryConfig, CareerState, HelmetConfig, HelmetPattern, LiveryPattern } from '../types/f1';
import { CarLiveryTopDownSVG, HelmetPreviewSVG, TrophyIconSVG } from './F1Visuals';

export { CarLiveryTopDownSVG, HelmetPreviewSVG, TrophyIconSVG };

interface HelmetAndTrophiesPanelProps {
  state: CareerState;
  unlockedAchievements: string[];
  onUpdateHelmet: (config: HelmetConfig) => void;
  onUpdateLivery: (config: CarLiveryConfig) => void;
  onActivateSpecialLivery: (preset: {
    name: string;
    primary: string;
    secondary: string;
    accent: string;
    pattern: LiveryPattern;
  }) => void;
}

const LIVERY_PATTERNS: { id: LiveryPattern; label: string }[] = [
  { id: 'MODERN', label: 'Moderne' },
  { id: 'RACING_STRIPE', label: 'Bande Racing' },
  { id: 'CARBON_STEALTH', label: 'Carbone Stealth' },
  { id: 'RETRO_CHEVRON', label: 'Chevron Rétro' },
];

const SPECIAL_LIVERIES: {
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  pattern: LiveryPattern;
}[] = [
  { name: 'Or Monaco Edition', primary: '#F59E0B', secondary: '#090B10', accent: '#FFFFFF', pattern: 'RACING_STRIPE' },
  { name: 'Chrome Argent GP', primary: '#CBD5E1', secondary: '#0F172A', accent: '#E10600', pattern: 'MODERN' },
  { name: 'Néon Las Vegas', primary: '#0F172A', secondary: '#EC4899', accent: '#06B6D4', pattern: 'RETRO_CHEVRON' },
  { name: 'Blanc Hommage Suzuka', primary: '#F8FAFC', secondary: '#E10600', accent: '#0F172A', pattern: 'CARBON_STEALTH' },
];

const HELMET_SWATCHES = [
  '#E10600',
  '#FF4500',
  '#F97316',
  '#FACC15',
  '#10B981',
  '#06B6D4',
  '#2563EB',
  '#8B5CF6',
  '#EC4899',
  '#CBD5E1',
  '#FFFFFF',
  '#0F172A',
];

const PATTERNS: { id: HelmetPattern; label: string }[] = [
  { id: 'STRIPES', label: 'Bandes Racing' },
  { id: 'CHEVRON', label: 'Chevron Aéro' },
  { id: 'HALO', label: 'Halo Carbone' },
  { id: 'FLAME', label: 'Vague Vitesse' },
  { id: 'CARBON_WING', label: 'Aile Carbone' },
  { id: 'APEX_STAR', label: 'Étoile Apex' },
];

const HELMET_PRESETS: { name: string; config: HelmetConfig }[] = [
  { name: 'Monza Rosso', config: { primary: '#E10600', secondary: '#0F172A', accent: '#FACC15', pattern: 'APEX_STAR' } },
  { name: 'Monaco Or', config: { primary: '#FFFFFF', secondary: '#0F172A', accent: '#FACC15', pattern: 'HALO' } },
  { name: 'Papaya Flash', config: { primary: '#F97316', secondary: '#0F172A', accent: '#06B6D4', pattern: 'CARBON_WING' } },
  { name: 'Stealth Carbone', config: { primary: '#0F172A', secondary: '#2563EB', accent: '#10B981', pattern: 'STRIPES' } },
  { name: 'Flèche Argent', config: { primary: '#CBD5E1', secondary: '#0F172A', accent: '#06B6D4', pattern: 'CHEVRON' } },
  { name: 'Night Miami', config: { primary: '#0F172A', secondary: '#EC4899', accent: '#06B6D4', pattern: 'FLAME' } },
];

export const HelmetAndTrophiesPanel: React.FC<HelmetAndTrophiesPanelProps> = ({
  state,
  unlockedAchievements,
  onUpdateHelmet,
  onUpdateLivery,
  onActivateSpecialLivery,
}) => {
  const [subTab, setSubTab] = useState<'STUDIO' | 'TROPHIES'>('STUDIO');
  const [shareInput, setShareInput] = useState('');
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const helmetCode = `APEX-H|${state.helmetConfig.pattern}|${state.helmetConfig.primary}|${state.helmetConfig.secondary}|${state.helmetConfig.accent}`;
  const liveryCode = `APEX-L|${state.liveryConfig.pattern}|${state.liveryConfig.primary}|${state.liveryConfig.secondary}|${state.liveryConfig.accent}`;

  const flashShareMsg = (msg: string) => {
    setShareMsg(msg);
    setTimeout(() => setShareMsg((prev) => (prev === msg ? null : prev)), 2600);
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      flashShareMsg('✓ Code copié !');
    } catch {
      setShareInput(code);
      flashShareMsg('Code affiché dans le champ ci-dessous');
    }
  };

  const handleApplyHelmetCode = () => {
    const parts = shareInput.trim().toUpperCase().split('|');
    const validPatterns: HelmetPattern[] = ['STRIPES', 'CHEVRON', 'HALO', 'FLAME', 'CARBON_WING', 'APEX_STAR'];
    const isHex = (s: string) => /^#[0-9A-F]{6}$/.test(s);
    if (parts.length !== 5 || parts[0] !== 'APEX-H' || !validPatterns.includes(parts[1] as HelmetPattern) || !isHex(parts[2]) || !isHex(parts[3]) || !isHex(parts[4])) {
      flashShareMsg('⚠️ Code casque invalide');
      return;
    }
    onUpdateHelmet({ pattern: parts[1] as HelmetPattern, primary: parts[2], secondary: parts[3], accent: parts[4] });
    setShareInput('');
    flashShareMsg('✓ Casque importé !');
  };

  const handleApplyLiveryCode = () => {
    const parts = shareInput.trim().toUpperCase().split('|');
    const validPatterns: LiveryPattern[] = ['MODERN', 'RACING_STRIPE', 'CARBON_STEALTH', 'RETRO_CHEVRON'];
    const isHex = (s: string) => /^#[0-9A-F]{6}$/.test(s);
    if (parts.length !== 5 || parts[0] !== 'APEX-L' || !validPatterns.includes(parts[1] as LiveryPattern) || !isHex(parts[2]) || !isHex(parts[3]) || !isHex(parts[4])) {
      flashShareMsg('⚠️ Code livrée invalide');
      return;
    }
    onUpdateLivery({ ...state.liveryConfig, pattern: parts[1] as LiveryPattern, primary: parts[2], secondary: parts[3], accent: parts[4] });
    setShareInput('');
    flashShareMsg('✓ Livrée importée !');
  };
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const isDriverMode = state.mode === 'driver';
  const player = state.playerDriverId
    ? state.drivers.find((d) => d.id === state.playerDriverId)
    : null;
  const activeSponsor = state.personalSponsors.find((s) => s.active);
  const teamSponsorName = team.sponsors[0]?.name ?? team.shortName;
  const specialUsedThisRound = state.liveryConfig.specialEditionRound === state.currentRound;
  const ownedLuxury = state.personalFinances.ownedLifestyleIds
    .map((id) => LIFESTYLE_ITEMS.find((i) => i.id === id))
    .filter((i): i is NonNullable<typeof i> => Boolean(i && i.category === 'LUXURY'));

  const clause = state.contractClause;
  const mySeasonPts =
    isDriverMode && state.playerDriverId
      ? state.driverStandings[state.playerDriverId] ?? 0
      : state.constructorStandings[state.playerTeamId] ?? 0;

  const trophyStyle: Record<string, { label: string; badge: string }> = {
    TITLE: { label: 'TITRE MONDIAL', badge: 'bg-gradient-to-br from-amber-500/20 via-[#0E131D] to-[#090C12] text-amber-200 border-amber-400/60 shadow-[0_12px_28px_-16px_rgba(245,158,11,0.55)]' },
    WIN: { label: 'VICTOIRE GP', badge: 'bg-gradient-to-br from-yellow-500/18 via-[#0E131D] to-[#090C12] text-yellow-200 border-yellow-400/50' },
    PODIUM: { label: 'PODIUM', badge: 'bg-gradient-to-br from-sky-500/15 via-[#0E131D] to-[#090C12] text-sky-200 border-sky-400/45' },
    POLE: { label: 'ROUE POLE POSITION', badge: 'bg-gradient-to-br from-purple-500/20 via-[#0E131D] to-[#090C12] text-purple-200 border-purple-400/55 shadow-[0_12px_28px_-16px_rgba(168,85,247,0.55)]' },
    RECORD: { label: 'RECORD DU TOUR', badge: 'bg-gradient-to-br from-emerald-500/15 via-[#0E131D] to-[#090C12] text-emerald-200 border-emerald-400/45' },
  };

  return (
    <div className="space-y-5">
      {/* Clean 2-tab Header Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#11151E] border border-slate-800 rounded-2xl p-3">
        <div className="flex gap-1.5 bg-[#090B10] p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setSubTab('STUDIO')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              subTab === 'STUDIO'
                ? isDriverMode
                  ? 'bg-[#E10600] text-white'
                  : 'bg-sky-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>{isDriverMode ? 'Casque & Collection' : 'Studio Livrée Voiture'}</span>
          </button>
          <button
            onClick={() => setSubTab('TROPHIES')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              subTab === 'TROPHIES'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Succès ({unlockedAchievements.length}/20) & Trophées</span>
          </button>
        </div>
      </div>

      {/* STUDIO TAB: Strictly separated Driver (Helmet) vs Manager (Car Livery) */}
      {subTab === 'STUDIO' && isDriverMode && (
        <div className="grid lg:grid-cols-12 gap-5">
          {/* LEFT: CUSTOM HELMET STUDIO (DRIVER ONLY) */}
          <div className="lg:col-span-6 bg-[#11151E] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] font-mono-num uppercase text-[#E10600] font-bold flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5" /> ATELIER DESIGN CASQUE F1
              </div>
              <h2 className="font-display font-black text-xl text-white">
                Casque Officiel — {state.managerName}
              </h2>
            </div>
            {activeSponsor && (
              <span className="text-[10px] font-mono-num px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300">
                Visière : {activeSponsor.brand}
              </span>
            )}
          </div>

          <div className="bg-gradient-to-b from-[#171D2D] to-[#0B0E15] border border-slate-800 rounded-2xl p-4 flex items-center justify-center">
            <HelmetPreviewSVG
              config={state.helmetConfig}
              number={player?.number ?? 1}
              sponsorText={activeSponsor?.brand ?? 'APEX F1'}
            />
          </div>

          {/* Pro Preset Palettes */}
          <div>
            <div className="text-[11px] font-bold uppercase text-slate-400 mb-1.5">Éditions Spéciales Rapides</div>
            <div className="flex flex-wrap gap-1.5">
              {HELMET_PRESETS.map((pr) => (
                <button
                  key={pr.name}
                  onClick={() => onUpdateHelmet(pr.config)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0B0E15] hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="flex -space-x-1">
                    <span className="w-2.5 h-2.5 rounded-full border border-slate-900" style={{ backgroundColor: pr.config.primary }} />
                    <span className="w-2.5 h-2.5 rounded-full border border-slate-900" style={{ backgroundColor: pr.config.accent }} />
                  </span>
                  {pr.name}
                </button>
              ))}
            </div>
          </div>

          {/* Pattern Selector */}
          <div>
            <div className="text-[11px] font-bold uppercase text-slate-400 mb-2">Motif Aéro</div>
            <div className="grid grid-cols-3 gap-2">
              {PATTERNS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => onUpdateHelmet({ ...state.helmetConfig, pattern: p.id })}
                  className={`py-2 px-2 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                    state.helmetConfig.pattern === p.id
                      ? 'bg-[#E10600] border-red-400 text-white'
                      : 'bg-[#0B0E15] border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3 Color Rows */}
          {(
            [
              ['primary', 'Couleur Principale'],
              ['secondary', 'Couleur Secondaire'],
              ['accent', 'Accent & Visière'],
            ] as const
          ).map(([field, label]) => (
            <div key={field}>
              <div className="text-[11px] font-bold uppercase text-slate-400 mb-1.5">{label}</div>
              <div className="flex flex-wrap gap-2">
                {HELMET_SWATCHES.map((hex) => {
                  const active = state.helmetConfig[field] === hex;
                  return (
                    <button
                      key={`${field}-${hex}`}
                      onClick={() => onUpdateHelmet({ ...state.helmetConfig, [field]: hex })}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                        active ? 'border-white scale-115 shadow-lg' : 'border-slate-700 hover:scale-105'
                      }`}
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  );
                })}
              </div>
            </div>
          ))}

          {/* Shareable Helmet Code (PC ↔ Android) */}
          <div className="pt-3 border-t border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-mono-num uppercase text-slate-400">
              <span>Partager / Importer un Casque</span>
              {shareMsg && <span className="text-emerald-400 font-bold">{shareMsg}</span>}
            </div>
            <div className="flex gap-1.5">
              <code className="flex-1 bg-[#0B0E15] border border-slate-800 rounded-lg px-2.5 py-1.5 text-[10px] font-mono-num text-sky-300 truncate">
                {helmetCode}
              </code>
              <button
                onClick={() => handleCopyCode(helmetCode)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
              >
                {shareMsg === '✓ Code copié !' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                Copier
              </button>
            </div>
            <div className="flex gap-1.5">
              <input
                value={shareInput}
                onChange={(e) => setShareInput(e.target.value)}
                placeholder="Coller APEX-H|..."
                className="flex-1 bg-[#0B0E15] border border-slate-700 rounded-lg px-2.5 py-1.5 text-[10px] font-mono-num text-white"
              />
              <button
                onClick={handleApplyHelmetCode}
                className="px-2.5 py-1.5 rounded-lg bg-[#E10600] hover:bg-red-600 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Upload className="w-3 h-3" /> Charger
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: CONTRACT CLAUSES + LUXURY SHOWCASE */}
        <div className="lg:col-span-6 space-y-5">
          {/* Active Contract Clauses & Mid-Season Board Checkpoint */}
          {clause && (
            <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-sky-400" /> Clauses de Contrat & Objectif Mi-Saison
                </h3>
                <span className="text-[10px] font-mono-num px-2 py-0.5 rounded bg-slate-800 text-sky-300">
                  {clause.midSeasonChecked ? 'Bilan passé' : 'En cours'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 font-mono-num text-xs">
                <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3">
                  <div className="text-[10px] text-slate-400">PRIME VICTOIRE PERSO</div>
                  <div className="text-base font-black text-emerald-400">
                    +${clause.winBonus.toFixed(2)}M
                  </div>
                </div>
                <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3">
                  <div className="text-[10px] text-slate-400">PRIME PODIUM PERSO</div>
                  <div className="text-base font-black text-amber-300">
                    +${clause.podiumBonus.toFixed(2)}M
                  </div>
                </div>
                <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3">
                  <div className="text-[10px] text-slate-400">CLAUSE DE SORTIE</div>
                  <div className="text-sm font-bold text-white">
                    Écurie hors Top {clause.exitMinTeamRank}
                  </div>
                </div>
                <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-3">
                  <div className="text-[10px] text-slate-400">OBJECTIF MI-SAISON</div>
                  <div
                    className={`text-sm font-black ${
                      mySeasonPts >= clause.midSeasonTargetPts ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {mySeasonPts} / {clause.midSeasonTargetPts} pts
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Luxury Collection Showcase */}
          <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="font-display font-bold text-base uppercase text-white flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-400" /> Collection Personnelle & Prestige ({ownedLuxury.length})
            </h3>
            {ownedLuxury.length === 0 ? (
              <div className="bg-[#0B0E15] border border-slate-800 rounded-xl p-5 text-center text-xs text-slate-400">
                Aucun bien de luxe exposé pour le moment. Achète une montre, une supercar ou un yacht dans{' '}
                <strong className="text-amber-300">Vie Privée & Invest.</strong> !
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-2.5">
                {ownedLuxury.map((item) => (
                  <div
                    key={item.id}
                    className="bg-[#0B0E15] border border-amber-500/30 rounded-xl p-3 flex items-center gap-2.5"
                  >
                    <span className="text-2xl">{item.icon}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{item.name}</div>
                      <div className="text-[10px] font-mono-num text-amber-300">
                        +{item.prestige} Prestige • ${item.cost.toFixed(2)}M
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {/* MANAGER ONLY: F1 CAR LIVERY STUDIO (TOP-DOWN 2D SVG + SPECIAL GP EDITIONS!) */}
      {subTab === 'STUDIO' && !isDriverMode && (
      <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-mono-num uppercase text-sky-400 font-bold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> STUDIO LIVRÉE MONOPLACE F1 & ÉDITIONS SPÉCIALES GP
            </div>
            <h2 className="font-display font-black text-xl text-white">
              Livrée {team.name} {state.liveryConfig.specialEditionName ? `— ✨ ${state.liveryConfig.specialEditionName}` : ''}
            </h2>
          </div>
          <span className="text-xs font-mono-num text-slate-400">
            Sponsor Pontons : <strong className="text-white">{teamSponsorName}</strong>
          </span>
        </div>

        <div className="grid lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-6 bg-gradient-to-b from-[#171D2D] to-[#0B0E15] border border-slate-800 rounded-2xl p-4 flex items-center justify-center">
            <CarLiveryTopDownSVG
              livery={state.liveryConfig}
              sponsorName={teamSponsorName}
              number={player?.number ?? 1}
            />
          </div>

          <div className="lg:col-span-6 space-y-3">
            <div className="grid grid-cols-4 gap-2">
              {LIVERY_PATTERNS.map((lp) => (
                <button
                  key={lp.id}
                  onClick={() => onUpdateLivery({ ...state.liveryConfig, pattern: lp.id })}
                  className={`py-1.5 px-2 rounded-lg text-xs font-bold border cursor-pointer ${
                    state.liveryConfig.pattern === lp.id
                      ? 'bg-sky-500 border-sky-300 text-slate-950'
                      : 'bg-[#0B0E15] border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {lp.label}
                </button>
              ))}
            </div>

            {(
              [
                ['primary', 'Carrosserie'],
                ['secondary', 'Pontons & Ailerons'],
                ['accent', 'Liserés & Halo'],
              ] as const
            ).map(([field, label]) => (
              <div key={`liv-${field}`} className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase text-slate-400 w-32">{label}</span>
                <div className="flex flex-wrap gap-1.5">
                  {HELMET_SWATCHES.map((hex) => (
                    <button
                      key={`lv-${field}-${hex}`}
                      onClick={() => onUpdateLivery({ ...state.liveryConfig, [field]: hex })}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                        state.liveryConfig[field] === hex ? 'border-white scale-110' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            ))}

            <div className="pt-2 border-t border-slate-800 space-y-2">
              <div className="text-[11px] font-mono-num uppercase text-amber-300 font-bold">
                ✨ Dévoiler une Livrée Spéciale GP (+9 Hype Fans • +8 Sponsors)
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {SPECIAL_LIVERIES.map((sp) => (
                  <button
                    key={sp.name}
                    disabled={specialUsedThisRound}
                    onClick={() => onActivateSpecialLivery(sp)}
                    className={`px-3 py-2 rounded-lg border text-left text-xs font-bold flex items-center justify-between ${
                      specialUsedThisRound
                        ? 'bg-[#0B0E15] border-slate-800 text-slate-500 cursor-not-allowed'
                        : 'bg-[#0B0E15] hover:bg-amber-500/15 border-slate-700 hover:border-amber-400 text-white cursor-pointer'
                    }`}
                  >
                    <span>{sp.name}</span>
                    <span className="flex gap-1">
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: sp.primary }} />
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: sp.accent }} />
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Shareable Livery Code (PC ↔ Android) */}
            <div className="pt-2 border-t border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-mono-num uppercase text-slate-400">
                <span>Partager / Importer une Livrée</span>
                {shareMsg && <span className="text-emerald-400 font-bold">{shareMsg}</span>}
              </div>
              <div className="flex gap-1.5">
                <code className="flex-1 bg-[#0B0E15] border border-slate-800 rounded-lg px-2 py-1.5 text-[10px] font-mono-num text-sky-300 truncate">
                  {liveryCode}
                </code>
                <button
                  onClick={() => handleCopyCode(liveryCode)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Copy className="w-3 h-3" /> Copier
                </button>
              </div>
              <div className="flex gap-1.5">
                <input
                  value={shareInput}
                  onChange={(e) => setShareInput(e.target.value)}
                  placeholder="Coller APEX-L|..."
                  className="flex-1 bg-[#0B0E15] border border-slate-700 rounded-lg px-2 py-1.5 text-[10px] font-mono-num text-white"
                />
                <button
                  onClick={handleApplyLiveryCode}
                  className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[10px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Upload className="w-3 h-3" /> Charger
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* TROPHIES & ACHIEVEMENTS TAB */}
      {subTab === 'TROPHIES' && (
      <>
      {/* 20 CAREER ACHIEVEMENTS SHOWCASE */}
      <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-black text-lg uppercase text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" /> Succès & Exploits de Carrière ({unlockedAchievements.length}/{ACHIEVEMENTS_CATALOG.length})
            </h2>
            <p className="text-xs text-slate-400">
              Conservés à travers toutes tes sauvegardes et carrières (Pilote, Manager & My Team).
            </p>
          </div>
          <div className="w-40">
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-emerald-400"
                style={{ width: `${Math.round((unlockedAchievements.length / ACHIEVEMENTS_CATALOG.length) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {ACHIEVEMENTS_CATALOG.map((ach) => {
            const done = unlockedAchievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-xl p-3 border transition-all ${
                  done
                    ? 'bg-gradient-to-br from-amber-500/15 to-[#0B0E15] border-amber-400/60'
                    : 'bg-[#0B0E15] border-slate-800/80 opacity-55'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-white">
                    {ach.icon} {ach.title}
                  </span>
                  <span
                    className={`text-[9px] font-mono-num px-1.5 py-0.5 rounded ${
                      done ? 'bg-amber-400 text-slate-950 font-black' : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {done ? '✓' : ach.category}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1">{ach.description}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* TROPHY CABINET / HALL OF FAME */}
      <div className="bg-[#11151E] border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-black text-lg uppercase text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" /> Salle des Trophées & Hall of Fame
            </h2>
            <p className="text-xs text-slate-400">
              Toutes tes victoires, podiums, pole positions, records du tour et titres mondiaux conservés à vie.
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono-num text-xs">
            <span className="px-2.5 py-1 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 font-bold">
              {state.trophies.length} Trophée(s)
            </span>
          </div>
        </div>

        {state.trophies.length === 0 ? (
          <div className="f1-card rounded-2xl p-8 text-center space-y-3">
            <div className="flex items-center justify-center gap-3 opacity-80">
              <TrophyIconSVG type="POLE" />
              <TrophyIconSVG type="WIN" />
              <TrophyIconSVG type="PODIUM" />
            </div>
            <div className="text-sm font-bold text-slate-200">Ta vitrine attend son premier trophée !</div>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Décroche une <strong className="text-purple-300">Pole Position (Trophée Roue)</strong>, un podium, un record du circuit ou une victoire pour graver ton nom ici.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {state.trophies.map((tr) => {
              const st = trophyStyle[tr.type] ?? trophyStyle.PODIUM;
              return (
                <div
                  key={tr.id}
                  className={`rounded-2xl p-3.5 border f1-card-hover flex items-center gap-3 ${st.badge}`}
                >
                  <TrophyIconSVG type={tr.type} />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-1 text-[9px] font-mono-num font-black uppercase">
                      <span className="truncate">{st.label}</span>
                      <span className="px-1.5 py-0.5 rounded bg-black/40 text-slate-200 shrink-0">
                        {tr.category} • S{tr.season}
                      </span>
                    </div>
                    <div className="font-display font-bold text-sm text-white leading-tight truncate">
                      {tr.gpName}
                    </div>
                    <div className="text-[11px] opacity-90 leading-snug">{tr.detail}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      </>
      )}
    </div>
  );
};
