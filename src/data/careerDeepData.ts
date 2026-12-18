import {
  DriverAgentOption,
  DriverTraitId,
  EngineSupplierOption,
  FiaCommissionVote,
  ScoutedProspect,
  StaffMarketCandidate,
} from '../types/f1';

export interface DriverTraitMeta {
  id: DriverTraitId;
  name: string;
  icon: string;
  unlockCondition: string;
  bonusLabel: string;
}

export const DRIVER_TRAITS: DriverTraitMeta[] = [
  {
    id: 'RAIN_MASTER',
    name: 'Roi de la Pluie',
    icon: '🌧️',
    unlockCondition: 'Terminer Top 5 sous la pluie OU atteindre Maîtrise Pluie ≥ 86',
    bonusLabel: '-0.28s/tour sur piste humide (INTER / WET)',
  },
  {
    id: 'TIRE_WHISPERER',
    name: 'Chuchoteur de Pirelli',
    icon: '🛞',
    unlockCondition: 'Atteindre Gestion Pneus ≥ 85 OU 2 courses sans graining',
    bonusLabel: '-10% dégradation thermique des pneus en course',
  },
  {
    id: 'MR_SATURDAY',
    name: 'Mr. Saturday (Roi Qualifs)',
    icon: '⚡',
    unlockCondition: 'Signer 1 Pole Position OU atteindre Tour Chrono ≥ 86',
    bonusLabel: '-0.14s garanti sur les tours rapides Q1–Q3',
  },
  {
    id: 'LATE_BRAKER',
    name: 'Démon des Freinages Tardifs',
    icon: '🔥',
    unlockCondition: 'Réaliser 4+ dépassements sur un GP OU Duel ≥ 86',
    bonusLabel: '+20% chances de réussite sur les dépassements & Duels Flash',
  },
  {
    id: 'SC_ICE',
    name: 'Sang-Froid Safety Car',
    icon: '🧊',
    unlockCondition: 'Terminer sur le Podium d’un GP avec Safety Car',
    bonusLabel: 'Relances chirurgicales + zéro graining sur pneus froids',
  },
];

export const PERSONAL_AGENTS: DriverAgentOption[] = [
  {
    id: 'agent-rookie',
    name: 'Camille Laurent (Agence Paddock)',
    tier: 'ROOKIE',
    signCost: 0.4,
    description: 'Jeune agente dynamique idéale pour préparer tes premières approches en F2/F1.',
    perks: 'Sondages écuries (+45% succès) • Fuites presse salaire (+4 Hype)',
    probeSuccessBonus: 0.45,
  },
  {
    id: 'agent-pro',
    name: 'Marco Bellini Management',
    tier: 'PRO',
    signCost: 1.4,
    description: 'Très connecté à Maranello, Woking et Silverstone : ouvre les portes du milieu/haut de grille.',
    perks: 'Sondages top teams (+70% succès) • +15% salaire sur les offres provoquées',
    probeSuccessBonus: 0.7,
  },
  {
    id: 'agent-super',
    name: 'Nicolas Vasseur-Todt (Super-Agent)',
    tier: 'SUPER',
    signCost: 3.2,
    description: 'Le faiseur de rois du paddock. Négocie directement avec les PDG de Ferrari, Mercedes, McLaren et Red Bull.',
    perks: 'Sondages top teams (95% succès !) • +25% salaire • Garantit statut #1 ou Égalité',
    probeSuccessBonus: 0.95,
  },
];

export function createInitialStaffMarket(): StaffMarketCandidate[] {
  return [
    {
      id: 'st-newey-like',
      name: 'Adrian Vance (Légende Aéro)',
      role: 'technicalDirector',
      roleLabel: 'Directeur Technique',
      rating: 97,
      salary: 6.5,
      buyoutFee: 5.5,
      gardeningRounds: 3,
      originTeam: 'Consultant Libre',
    },
    {
      id: 'st-td-2',
      name: 'Enrico Cardile-Pro',
      role: 'technicalDirector',
      roleLabel: 'Directeur Technique',
      rating: 91,
      salary: 4.2,
      buyoutFee: 3.2,
      gardeningRounds: 2,
      originTeam: 'Paddock Rival',
    },
    {
      id: 'st-aero-1',
      name: 'Dan Fallows-Lab',
      role: 'headOfAero',
      roleLabel: 'Chef Aérodynamique',
      rating: 93,
      salary: 3.8,
      buyoutFee: 3.4,
      gardeningRounds: 2,
      originTeam: 'Écurie Top 4',
    },
    {
      id: 'st-aero-2',
      name: 'Sophie Mercier (CFD)',
      role: 'headOfAero',
      roleLabel: 'Chef Aérodynamique',
      rating: 88,
      salary: 2.5,
      buyoutFee: 1.8,
      gardeningRounds: 1,
      originTeam: 'Agent Libre',
    },
    {
      id: 'st-strat-1',
      name: 'Hannah Schmitz-Apex',
      role: 'chiefStrategist',
      roleLabel: 'Stratège en Chef',
      rating: 96,
      salary: 2.9,
      buyoutFee: 2.6,
      gardeningRounds: 2,
      originTeam: 'Paddock Rival',
    },
    {
      id: 'st-eng-1',
      name: 'Riccardo Adami-Pro',
      role: 'raceEngineer',
      roleLabel: 'Ingénieur de Course',
      rating: 94,
      salary: 1.9,
      buyoutFee: 1.6,
      gardeningRounds: 1,
      originTeam: 'Maranello',
    },
    {
      id: 'st-eng-2',
      name: 'Hugh Bird-Telemetry',
      role: 'raceEngineer',
      roleLabel: 'Ingénieur de Course',
      rating: 91,
      salary: 1.5,
      buyoutFee: 1.2,
      gardeningRounds: 1,
      originTeam: 'Milton Keynes',
    },
  ];
}

