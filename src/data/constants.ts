import {
  CarDepartment,
  DriverArchetype,
  DriverStats,
  TireCompound,
  WeatherCondition,
} from '../types/f1';

export const F1_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
export const FASTEST_LAP_BONUS = 1; // Si top 10

export interface TireSpec {
  id: TireCompound;
  label: string;
  short: string;
  color: string;
  bgClass: string;
  textClass: string;
  baseDeltaSec: number; // Relatif au Medium (0.0)
  degPerLapBase: number; // % de vie perdue par tour (stress 3)
  cliffThreshold: number; // En dessous de ce % de vie, chute brutale
  optimalTempMin: number;
  optimalTempMax: number;
  idealWaterMin: number; // % eau sur piste
  idealWaterMax: number;
  isWet: boolean;
}

export const TIRE_SPECS: Record<TireCompound, TireSpec> = {
  SOFT: {
    id: 'SOFT',
    label: 'Soft (C5/C4)',
    short: 'S',
    color: '#EF4444',
    bgClass: 'bg-red-500/20 border-red-500 text-red-400',
    textClass: 'text-red-400',
    baseDeltaSec: -0.95,
    degPerLapBase: 4.8,
    cliffThreshold: 26,
    optimalTempMin: 95,
    optimalTempMax: 112,
    idealWaterMin: 0,
    idealWaterMax: 12,
    isWet: false,
  },
  MEDIUM: {
    id: 'MEDIUM',
    label: 'Medium (C3)',
    short: 'M',
    color: '#FACC15',
    bgClass: 'bg-yellow-400/20 border-yellow-400 text-yellow-300',
    textClass: 'text-yellow-300',
    baseDeltaSec: 0.0,
    degPerLapBase: 3.1,
    cliffThreshold: 22,
    optimalTempMin: 90,
    optimalTempMax: 108,
    idealWaterMin: 0,
    idealWaterMax: 14,
    isWet: false,
  },
  HARD: {
    id: 'HARD',
    label: 'Hard (C2/C1)',
    short: 'H',
    color: '#F1F5F9',
    bgClass: 'bg-slate-200/20 border-slate-200 text-slate-100',
    textClass: 'text-slate-100',
    baseDeltaSec: 0.68,
    degPerLapBase: 2.05,
    cliffThreshold: 18,
    optimalTempMin: 85,
    optimalTempMax: 104,
    idealWaterMin: 0,
    idealWaterMax: 14,
    isWet: false,
  },
  INTER: {
    id: 'INTER',
    label: 'Intermédiaire',
    short: 'I',
    color: '#22C55E',
    bgClass: 'bg-emerald-500/20 border-emerald-500 text-emerald-400',
    textClass: 'text-emerald-400',
    baseDeltaSec: 3.2,
    degPerLapBase: 3.4,
    cliffThreshold: 20,
    optimalTempMin: 75,
    optimalTempMax: 95,
    idealWaterMin: 15,
    idealWaterMax: 65,
    isWet: true,
  },
  WET: {
    id: 'WET',
    label: 'Full Wet',
    short: 'W',
    color: '#3B82F6',
    bgClass: 'bg-blue-500/20 border-blue-500 text-blue-400',
    textClass: 'text-blue-400',
    baseDeltaSec: 6.1,
    degPerLapBase: 2.4,
    cliffThreshold: 18,
    optimalTempMin: 68,
    optimalTempMax: 88,
    idealWaterMin: 55,
    idealWaterMax: 100,
    isWet: true,
  },
};

export const WEATHER_LABELS: Record<WeatherCondition, { label: string; icon: string; color: string }> = {
  DRY: { label: 'Sec / Ensoleillé', icon: '☀️', color: 'text-amber-300' },
  CLOUDY: { label: 'Couvert / Menacant', icon: '⛅', color: 'text-slate-300' },
  LIGHT_RAIN: { label: 'Pluie légère', icon: '🌧️', color: 'text-emerald-400' },
  HEAVY_RAIN: { label: 'Pluie battante', icon: '⛈️', color: 'text-blue-400' },
};

export const DEPARTMENT_INFO: Record<
  CarDepartment,
  { label: string; short: string; desc: string; baseCost: number; baseWeeks: number; wtHours: number }
> = {
  aeroLow: {
    label: 'Aéro Basse Vitesse',
    short: 'Aéro Lente',
    desc: 'Appui mécanique/aéro en virages lents, chicanes et circuits urbains (Monaco, Singapour).',
    baseCost: 4.2,
    baseWeeks: 2,
    wtHours: 14,
  },
  aeroHigh: {
    label: 'Aéro Haute Vitesse',
    short: 'Aéro Rapide',
    desc: 'Stabilité et appui dans les courbes rapides (Silverstone, Suzuka, Spa).',
    baseCost: 4.8,
    baseWeeks: 2,
    wtHours: 16,
  },
  dragEfficiency: {
    label: 'Efficacité Traînée',
    short: 'V. Pointe',
    desc: 'Réduction de la traînée aéro et vitesse max en ligne droite / DRS (Monza, Jeddah).',
    baseCost: 3.9,
    baseWeeks: 2,
    wtHours: 12,
  },
  chassis: {
    label: 'Châssis & Pneus',
    short: 'Châssis',
    desc: 'Équilibre mécanique, gestion thermique et réduction de la dégradation des gommes.',
    baseCost: 4.5,
    baseWeeks: 3,
    wtHours: 10,
  },
  powerUnit: {
    label: 'Unité de Puissance',
    short: 'Moteur PU',
    desc: 'Puissance thermique, déploiement électrique ERS et motricité en sortie de virage.',
    baseCost: 5.5,
    baseWeeks: 3,
    wtHours: 8,
  },
  reliability: {
    label: 'Fiabilité & Refroid.',
    short: 'Fiabilité',
    desc: 'Réduit le risque de panne mécanique (DNF) et autorise des modes moteur agressifs.',
    baseCost: 2.8,
    baseWeeks: 1,
    wtHours: 6,
  },
};

