import {
  Circuit,
  CircuitRecord,
  Driver,
  PowerUnitPool,
  SeriesCategory,
  Team,
  TireAllocation,
} from '../types/f1';
import { CIRCUITS } from './circuits';

export const SPRINT_POINTS = [8, 7, 6, 5, 4, 3, 2, 1];

export const PU_QUOTAS = {
  ice: 4,
  ers: 2,
  gearbox: 4,
};

export function createFreshPuPool(): PowerUnitPool {
  return {
    iceWear: 4,
    ersWear: 3,
    gearboxWear: 4,
    iceUsed: 1,
    ersUsed: 1,
    gearboxUsed: 1,
    pendingGridPenalty: 0,
  };
}

export function createWeekendTireAllocation(isSprint: boolean): TireAllocation {
  // Authentic FIA allocation: 13 dry sets normal weekend (8S/3M/2H), 12 dry sets Sprint (6S/4M/2H)
  return isSprint
    ? { SOFT: 6, MEDIUM: 4, HARD: 2, INTER: 4, WET: 3 }
    : { SOFT: 8, MEDIUM: 3, HARD: 2, INTER: 4, WET: 3 };
}

export const F1_SEASON_PRESETS: Record<10 | 16 | 24, string[]> = {
  10: ['bahrain', 'melbourne', 'suzuka', 'monaco', 'austria', 'silverstone', 'spa', 'monza', 'interlagos', 'abudhabi'],
  16: [
    'bahrain', 'jeddah', 'melbourne', 'suzuka', 'shanghai', 'miami', 'monaco', 'canada',
    'austria', 'silverstone', 'spa', 'monza', 'singapore', 'cota', 'interlagos', 'abudhabi',
  ],
  24: [
    'melbourne', 'shanghai', 'suzuka', 'bahrain', 'jeddah', 'miami', 'imola', 'monaco',
    'barcelona', 'canada', 'austria', 'silverstone', 'spa', 'hungary', 'zandvoort', 'monza',
    'baku', 'singapore', 'cota', 'mexico', 'interlagos', 'lasvegas', 'qatar', 'abudhabi',
  ],
};

export const CATEGORY_CALENDARS: Record<SeriesCategory, string[]> = {
  F3: ['bahrain', 'melbourne', 'monaco', 'austria', 'silverstone', 'monza'],
  F2: ['bahrain', 'jeddah', 'melbourne', 'monaco', 'austria', 'silverstone', 'spa', 'abudhabi'],
  F1: F1_SEASON_PRESETS[24],
};

export const CATEGORY_META: Record<
  SeriesCategory,
  {
    name: string;
    shortName: string;
    lapPaceOffsetSec: number;
    lapCountScale: number;
    badgeColor: string;
    description: string;
  }
> = {
  F3: {
    name: 'FIA Formula 3 Championship',
    shortName: 'F3',
    lapPaceOffsetSec: 17.5,
    lapCountScale: 0.42,
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    description: '6 manches sprint, monoplaces Dallara F3 identiques — prouve ton talent brut pour monter en F2.',
  },
  F2: {
    name: 'FIA Formula 2 Championship',
    shortName: 'F2',
    lapPaceOffsetSec: 10.2,
    lapCountScale: 0.58,
    badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    description: '8 manches intenses, antichambre de la F1 — vise le Top 4 pour décrocher ton baquet en Formule 1.',
  },
  F1: {
    name: 'FIA Formula 1 World Championship',
    shortName: 'F1',
    lapPaceOffsetSec: 0,
    lapCountScale: 1.0,
    badgeColor: 'bg-[#E10600]/20 text-[#FF4D4D] border-[#E10600]/40',
    description: '16 Grands Prix (dont 6 Sprint), sommet absolu de la technologie, de la R&D et de la stratégie.',
  },
};

export function getScaledCircuitForCategory(circuit: Circuit, category: SeriesCategory, roundNumber: number): Circuit {
  const meta = CATEGORY_META[category];
  if (category === 'F1') return { ...circuit, round: roundNumber };
  return {
    ...circuit,
    round: roundNumber,
    laps: Math.max(18, Math.round(circuit.laps * meta.lapCountScale)),
    baseLapSec: +(circuit.baseLapSec + meta.lapPaceOffsetSec).toFixed(2),
    hasSprint: false, // Feeder categories keep clean Feature races
  };
}

