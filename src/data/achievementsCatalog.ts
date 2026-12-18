import { CareerState } from '../types/f1';

export interface AchievementDef {
  id: string;
  title: string;
  icon: string;
  category: 'PISTE' | 'CARRIÈRE' | 'EMPIRE' | 'EXPLOIT';
  description: string;
}

export const ACHIEVEMENTS_CATALOG: AchievementDef[] = [
  { id: 'first-race', title: 'Feux Éteints', icon: '🏁', category: 'PISTE', description: 'Terminer ton premier Grand Prix.' },
  { id: 'first-podium', title: 'Douche de Champagne', icon: '🥂', category: 'PISTE', description: 'Monter sur le podium en Grand Prix.' },
  { id: 'first-win', title: 'Première Victoire', icon: '🏆', category: 'PISTE', description: 'Remporter un Grand Prix.' },
  { id: 'first-pole', title: 'Roi du Samedi', icon: '⚡', category: 'PISTE', description: 'Signer une Pole Position en Q3.' },
  { id: 'grand-slam', title: 'Grand Chelem', icon: '👑', category: 'EXPLOIT', description: 'Décrocher Pole + Victoire + Meilleur Tour sur le même GP.' },
  { id: 'king-monaco', title: 'Prince de Monaco', icon: '🇲🇨', category: 'EXPLOIT', description: 'Gagner le Grand Prix de Monaco.' },
  { id: 'rain-dancer', title: 'Dompteur de Pluie', icon: '🌧️', category: 'EXPLOIT', description: 'Terminer sur le podium lors d’une course sous la pluie.' },
  { id: 'veteran-10', title: 'Habitué de la Grille', icon: '🗓️', category: 'CARRIÈRE', description: 'Disputer 10 Grands Prix.' },
  { id: 'world-champ', title: 'Champion du Monde', icon: '🌟', category: 'CARRIÈRE', description: 'Remporter un titre mondial.' },
  { id: 'hot-streak', title: 'En Feu !', icon: '🔥', category: 'PISTE', description: 'Activer une série de forme EN FEU.' },
  { id: 'engineer-bond', title: 'Télépathie Radio', icon: '🎧', category: 'CARRIÈRE', description: 'Atteindre 90/100 de Complicité avec ton Ingénieur de Course.' },
  { id: 'winter-champ', title: 'Prêt pour Bahreïn', icon: '🧪', category: 'CARRIÈRE', description: 'Compléter les 3 jours d’Essais Hivernaux.' },
  { id: 'livery-artist', title: 'Artiste du Carbone', icon: '🎨', category: 'EMPIRE', description: 'Dévoiler une Livrée Spéciale pour un Grand Prix.' },
  { id: 'portfolio-tycoon', title: 'Loup de Wall Street', icon: '📈', category: 'EMPIRE', description: 'Posséder au moins 2 investissements business actifs.' },
  { id: 'monaco-club', title: 'Club Privé de Monaco', icon: '🛥️', category: 'EMPIRE', description: 'Acheter le Penthouse Monaco, le Super-Yacht ou le Jet Privé.' },
  { id: 'junior-owner', title: 'Patron d’Écurie Junior', icon: '🚀', category: 'EMPIRE', description: 'Fonder ta propre Écurie Junior F3/F2.' },
  { id: 'double-hat', title: 'Légende Double Casquette', icon: '🔄', category: 'EXPLOIT', description: 'Passer de Pilote F1 à Team Principal dans la même carrière.' },
  { id: 'prestige-100', title: 'Icône Planétaire', icon: '💎', category: 'EMPIRE', description: 'Atteindre 100 points de Prestige personnel.' },
  { id: 'fast-pitstop', title: 'Arrêt Éclair (< 2.30s)', icon: '🔧', category: 'EXPLOIT', description: 'Exécuter un arrêt aux stands manuel record sous 2.30s.' },
  { id: 'multi-21', title: 'Multi-21 !', icon: '📻', category: 'EXPLOIT', description: 'Désobéir à une consigne d’équipe en pleine course.' },
];

const ACH_KEY = 'apex_f1_achievements_v1';