export const DRIVER_STAT_LABELS: Record<keyof DriverStats, { label: string; short: string; desc: string }> = {
  pace: { label: 'Rythme Course', short: 'PAC', desc: 'Vitesse brute en relais de course.' },
  qualiPace: { label: 'Tour Chrono', short: 'QUA', desc: 'Capacité à extraire 100% sur un tour de qualif.' },
  racecraft: { label: 'Racecraft', short: 'RAC', desc: 'Dépassements tardifs, défense et duels.' },
  tireManagement: { label: 'Gestion Pneus', short: 'TIR', desc: 'Allonge la fenêtre de vie des pneumatiques.' },
  consistency: { label: 'Régularité', short: 'CON', desc: 'Évite les blocages de roue et baisse la variance.' },
  wetSkill: { label: 'Maîtrise Pluie', short: 'WET', desc: 'Rythme et contrôle sur piste humide ou détrempée.' },
  awareness: { label: 'Vision & Départ', short: 'AWA', desc: 'Envolée au départ, trafic et évitement d’incidents.' },
  experience: { label: 'Expérience', short: 'EXP', desc: 'Feedback technique en Essais et gestion de la pression.' },
};

export const ARCHETYPE_PRESETS: Record<
  DriverArchetype,
  { label: string; tagline: string; stats: DriverStats; potential: number }
> = {
  QUALI_SPEC: {
    label: 'Spécialiste Qualif',
    tagline: 'Explosif sur un tour lancé, redoutable pour arracher la pole.',
    stats: { pace: 77, qualiPace: 85, racecraft: 76, tireManagement: 71, consistency: 74, wetSkill: 74, awareness: 76, experience: 68 },
    potential: 95,
  },
  TIRE_WHISPERER: {
    label: 'Chuchoteur de Pneus',
    tagline: 'Capable de pousser les relais bien au-delà de la fenêtre théorique.',
    stats: { pace: 78, qualiPace: 74, racecraft: 75, tireManagement: 86, consistency: 83, wetSkill: 74, awareness: 77, experience: 72 },
    potential: 94,
  },
  RAIN_MASTER: {
    label: 'Roi de la Pluie',
    tagline: 'Brille dès que le ciel se couvre et dans les conditions piégeuses.',
    stats: { pace: 77, qualiPace: 76, racecraft: 79, tireManagement: 75, consistency: 77, wetSkill: 88, awareness: 80, experience: 70 },
    potential: 95,
  },
  OVERTAKER: {
    label: 'Chasseur / Attaquant',
    tagline: 'Freinages tardifs, agressif en duel et redoutable dans le peloton.',
    stats: { pace: 79, qualiPace: 77, racecraft: 86, tireManagement: 72, consistency: 73, wetSkill: 76, awareness: 82, experience: 69 },
    potential: 96,
  },
  BALANCED: {
    label: 'Prodige Complet',
    tagline: 'Aucun point faible, progression polyvalente pour viser les titres.',
    stats: { pace: 79, qualiPace: 78, racecraft: 78, tireManagement: 78, consistency: 78, wetSkill: 77, awareness: 77, experience: 72 },
    potential: 96,
  },
};

export function formatLapTime(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !isFinite(seconds) || seconds <= 0) {
    return '--:--.---';
  }
  const mins = Math.floor(seconds / 60);
  const secs = seconds - mins * 60;
  const wholeSecs = Math.floor(secs);
  const ms = Math.round((secs - wholeSecs) * 1000);
  if (ms === 1000) {
    return `${mins}:${String(wholeSecs + 1).padStart(2, '0')}.000`;
  }
  return `${mins}:${String(wholeSecs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function formatGap(seconds: number): string {
  if (seconds <= 0.001) return 'LEADER';
  return `+${seconds.toFixed(3)}s`;
}

export function formatMoney(millions: number): string {
  const sign = millions < 0 ? '-' : '';
  return `${sign}$${Math.abs(millions).toFixed(1)}M`;
}

export function getDriverOverall(stats: DriverStats): number {
  const weighted =
    stats.pace * 0.24 +
    stats.qualiPace * 0.16 +
    stats.racecraft * 0.14 +
    stats.tireManagement * 0.14 +
    stats.consistency * 0.12 +
    stats.wetSkill * 0.08 +
    stats.awareness * 0.07 +
    stats.experience * 0.05;
  return Math.round(weighted);
}

export function getCarOverall(car: {
  aeroLow: number;
  aeroHigh: number;
  dragEfficiency: number;
  chassis: number;
  powerUnit: number;
  reliability: number;
}): number {
  return Math.round(
    car.aeroLow * 0.2 +
      car.aeroHigh * 0.22 +
      car.dragEfficiency * 0.16 +
      car.chassis * 0.17 +
      car.powerUnit * 0.17 +
      car.reliability * 0.08
  );
}