export interface EngineSupplierOption {
  id: string;
  name: string;
  powerUnit: number;
  reliability: number;
  annualFee: number; // $M
  tagline: string;
}

export const MY_TEAM_ENGINE_SUPPLIERS: EngineSupplierOption[] = [
  { id: 'Mercedes', name: 'Mercedes-AMG HPP', powerUnit: 96, reliability: 95, annualFee: 14.0, tagline: 'Champion F1 2026 : référence absolue puissance & fiabilité.' },
  { id: 'Ferrari', name: 'Scuderia Ferrari PU', powerUnit: 93, reliability: 91, annualFee: 12.2, tagline: 'Vice-champion 2026 : motricité & déploiement ERS explosifs.' },
  { id: 'RBPT Ford', name: 'Red Bull Ford Powertrains', powerUnit: 91, reliability: 90, annualFee: 11.2, tagline: 'Bloc incisif P3/P5 2026 à fort couple électrique.' },
  { id: 'Audi', name: 'Audi Formula Powertrain', powerUnit: 85, reliability: 86, annualFee: 8.5, tagline: 'Économique & fiable pour investir un maximum dans votre aéro.' },
  { id: 'Honda', name: 'Honda Racing HRC', powerUnit: 83, reliability: 82, annualFee: 7.8, tagline: 'En reconstruction après 2026 — tarif très accessible.' },
];

export interface HistoricalF1Record {
  id: string;
  category: 'PILOTE' | 'SAISON' | 'CONSTRUCTEUR';
  title: string;
  holder: string;
  value: number;
  unit: string;
  yearNote: string;
}

export const HISTORICAL_F1_RECORDS: HistoricalF1Record[] = [
  { id: 'rec-titles', category: 'PILOTE', title: 'Titres Mondiaux Pilotes', holder: 'M. Schumacher & L. Hamilton', value: 7, unit: 'titres', yearNote: '1994-2004 / 2008-2020' },
  { id: 'rec-wins', category: 'PILOTE', title: 'Victoires en Grand Prix', holder: 'Lewis Hamilton', value: 105, unit: 'victoires', yearNote: 'Record historique' },
  { id: 'rec-poles', category: 'PILOTE', title: 'Pole Positions', holder: 'Lewis Hamilton', value: 104, unit: 'poles', yearNote: 'Record historique' },
  { id: 'rec-podiums', category: 'PILOTE', title: 'Podiums en Carrière', holder: 'Lewis Hamilton', value: 202, unit: 'podiums', yearNote: 'Record historique' },
  { id: 'rec-season-wins', category: 'SAISON', title: 'Victoires sur une Saison', holder: 'Max Verstappen', value: 19, unit: 'victoires', yearNote: 'Saison 2023 (Red Bull)' },
  { id: 'rec-season-pts', category: 'SAISON', title: 'Points sur une Saison', holder: 'Max Verstappen', value: 575, unit: 'pts', yearNote: 'Saison 2023 (Red Bull)' },
  { id: 'rec-wcc', category: 'CONSTRUCTEUR', title: 'Titres Constructeurs', holder: 'Scuderia Ferrari', value: 16, unit: 'titres', yearNote: 'Depuis 1950' },
  { id: 'rec-team-wins', category: 'CONSTRUCTEUR', title: 'Victoires Constructeur', holder: 'Scuderia Ferrari', value: 248, unit: 'victoires', yearNote: 'Record historique' },
];