export function createInitialScoutedProspects(): ScoutedProspect[] {
  return [
    {
      id: 'sc-1',
      name: 'Théo Vasseur',
      flag: '🇫🇷',
      age: 17,
      series: 'F3',
      currentOvr: 70,
      truePotential: 92,
      scoutedLevel: 0,
      signingCost: 1.4,
    },
    {
      id: 'sc-2',
      name: 'Rafael Câmara-Jr',
      flag: '🇧🇷',
      age: 18,
      series: 'F3',
      currentOvr: 73,
      truePotential: 94,
      scoutedLevel: 0,
      signingCost: 1.8,
    },
    {
      id: 'sc-3',
      name: 'Keiichi Sato',
      flag: '🇯🇵',
      age: 19,
      series: 'F2',
      currentOvr: 76,
      truePotential: 89,
      scoutedLevel: 0,
      signingCost: 2.1,
    },
    {
      id: 'sc-4',
      name: 'Lukas Lindqvist',
      flag: '🇸🇪',
      age: 18,
      series: 'F3',
      currentOvr: 71,
      truePotential: 91,
      scoutedLevel: 0,
      signingCost: 1.5,
    },
    {
      id: 'sc-5',
      name: 'Elena Morales',
      flag: '🇪🇸',
      age: 19,
      series: 'F2',
      currentOvr: 75,
      truePotential: 93,
      scoutedLevel: 0,
      signingCost: 2.3,
    },
  ];
}

export const ENGINE_SUPPLIER_OPTIONS: EngineSupplierOption[] = [
  {
    id: 'Mercedes',
    label: 'Mercedes-AMG HPP',
    powerUnit: 96,
    reliability: 95,
    annualFee: 14.0,
    description: 'Moteur champion du monde 2026 : référence absolue en puissance hybride et fiabilité.',
  },
  {
    id: 'Ferrari',
    label: 'Scuderia Ferrari Powertrain',
    powerUnit: 93,
    reliability: 91,
    annualFee: 12.2,
    description: 'Motricité explosive en sortie de virage et excellente intégration châssis (P2 2026).',
  },
  {
    id: 'RBPT Ford',
    label: 'Red Bull Powertrains — Ford',
    powerUnit: 91,
    reliability: 90,
    annualFee: 11.2,
    description: 'Déploiement batterie agressif et haute vitesse de pointe, solide sur Red Bull et Racing Bulls.',
  },
  {
    id: 'Audi',
    label: 'Audi Formula Powertrain',
    powerUnit: 85,
    reliability: 86,
    annualFee: 8.5,
    description: 'Contrat économique avec soutien usine et bonne progression sur la nouvelle réglementation.',
  },
  {
    id: 'Honda',
    label: 'Honda HRC Power',
    powerUnit: 83,
    reliability: 82,
    annualFee: 7.8,
    description: 'Bloc compact en pleine phase de reconstruction après une saison 2026 compliquée.',
  },
];

export function createFiaCommissionVote(season: number, round: number): FiaCommissionVote {
  const presets: Omit<FiaCommissionVote, 'id' | 'season' | 'round'>[] = [
    {
      title: 'Réforme du Barème des Points F1 (Commission FIA)',
      description:
        'Les écuries du milieu de grille proposent d’élargir les points au Top 12 ou de doubler la prime du Meilleur Tour en course.',
      options: [
        {
          id: 'fia-top12',
          label: 'Étendre les points au Top 12 (P11 = 2 pts, P12 = 1 pt)',
          ruleKey: 'POINTS_TOP12',
          summary: 'Favorise la régularité et les écuries du milieu de grille !',
        },
        {
          id: 'fia-fl2',
          label: 'Meilleur Tour = +2 pts Bonus',
          ruleKey: 'FL_2PTS',
          summary: 'Récompense les arrêts tardifs en Soft et la vitesse pure !',
        },
        {
          id: 'fia-keep-pts',
          label: 'Maintenir le barème historique Top 10',
          ruleKey: 'STATUS_QUO',
          summary: 'Aucun changement + +4 Confiance Conseil FIA.',
        },
      ],
    },
    {
      title: 'Plafond Budgétaire Cost Cap & Développement Moteur',
      description:
        'Avec l’inflation des voyages et des évolutions 2026, la FIA soumet au vote un ajustement du Cost Cap pour les équipes.',
      options: [
        {
          id: 'fia-cap-up',
          label: 'Relever le Cost Cap à $145M (+$10M marge R&D !)',
          ruleKey: 'COST_CAP_PLUS',
          summary: 'Permet de financer plus d’évolutions et de pièces de rechange !',
        },
        {
          id: 'fia-eng-freeze',
          label: 'Gel Moteur & Fiabilité (+2 Fiabilité grille)',
          ruleKey: 'ENGINE_FREEZE',
          summary: 'Réduit les casses moteur et stabilise la hiérarchie PU.',
        },
        {
          id: 'fia-keep-cap',
          label: 'Conserver le Cost Cap strict à $135M',
          ruleKey: 'STATUS_QUO',
          summary: 'Protège l’équilibre financier + +5 Satisfaction Sponsors.',
        },
      ],
    },
  ];

  const pick = presets[(season + round) % presets.length];
  return {
    ...pick,
    id: `fia-vote-${season}-${round}-${Date.now()}`,
    season,
    round,
  };
}