export function loadUnlockedAchievements(): string[] {
  try {
    const raw = localStorage.getItem(ACH_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUnlockedAchievements(ids: string[]): void {
  try {
    localStorage.setItem(ACH_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // ignore storage errors
  }
}

export function unlockSingleAchievement(id: string): { all: string[]; newlyUnlocked: AchievementDef | null } {
  const cur = loadUnlockedAchievements();
  if (cur.includes(id)) return { all: cur, newlyUnlocked: null };
  const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === id) ?? null;
  const next = [...cur, id];
  saveUnlockedAchievements(next);
  return { all: next, newlyUnlocked: def };
}

export function evaluateCareerAchievements(state: CareerState): {
  all: string[];
  newlyUnlocked: AchievementDef[];
} {
  const cur = new Set(loadUnlockedAchievements());
  const added: AchievementDef[] = [];

  const check = (id: string, cond: boolean) => {
    if (cond && !cur.has(id)) {
      cur.add(id);
      const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === id);
      if (def) added.push(def);
    }
  };

  const racesCount = state.completedRaces.length;
  check('first-race', racesCount >= 1);
  check('veteran-10', racesCount >= 10);
  check('first-podium', state.trophies.some((t) => t.type === 'PODIUM' || t.type === 'WIN'));
  check('first-win', state.trophies.some((t) => t.type === 'WIN'));
  check('first-pole', state.trophies.some((t) => t.type === 'POLE'));
  check('world-champ', state.trophies.some((t) => t.type === 'TITLE'));
  check('king-monaco', state.trophies.some((t) => t.type === 'WIN' && /monaco/i.test(t.gpName)));
  check('hot-streak', state.formStreak === 'ON_FIRE');
  check('engineer-bond', state.relations.engineerRelation >= 90);
  check('winter-champ', Boolean(state.preSeasonTest?.completed));
  check('livery-artist', Boolean(state.liveryConfig?.specialEditionName));
  check('portfolio-tycoon', (state.personalFinances?.investments?.length ?? 0) >= 2);
  check(
    'monaco-club',
    ['lux-monaco-apt', 'lux-yacht', 'lux-jet'].some((id) =>
      state.personalFinances?.ownedLifestyleIds?.includes(id)
    )
  );
  check('junior-owner', Boolean(state.juniorTeam));
  check('double-hat', Boolean(state.formerDriverName));
  check('prestige-100', (state.personalFinances?.prestige ?? 0) >= 100);

  // Check last completed race for Grand Slam or Rain Podium
  const last = state.lastCompletedRace;
  if (last) {
    const myRes =
      state.mode === 'driver' && state.playerDriverId
        ? last.results.find((r) => r.driverId === state.playerDriverId)
        : last.results
            .filter((r) => r.teamId === state.playerTeamId)
            .sort((a, b) => (a.dnf ? 99 : a.position) - (b.dnf ? 99 : b.position))[0];
    const poleId = last.qualifying.find((q) => q.rawPosition === 1)?.driverId;
    if (myRes && !myRes.dnf) {
      if (myRes.position === 1 && poleId === myRes.driverId && last.fastestLapDriverId === myRes.driverId) {
        check('grand-slam', true);
      }
      if (myRes.position <= 3 && /(pluie|humide|orage|inter|wet)/i.test(last.weatherSummary)) {
        check('rain-dancer', true);
      }
    }
  }

  const all = Array.from(cur);
  if (added.length > 0) saveUnlockedAchievements(all);
  return { all, newlyUnlocked: added };
}

export const NIGHT_CIRCUIT_IDS = new Set([
  'bahrain',
  'jeddah',
  'singapore',
  'lasvegas',
  'qatar',
  'abudhabi',
]);

export function getMythicCircuitBonus(
  circuitId: string,
  teamId: string,
  ownedLifestyleIds: string[]
): { icon: string; title: string; detail: string; paceBonusSec: number } | null {
  if (circuitId === 'monaco' && (ownedLifestyleIds.includes('lux-yacht') || ownedLifestyleIds.includes('lux-monaco-apt'))) {
    return {
      icon: '🛥️',
      title: 'Week-end VIP Port Hercule (Monaco)',
      detail: 'Ta résidence / yacht à Monaco attire les sponsors (+8 Sponsors, +6 Hype & +$0.40M Perso après le GP !)',
      paceBonusSec: -0.05,
    };
  }
  if (circuitId === 'monza' && teamId === 'ferrari') {
    return {
      icon: '🔴',
      title: 'Ferveur Tifosi à Monza !',
      detail: 'Toute l’Italie pousse derrière la Scuderia (-0.12s/tour de motivation + +8 Hype en cas de podium !)',
      paceBonusSec: -0.12,
    };
  }
  if (NIGHT_CIRCUIT_IDS.has(circuitId)) {
    return {
      icon: '🌙',
      title: 'Grand Prix Nocturne sous Projecteurs',
      detail: 'Piste rafraîchie en soirée et ambiance néons sur la carte 2D Live.',
      paceBonusSec: 0,
    };
  }
  return null;
}