export function createInitialCircuitRecords(): Record<string, CircuitRecord> {
  // Real official FIA Formula 1 Race Lap Records!
  const official: Record<string, { lapTime: number; driver: string; team: string; year: number }> = {
    bahrain: { lapTime: 91.447, driver: 'P. de la Rosa', team: 'McLaren', year: 2005 },
    jeddah: { lapTime: 90.734, driver: 'L. Hamilton', team: 'Mercedes', year: 2021 },
    melbourne: { lapTime: 79.813, driver: 'C. Leclerc', team: 'Ferrari', year: 2024 },
    suzuka: { lapTime: 90.965, driver: 'K. Antonelli', team: 'Mercedes', year: 2025 },
    shanghai: { lapTime: 92.238, driver: 'M. Schumacher', team: 'Ferrari', year: 2004 },
    miami: { lapTime: 89.708, driver: 'M. Verstappen', team: 'Red Bull', year: 2023 },
    monaco: { lapTime: 72.909, driver: 'L. Hamilton', team: 'Mercedes', year: 2021 },
    canada: { lapTime: 73.078, driver: 'V. Bottas', team: 'Mercedes', year: 2019 },
    austria: { lapTime: 65.619, driver: 'C. Sainz', team: 'Ferrari', year: 2020 },
    silverstone: { lapTime: 87.097, driver: 'M. Verstappen', team: 'Red Bull', year: 2020 },
    spa: { lapTime: 104.701, driver: 'S. Pérez', team: 'Red Bull', year: 2024 },
    monza: { lapTime: 80.901, driver: 'L. Norris', team: 'McLaren', year: 2025 },
    singapore: { lapTime: 93.808, driver: 'L. Hamilton', team: 'Mercedes', year: 2025 },
    cota: { lapTime: 96.169, driver: 'C. Leclerc', team: 'Ferrari', year: 2019 },
    interlagos: { lapTime: 70.540, driver: 'V. Bottas', team: 'Mercedes', year: 2018 },
    abudhabi: { lapTime: 85.637, driver: 'K. Magnussen', team: 'Haas', year: 2024 },
    imola: { lapTime: 75.484, driver: 'L. Hamilton', team: 'Mercedes', year: 2020 },
    barcelona: { lapTime: 76.330, driver: 'M. Verstappen', team: 'Red Bull', year: 2023 },
    hungary: { lapTime: 76.627, driver: 'L. Hamilton', team: 'Mercedes', year: 2020 },
    zandvoort: { lapTime: 71.097, driver: 'L. Hamilton', team: 'Mercedes', year: 2021 },
    baku: { lapTime: 103.009, driver: 'C. Leclerc', team: 'Ferrari', year: 2019 },
    mexico: { lapTime: 77.774, driver: 'V. Bottas', team: 'Mercedes', year: 2021 },
    lasvegas: { lapTime: 94.876, driver: 'L. Norris', team: 'McLaren', year: 2024 },
    qatar: { lapTime: 82.384, driver: 'L. Norris', team: 'McLaren', year: 2024 },
  };

  const map: Record<string, CircuitRecord> = {};
  for (const c of CIRCUITS) {
    const ref = official[c.id] ?? { lapTime: +(c.baseLapSec - 0.9).toFixed(3), driver: 'M. Verstappen', team: 'Red Bull', year: 2024 };
    map[c.id] = {
      circuitId: c.id,
      lapTime: ref.lapTime,
      driverName: ref.driver,
      teamName: ref.team,
      season: ref.year,
      category: 'F1',
    };
  }
  return map;
}

export function createFeederTeamsAndDrivers(category: 'F2' | 'F3'): { teams: Team[]; drivers: Driver[] } {
  const isF2 = category === 'F2';
  const baseCar = isF2 ? 82 : 76;

  const teamDefs = [
    { id: `${category.toLowerCase()}-prema`, name: `PREMA Racing ${category}`, shortName: 'PREMA', color: '#E11D48', sec: '#FFFFFF', country: 'Italie', flag: '🇮🇹', bonus: 2 },
    { id: `${category.toLowerCase()}-art`, name: `ART Grand Prix ${category}`, shortName: 'ART GP', color: '#38BDF8', sec: '#0F172A', country: 'France', flag: '🇫🇷', bonus: 1.5 },
    { id: `${category.toLowerCase()}-invicta`, name: `Invicta Racing ${category}`, shortName: 'Invicta', color: '#FACC15', sec: '#111827', country: 'Royaume-Uni', flag: '🇬🇧', bonus: 2 },
    { id: `${category.toLowerCase()}-campos`, name: `Campos Racing ${category}`, shortName: 'Campos', color: '#F97316', sec: '#1E293B', country: 'Espagne', flag: '🇪🇸', bonus: 1 },
    { id: `${category.toLowerCase()}-hitech`, name: `Hitech Pulse-Eight`, shortName: 'Hitech', color: '#CBD5E1', sec: '#334155', country: 'Royaume-Uni', flag: '🇬🇧', bonus: 1 },
    { id: `${category.toLowerCase()}-dams`, name: `DAMS Lucas Oil`, shortName: 'DAMS', color: '#60A5FA', sec: '#1E3A8A', country: 'France', flag: '🇫🇷', bonus: 0.5 },
    { id: `${category.toLowerCase()}-mp`, name: `MP Motorsport`, shortName: 'MP Motor.', color: '#FB923C', sec: '#000000', country: 'Pays-Bas', flag: '🇳🇱', bonus: 0.5 },
    { id: `${category.toLowerCase()}-trident`, name: `Trident Motorsport`, shortName: 'Trident', color: '#2563EB', sec: '#EF4444', country: 'Italie', flag: '🇮🇹', bonus: 0 },
  ];

  const teams: Team[] = teamDefs.map((td) => ({
    id: td.id,
    name: td.name,
    shortName: td.shortName,
    color: td.color,
    secondaryColor: td.sec,
    engineSupplier: isF2 ? 'Mecachrome V6T' : 'Mecachrome V6',
    country: td.country,
    flag: td.flag,
    car: {
      aeroLow: baseCar + td.bonus,
      aeroHigh: baseCar + td.bonus,
      dragEfficiency: baseCar + td.bonus * 0.8,
      chassis: baseCar + td.bonus,
      powerUnit: baseCar + 1,
      reliability: 88,
    },
    budget: isF2 ? 8.0 : 3.0,
    costCapUsed: 0,
    costCapLimit: 20,
    windTunnelHours: 0,
    facilities: { factory: 3, windTunnel: 2, simulator: 3 },
    staff: {
      technicalDirector: { name: `Ingénieur ${td.shortName}`, rating: 80, salary: 0.6 },
      headOfAero: { name: `Chef Piste ${td.shortName}`, rating: 78, salary: 0.5 },
      chiefStrategist: { name: `Stratège ${td.shortName}`, rating: 79, salary: 0.4 },
      pitCrewRating: 82,
    },
    sponsors: [],
    activeUpgrades: [],
    completedUpgrades: [],
    objective: { label: isF2 ? 'Top 3 Formule 2' : 'Top 3 Formule 3', targetConstructorPos: 3 },
    boardConfidence: 80,
  }));

  const rosterData = isF2
    ? [
        ['Victor', 'Martins', 'MAR', 1, 'France', '🇫🇷', 24, 81, 89],
        ['Leonardo', 'Fornaroli', 'FOR', 2, 'Italie', '🇮🇹', 21, 80, 91],
        ['Alex', 'Dunne', 'DUN', 3, 'Irlande', '🇮🇪', 20, 79, 92],
        ['Luke', 'Browning', 'BRO', 4, 'Royaume-Uni', '🇬🇧', 23, 79, 88],
        ['Gabriele', 'Minì', 'MIN', 5, 'Italie', '🇮🇹', 21, 79, 90],
        ['Jak', 'Crawford', 'CRA', 6, 'États-Unis', '🇺🇸', 21, 78, 88],
        ['Pepe', 'Martí', 'MRT', 7, 'Espagne', '🇪🇸', 21, 78, 89],
        ['Dino', 'Beganovic', 'BEG', 8, 'Suède', '🇸🇪', 22, 78, 89],
        ['Richard', 'Verschoor', 'VER', 9, 'Pays-Bas', '🇳🇱', 25, 78, 84],
        ['Ritomo', 'Miyata', 'MIY', 10, 'Japon', '🇯🇵', 26, 77, 85],
        ['Kush', 'Maini', 'MAI', 11, 'Inde', '🇮🇳', 25, 76, 84],
        ['Oliver', 'Goethe', 'GOE', 12, 'Allemagne', '🇩🇪', 21, 76, 87],
        ['Sebastian', 'Montoya', 'MON', 14, 'Colombie', '🇨🇴', 21, 75, 86],
        ['Roman', 'Stanek', 'STA', 15, 'Tchéquie', '🇨🇿', 22, 75, 84],
        ['Rafael', 'Villagómez', 'VIL', 16, 'Mexique', '🇲🇽', 24, 73, 81],
        ['Joshua', 'Dürksen', 'DUR', 17, 'Paraguay', '🇵🇾', 22, 76, 86],
      ]
    : [
        ['Rafael', 'Câmara', 'CAM', 1, 'Brésil', '🇧🇷', 20, 73, 92],
        ['Nikola', 'Tsolov', 'TSO', 2, 'Bulgarie', '🇧🇬', 19, 72, 90],
        ['Tim', 'Tramnitz', 'TRA', 3, 'Allemagne', '🇩🇪', 21, 72, 88],
        ['Martinius', 'Stenshorne', 'STE', 4, 'Norvège', '🇳🇴', 20, 71, 89],
        ['Tuukka', 'Taponen', 'TAP', 5, 'Finlande', '🇫🇮', 19, 72, 91],
        ['Ugo', 'Ugochukwu', 'UGO', 6, 'États-Unis', '🇺🇸', 19, 71, 90],
        ['Noah', 'Strømsted', 'STR', 7, 'Danemark', '🇩🇰', 18, 70, 89],
        ['Alessandro', 'Giusti', 'GIU', 8, 'France', '🇫🇷', 19, 71, 88],
        ['Mari', 'Boya', 'BOY', 9, 'Espagne', '🇪🇸', 21, 70, 85],
        ['Callum', 'Voisin', 'VOI', 10, 'Royaume-Uni', '🇬🇧', 20, 70, 86],
        ['Charlie', 'Wurz', 'WUR', 11, 'Autriche', '🇦🇹', 20, 69, 85],
        ['Noel', 'León', 'LEO', 12, 'Mexique', '🇲🇽', 21, 70, 86],
        ['Théophile', 'Naël', 'NAE', 14, 'France', '🇫🇷', 19, 70, 88],
        ['Laurens', 'van Hoepen', 'VHO', 15, 'Pays-Bas', '🇳🇱', 20, 69, 85],
        ['Tasanapol', 'Inthraphuvasak', 'INT', 16, 'Thaïlande', '🇹🇭', 20, 68, 83],
        ['Santiago', 'Ramos', 'RAM', 17, 'Mexique', '🇲🇽', 22, 68, 83],
      ];

  const emptyStats = { races: 0, wins: 0, podiums: 0, poles: 0, fastestLaps: 0, points: 0, dnfs: 0, bestFinish: 20, sprintWins: 0, titles: 0 };

  const drivers: Driver[] = rosterData.map((r, idx) => {
    const team = teams[Math.floor(idx / 2)];
    const seat: 1 | 2 = idx % 2 === 0 ? 1 : 2;
    const base = Number(r[7]);
    return {
      id: `${category.toLowerCase()}-drv-${idx}`,
      firstName: String(r[0]),
      lastName: String(r[1]),
      code: String(r[2]),
      number: Number(r[3]),
      nationality: String(r[4]),
      flag: String(r[5]),
      age: Number(r[6]),
      teamId: team.id,
      seat,
      potential: Number(r[8]),
      salary: isF2 ? 0.4 : 0.1,
      contractYears: 1,
      morale: 84,
      reputation: isF2 ? 64 : 52,
      stats: {
        pace: base,
        qualiPace: base + (idx % 3 - 1),
        racecraft: base + ((idx + 1) % 3 - 1),
        tireManagement: base - 1,
        consistency: base - 2,
        wetSkill: base,
        awareness: base - 1,
        experience: isF2 ? 66 : 56,
      },
      careerStats: { ...emptyStats },
      puPool: createFreshPuPool(),
    };
  });

  return { teams, drivers };
}
