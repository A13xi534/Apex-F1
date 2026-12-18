import {
  DriverHobbyId,
  DriverPetId,
  DriverRelationshipStatus,
  DriverResidenceCity,
  DriverStyleId,
  InvestmentAsset,
  LifestyleItem,
} from '../types/f1';

export const LIFESTYLE_ITEMS: LifestyleItem[] = [
  // === PERFORMANCE & ENTOURAGE (Gameplay Impact!) ===
  {
    id: 'perf-physio',
    name: 'Préparateur Physique & Coach Mental',
    category: 'PERFORMANCE',
    icon: '🏋️',
    cost: 0.45,
    upkeepPerRace: 0.02,
    prestige: 8,
    description:
      'Suivi biométrique 24/7, entraînement cou/G-force et préparation mentale avant chaque départ.',
    perksSummary: '+1 Régularité (Pilote) • +55 XP / GP • +3 Confiance Écurie',
    immediateEffects: {
      teamTrust: 3,
      driverStat: 'consistency',
      driverStatDelta: 1,
    },
    perRaceEffects: {
      xpBonus: 55,
    },
  },
  {
    id: 'perf-simrig',
    name: 'Simulateur Domestique Pro Direct-Drive',
    category: 'PERFORMANCE',
    icon: '🎮',
    cost: 0.65,
    upkeepPerRace: 0.01,
    prestige: 10,
    description:
      'Châssis carbone avec vérins 6 axes et télémétrie synchronisée avec ton ingénieur de course.',
    perksSummary: '+1 Tour Chrono (Pilote) • +6 Complicité Ingénieur • +2 Ingénieur / GP',
    immediateEffects: {
      engineerRelation: 6,
      driverStat: 'qualiPace',
      driverStatDelta: 1,
    },
    perRaceEffects: {
      xpBonus: 40,
      engineerRelation: 2,
    },
  },
  {
    id: 'perf-cryo',
    name: 'Chef Nutritionniste & Chambre Cryo',
    category: 'PERFORMANCE',
    icon: '❄️',
    cost: 0.55,
    upkeepPerRace: 0.02,
    prestige: 9,
    description:
      'Récupération express entre les Grands Prix back-to-back et gestion anti-décalage horaire.',
    perksSummary: '+1 Gestion Pneus (Pilote) • +45 XP / GP • +3 Hype Médias',
    immediateEffects: {
      fanHype: 3,
      driverStat: 'tireManagement',
      driverStatDelta: 1,
    },
    perRaceEffects: {
      xpBonus: 45,
    },
  },
  {
    id: 'perf-pr-agent',
    name: 'Agent F1 & Attaché de Presse Privé',
    category: 'PERFORMANCE',
    icon: '🎙️',
    cost: 0.9,
    upkeepPerRace: 0.03,
    prestige: 14,
    description:
      'Gère ton image mondiale, prépare tes conférences de presse et négocie avec les grandes marques.',
    perksSummary: '+8 Hype Médias • +8 Sponsors • +3 Réputation • +2 Sponsors / GP',
    immediateEffects: {
      fanHype: 8,
      sponsorRating: 8,
      reputation: 3,
    },
    perRaceEffects: {
      fanHype: 1,
      sponsorRating: 2,
    },
  },
  {
    id: 'perf-analyst',
    name: 'Analyste Data & Vidéo Personnel',
    category: 'PERFORMANCE',
    icon: '📊',
    cost: 0.8,
    upkeepPerRace: 0.02,
    prestige: 11,
    description:
      'Décortique les caméras embarquées et les points de freinage de tous tes rivaux après chaque séance.',
    perksSummary: '+1 Duel / Racecraft (Pilote) • +8 Complicité Ingénieur • +60 XP / GP',
    immediateEffects: {
      engineerRelation: 8,
      driverStat: 'racecraft',
      driverStatDelta: 1,
    },
    perRaceEffects: {
      xpBonus: 60,
      engineerRelation: 1,
    },
  },

  // === LUXE, IMMOBILIER & COLLECTION ===
  {
    id: 'lux-watch',
    name: 'Collection Haute Horlogerie Suisse',
    category: 'LUXURY',
    icon: '⌚',
    cost: 0.35,
    upkeepPerRace: 0,
    prestige: 10,
    description:
      'Trois pièces squelettes en titane et carbone portées sur le podium et en conférence de presse.',
    perksSummary: '+10 Prestige • +5 Hype Médias • +5 Note Sponsors',
    immediateEffects: {
      fanHype: 5,
      sponsorRating: 5,
      reputation: 2,
    },
  },
  {
    id: 'lux-supercar',
    name: 'Supercar Hybride V12 Sur-Mesure',
    category: 'LUXURY',
    icon: '🏎️',
    cost: 1.4,
    upkeepPerRace: 0.02,
    prestige: 18,
    description:
      'Arrivée remarquée dans le paddock chaque jeudi matin. Les photographes adorent ta livrée perso.',
    perksSummary: '+18 Prestige • +9 Hype Fans • +4 Sponsors • +1 Hype / GP',
    immediateEffects: {
      fanHype: 9,
      sponsorRating: 4,
      reputation: 3,
    },
    perRaceEffects: {
      fanHype: 1,
    },
  },
  {
    id: 'lux-monaco-apt',
    name: 'Penthouse à Monaco (Fontvieille)',
    category: 'LUXURY',
    icon: '🏙️',
    cost: 3.8,
    upkeepPerRace: 0.04,
    prestige: 28,
    description:
      'Vue imprenable sur la Méditerranée et la piscine du port : tu rejoins officiellement le club des résidents F1.',
    perksSummary: '+28 Prestige • +8 Hype • +7 Sponsors • +4 Réputation',
    immediateEffects: {
      fanHype: 8,
      sponsorRating: 7,
      reputation: 4,
    },
  },
  {
    id: 'lux-como-villa',
    name: 'Villa Privée au Lac de Côme',
    category: 'LUXURY',
    icon: '🏡',
    cost: 5.5,
    upkeepPerRace: 0.05,
    prestige: 35,
    description:
      'Refuge de sérénité avec ponton privé, salle de sport panoramique et piste de karting dans le jardin.',
    perksSummary: '+35 Prestige • +7 Confiance • +8 Hype • +30 XP / GP',
    immediateEffects: {
      teamTrust: 7,
      fanHype: 8,
      reputation: 4,
    },
    perRaceEffects: {
      xpBonus: 30,
    },
  },
  {
    id: 'lux-yacht',
    name: 'Super-Yacht 42m à Port Hercule',
    category: 'LUXURY',
    icon: '🛥️',
    cost: 9.5,
    upkeepPerRace: 0.11,
    prestige: 52,
    description:
      'Le QG ultime pour recevoir les PDG sponsors et célébrités pendant le Grand Prix de Monaco.',
    perksSummary: '+52 Prestige • +14 Hype • +14 Sponsors • +2 Sponsors / GP',
    immediateEffects: {
      fanHype: 14,
      sponsorRating: 14,
      reputation: 6,
    },
    perRaceEffects: {
      fanHype: 1,
      sponsorRating: 2,
    },
  },
  {
    id: 'lux-jet',
    name: 'Jet Privé Bombardier Long-Courrier',
    category: 'LUXURY',
    icon: '✈️',
    cost: 16.0,
    upkeepPerRace: 0.16,
    prestige: 75,
    description:
      'Voyages directs sans escale entre Melbourne, Tokyo, Miami et Spa : récupération maximale et aura de superstar.',
    perksSummary: '+75 Prestige • +15 Hype • +12 Sponsors • +50 XP / GP',
    immediateEffects: {
      fanHype: 15,
      sponsorRating: 12,
      reputation: 8,
    },
    perRaceEffects: {
      xpBonus: 50,
      fanHype: 2,
    },
  },
  {
    id: 'lux-hypercar',
    name: 'Hypercar V12 Série Limitée (1/12)',
    category: 'LUXURY',
    icon: '🏎️',
    cost: 3.2,
    upkeepPerRace: 0.03,
    prestige: 26,
    description:
      'Pièce de collection ultra-rare garée dans ton garage privé : prend de la valeur et attire tous les regards.',
    perksSummary: '+26 Prestige • +10 Hype • +8 Sponsors',
    immediateEffects: {
      fanHype: 10,
      sponsorRating: 8,
      reputation: 4,
    },
  },
  {
    id: 'lux-chalet',
    name: 'Chalet Privé Ski & Spa à Courchevel',
    category: 'LUXURY',
    icon: '🏔️',
    cost: 4.9,
    upkeepPerRace: 0.04,
    prestige: 34,
    description:
      'Retraite hivernale en altitude avec salle hypoxie pour régénérer ton cardio entre deux continents.',
    perksSummary: '+34 Prestige • +8 Confiance • +1 Endur./Régul. • +35 XP / GP',
    immediateEffects: {
      teamTrust: 8,
      reputation: 3,
      driverStat: 'consistency',
      driverStatDelta: 1,
    },
    perRaceEffects: {
      xpBonus: 35,
    },
  },
  {
    id: 'lux-kart-track',
    name: 'Circuit de Karting Privé sur Ton Domaine',
    category: 'LUXURY',
    icon: '🏁',
    cost: 7.2,
    upkeepPerRace: 0.05,
    prestige: 42,
    description:
      'Ta propre piste privée éclairée pour t’affûter au freinage et inviter tes amis du paddock.',
    perksSummary: '+42 Prestige • +1 Vitesse Course • +8 Harmonie • +50 XP / GP',
    immediateEffects: {
      teammateRelation: 8,
      driverStat: 'pace',
      driverStatDelta: 1,
    },
    perRaceEffects: {
      xpBonus: 50,
    },
  },
  {
    id: 'perf-chef-nutrition',
    name: 'Chef Étoilé & Nutritionniste Biométrique',
    category: 'PERFORMANCE',
    icon: '🥗',
    cost: 0.65,
    upkeepPerRace: 0.025,
    prestige: 12,
    description:
      'Menus sur mesure adaptés aux fuseaux horaires et au stress thermique de chaque Grand Prix.',
    perksSummary: '+12 Prestige • +1 Gestion Pneus • +45 XP / GP • +4 Confiance',
    immediateEffects: {
      teamTrust: 4,
      driverStat: 'tireManagement',
      driverStatDelta: 1,
    },
    perRaceEffects: {
      xpBonus: 45,
    },
  },
  {
    id: 'lux-watch-box',
    name: 'Coffret Haute Horlogerie Suisse (6 Pièces)',
    category: 'LUXURY',
    icon: '⌚',
    cost: 1.4,
    upkeepPerRace: 0.01,
    prestige: 18,
    description:
      'Tourbillons en titane et chronographes vintage photographiés à chaque arrivée dans le paddock.',
    perksSummary: '+18 Prestige • +10 Sponsors • +6 Hype Fans',
    immediateEffects: {
      sponsorRating: 10,
      fanHype: 6,
      reputation: 3,
    },
  },
  {
    id: 'lux-vineyard',
    name: 'Domaine Viticole & Bastide en Toscane',
    category: 'LUXURY',
    icon: '🍇',
    cost: 5.8,
    upkeepPerRace: 0.01,
    prestige: 38,
    description:
      'Ta propre cuvée millésimée servie dans les loges VIP et havre de paix entre les courses européennes.',
    perksSummary: '+38 Prestige • +2 Hype/GP • +2 Sponsors/GP • +20 XP/GP',
    immediateEffects: {
      fanHype: 8,
      sponsorRating: 8,
      reputation: 5,
    },
    perRaceEffects: {
      fanHype: 2,
      sponsorRating: 2,
      xpBonus: 20,
    },
  },
  {
    id: 'lux-classic-f1',
    name: 'Monoplace F1 V10 de Collection (1998)',
    category: 'LUXURY',
    icon: '🏆',
    cost: 11.5,
    upkeepPerRace: 0.04,
    prestige: 62,
    description:
      'Une légende hurlante exposée dans ton salon de verre avec sorties privées sur circuit.',
    perksSummary: '+62 Prestige • +18 Hype • +14 Sponsors • +3 Hype/GP • +30 XP/GP',
    immediateEffects: {
      fanHype: 18,
      sponsorRating: 14,
      reputation: 8,
    },
    perRaceEffects: {
      fanHype: 3,
      xpBonus: 30,
    },
  },
];

export const INVESTMENT_ASSETS: InvestmentAsset[] = [
  {
    id: 'inv-realestate',
    name: 'Immobilier Locatif (Monaco / Londres)',
    sector: 'Pierre & Rendement',
    icon: '🏢',
    basePrice: 1.2,
    baseDividendPerRace: 0.08,
    volatility: 0.03,
    prestige: 8,
    maxStakes: 5,
    riskLabel: 'Faible',
    description:
      'Appartements haut de gamme générant des loyers très réguliers à chaque Grand Prix, quasi sans risque.',
  },
  {
    id: 'inv-merch',
    name: 'Marque de Merch & Casquettes Signature',
    sector: 'Mode & Fans',
    icon: '🧢',
    basePrice: 0.75,
    baseDividendPerRace: 0.06,
    volatility: 0.08,
    scalesWithHype: true,
    scalesWithPodium: true,
    prestige: 12,
    maxStakes: 4,
    riskLabel: 'Modéré',
    description:
      'Ta propre ligne streetwear & casquettes numérotées. Les ventes explosent quand ta Hype Fans ≥ 70 ou après un podium !',
  },
  {
    id: 'inv-esports',
    name: 'Écurie Esports & Sim-Racing Pro',
    sector: 'Gaming & Média',
    icon: '🎧',
    basePrice: 0.95,
    baseDividendPerRace: 0.075,
    volatility: 0.1,
    scalesWithHype: true,
    prestige: 14,
    maxStakes: 3,
    riskLabel: 'Modéré',
    description:
      'Structure esport engagée en F1 Esports Pro : attire les jeunes fans et génère des contrats streaming.',
  },
  {
    id: 'inv-tech-ai',
    name: 'Fonds Actions Tech, IA & Mobilité',
    sector: 'Bourse / Croissance',
    icon: '📈',
    basePrice: 1.5,
    baseDividendPerRace: 0.11,
    volatility: 0.19,
    prestige: 10,
    maxStakes: 6,
    riskLabel: 'Dynamique',
    description:
      'Portefeuille à forte volatilité : belles plus-values possibles à la revente si tu achètes bas et vends au sommet !',
  },
  {
    id: 'inv-karting',
    name: 'Académie de Karting & Détection Jeunes',
    sector: 'Motorsport',
    icon: '🏁',
    basePrice: 1.8,
    baseDividendPerRace: 0.12,
    volatility: 0.05,
    prestige: 20,
    maxStakes: 3,
    riskLabel: 'Faible',
    description:
      'Ta propre école de champions qui renforce ta légende dans le paddock tout en assurant des revenus réguliers.',
  },
  {
    id: 'inv-drink',
    name: 'Boisson Énergisante & Vignoble Signature',
    sector: 'Lifestyle & Distribution',
    icon: '🥂',
    basePrice: 2.6,
    baseDividendPerRace: 0.2,
    volatility: 0.13,
    scalesWithHype: true,
    scalesWithPodium: true,
    prestige: 26,
    maxStakes: 4,
    riskLabel: 'Dynamique',
    description:
      'Distribuée dans les loges VIP du calendrier F1 : gros dividendes à chaque GP et prime spéciale en cas de podium !',
  },
];

export interface PersonalPerkAction {
  id: string;
  name: string;
  icon: string;
  cost: number; // $M (negative = pays the player!)
  description: string;
  effectsSummary: string;
  effects: {
    engineerRelation?: number;
    teamTrust?: number;
    teammateRelation?: number;
    fanHype?: number;
    sponsorRating?: number;
    reputation?: number;
    xpDelta?: number;
    energyDelta?: number;
  };
}

export const PERSONAL_PERK_ACTIONS: PersonalPerkAction[] = [
  {
    id: 'perk-mechanics-dinner',
    name: 'Dîner d’Équipe & Prime Mécanos',
    icon: '🍽️',
    cost: 0.15,
    description:
      'Tu invites tes mécaniciens et ton ingénieur de course au restaurant le vendredi soir pour souder le garage.',
    effectsSummary: '+8 Ingénieur • +6 Écurie • +5 Harmonie',
    effects: { engineerRelation: 8, teamTrust: 6, teammateRelation: 5 },
  },
  {
    id: 'perk-engineer-gift',
    name: 'Offrir un Chronographe à ton Ingénieur',
    icon: '🎁',
    cost: 0.25,
    description:
      'Un geste de classe envers ton ingénieur de course pour le remercier des nuits passées sur la télémétrie.',
    effectsSummary: '+14 Complicité Ingénieur • +4 Écurie',
    effects: { engineerRelation: 14, teamTrust: 4 },
  },
  {
    id: 'perk-romantic-getaway',
    name: 'Escapade / Repos Off-Grid',
    icon: '🌴',
    cost: 0.12,
    description:
      'Week-end coupé des médias entre deux Grands Prix pour recharger totalement tes batteries physiques et mentales.',
    effectsSummary: '+22% Énergie • +6 Moral & Sérénité',
    effects: { energyDelta: 22, teamTrust: 3 },
  },
  {
    id: 'perk-padel-tourney',
    name: 'Tournoi de Padel Pilotes F1',
    icon: '🎾',
    cost: 0.08,
    description:
      'Tournoi convivial dans le paddock avec ton coéquipier et d’autres pilotes de la grille.',
    effectsSummary: '+10% Énergie • +8 Harmonie Équipier • +5 Hype',
    effects: { energyDelta: 10, teammateRelation: 8, fanHype: 5 },
  },
  {
    id: 'perk-docu-series',
    name: 'Tourner un Épisode Documentaire Streaming',
    icon: '🎬',
    cost: -0.45,
    description:
      'Une équipe de tournage te suit chez toi pendant 48h : gros cachet privé et explosion de popularité.',
    effectsSummary: '+$450k Perso • +12 Hype Fans • +6 Sponsors • -8% Énergie',
    effects: { fanHype: 12, sponsorRating: 6, energyDelta: -8 },
  },
  {
    id: 'perk-charity-gala',
    name: 'Don Fondation Sécurité Routière & Jeunesse',
    icon: '❤️',
    cost: 0.35,
    description:
      'Engagement caritatif très relayé par les médias internationaux et salué par la FIA et les fans.',
    effectsSummary: '+11 Hype Fans • +8 Sponsors • +3 Réputation',
    effects: { fanHype: 11, sponsorRating: 8, reputation: 3 },
  },
  {
    id: 'perk-vip-party',
    name: 'Soirée VIP Partenaires & Paddock Club',
    icon: '🥂',
    cost: 0.4,
    description:
      'Soirée privée avec tes sponsors et journalistes influents : booste immédiatement ton attractivité commerciale.',
    effectsSummary: '+13 Sponsors • +7 Hype Médias • +45 XP',
    effects: { sponsorRating: 13, fanHype: 7, xpDelta: 45 },
  },
  {
    id: 'perk-yacht-party',
    name: 'Soirée Sunset sur le Yacht à Monaco',
    icon: '🛥️',
    cost: 0.28,
    description:
      'DJ set privé en rade de Fontvieille devant les caméras du paddock et tes invités de marque.',
    effectsSummary: '+14 Hype • +10 Sponsors • +4 Réputation • -6% Énergie',
    effects: { fanHype: 14, sponsorRating: 10, reputation: 4, energyDelta: -6 },
  },
  {
    id: 'perk-fashion-week',
    name: 'Défilé Fashion Week Milan / Paris',
    icon: '📸',
    cost: -0.22,
    description:
      'Invitation au premier rang d’une grande maison de couture : cachet d’image privé et buzz mondial.',
    effectsSummary: '+$220k Perso • +11 Hype • +9 Sponsors • -5% Énergie',
    effects: { fanHype: 11, sponsorRating: 9, energyDelta: -5 },
  },
  {
    id: 'perk-meet-fans',
    name: 'Journée Fan-Zone & Signatures',
    icon: '🤳',
    cost: 0.05,
    description:
      'Bain de foule généreux dans la Fan-Zone officielle : cote d’amour record auprès des supporters.',
    effectsSummary: '+16 Hype Fans • +5 Confiance Écurie • +5% Énergie',
    effects: { fanHype: 16, teamTrust: 5, energyDelta: 5 },
  },
  {
    id: 'perk-spa-cryo',
    name: 'Retraite Thermale & Cryothérapie 48h',
    icon: '🧊',
    cost: 0.14,
    description:
      'Bains glaciaires, ostéopathie et sommeil profond loin du bruit des moteurs.',
    effectsSummary: '+28% Énergie • +4 Complicité Ingénieur',
    effects: { energyDelta: 28, engineerRelation: 4 },
  },
];

export interface RelationshipMeta {
  id: DriverRelationshipStatus;
  label: string;
  icon: string;
  defaultPartner?: string;
  description: string;
  perRaceBonus: string;
  energyPerRace: number;
  hypePerRace: number;
  engineerPerRace: number;
  sponsorPerRace: number;
  cashPerRace: number;
}

export const RELATIONSHIP_OPTIONS: RelationshipMeta[] = [
  {
    id: 'SINGLE_FOCUS',
    label: '100% Focus Circuit',
    icon: '🎯',
    description: 'Vie monacale dédiée au chronomètre, au simulateur et au sommeil.',
    perRaceBonus: '+5% Énergie/GP • +35 XP/GP',
    energyPerRace: 5,
    hypePerRace: 0,
    engineerPerRace: 0,
    sponsorPerRace: 0,
    cashPerRace: 0,
  },
  {
    id: 'PADDOCK_STAR',
    label: 'Couple Médiatique Paddock',
    icon: '📸',
    defaultPartner: 'Léa (Actrice / Influenceuse)',
    description: 'Très suivi sur les tapis rouges et les grilles de départ.',
    perRaceBonus: '+3 Hype/GP • +2 Sponsors/GP • -2% Énergie',
    energyPerRace: -2,
    hypePerRace: 3,
    engineerPerRace: 0,
    sponsorPerRace: 2,
    cashPerRace: 0,
  },
  {
    id: 'ENGINEER_PARTNER',
    label: 'Partenaire Ingénieure Motorsport',
    icon: '🎧',
    defaultPartner: 'Clara (Data & Télémétrie)',
    description: 'Parle le même langage technique et t’aide à garder la tête froide.',
    perRaceBonus: '+3 Complicité Ingénieur/GP • +3% Énergie/GP',
    energyPerRace: 3,
    hypePerRace: 0,
    engineerPerRace: 3,
    sponsorPerRace: 0,
    cashPerRace: 0,
  },
  {
    id: 'ENTREPRENEUR',
    label: 'Partenaire Entrepreneure',
    icon: '💼',
    defaultPartner: 'Sofia (Fonds Lifestyle)',
    description: 'Pilote tes marques et négocie tes droits d’image.',
    perRaceBonus: '+$120k/GP • +2 Sponsors/GP',
    energyPerRace: 0,
    hypePerRace: 1,
    engineerPerRace: 0,
    sponsorPerRace: 2,
    cashPerRace: 0.12,
  },
];

export interface ResidenceMeta {
  id: DriverResidenceCity;
  city: string;
  flag: string;
  moveCost: number;
  description: string;
  perRaceBonus: string;
  energyPerRace: number;
  hypePerRace: number;
  sponsorPerRace: number;
  prestigeGain: number;
}

export const RESIDENCE_OPTIONS: ResidenceMeta[] = [
  {
    id: 'LONDON',
    city: 'Londres / Milton Keynes',
    flag: '🇬🇧',
    moveCost: 0,
    description: 'À 30 min des usines britanniques pour enchaîner le simulateur.',
    perRaceBonus: '+2 Ingénieur/GP • +25 XP/GP',
    energyPerRace: 2,
    hypePerRace: 0,
    sponsorPerRace: 0,
    prestigeGain: 0,
  },
  {
    id: 'MONACO',
    city: 'Monte-Carlo (Monaco)',
    flag: '🇲🇨',
    moveCost: 1.5,
    description: 'Le QG fiscal et glamour des stars de la F1 en bord de mer.',
    perRaceBonus: '+2 Sponsors/GP • +2 Hype/GP • +$80k éco.',
    energyPerRace: 3,
    hypePerRace: 2,
    sponsorPerRace: 2,
    prestigeGain: 12,
  },
  {
    id: 'DUBAI',
    city: 'Dubaï Marina',
    flag: '🇦🇪',
    moveCost: 1.2,
    description: 'Soleil toute l’année, récupération luxe et sponsors Moyen-Orient.',
    perRaceBonus: '+5% Énergie/GP • +2 Sponsors/GP',
    energyPerRace: 5,
    hypePerRace: 1,
    sponsorPerRace: 2,
    prestigeGain: 9,
  },
  {
    id: 'COMO',
    city: 'Lac de Côme (Italie)',
    flag: '🇮🇹',
    moveCost: 1.1,
    description: 'Calme absolu proche de Maranello, idéal pour décompresser.',
    perRaceBonus: '+6% Énergie/GP • +1 Hype/GP',
    energyPerRace: 6,
    hypePerRace: 1,
    sponsorPerRace: 0,
    prestigeGain: 8,
  },
  {
    id: 'GENEVA',
    city: 'Genève (Suisse)',
    flag: '🇨🇭',
    moveCost: 1.0,
    description: 'Discrétion, entraînement alpin et fiscalité optimisée.',
    perRaceBonus: '+4% Énergie/GP • +$90k éco.',
    energyPerRace: 4,
    hypePerRace: 0,
    sponsorPerRace: 1,
    prestigeGain: 7,
  },
  {
    id: 'TOKYO',
    city: 'Tokyo (Japon)',
    flag: '🇯🇵',
    moveCost: 1.3,
    description: 'Base ultra-populaire en Asie et partenariats tech innovants.',
    perRaceBonus: '+3 Hype/GP • +2 Sponsors/GP',
    energyPerRace: 1,
    hypePerRace: 3,
    sponsorPerRace: 2,
    prestigeGain: 10,
  },
];

export interface HobbyMeta {
  id: DriverHobbyId;
  label: string;
  icon: string;
  description: string;
  perRaceBonus: string;
}

export const HOBBY_OPTIONS: HobbyMeta[] = [
  {
    id: 'SIMRACING',
    label: 'Sim-Racing & Streaming',
    icon: '🎮',
    description: 'Tu roules la nuit avec tes amis sur simulateur : garde les réflexes affûtés.',
    perRaceBonus: '+45 XP/GP • +1 Hype',
  },
  {
    id: 'PADEL',
    label: 'Padel & Golf Paddock',
    icon: '🎾',
    description: 'Parties hebdomadaires avec les autres pilotes et directeurs d’écurie.',
    perRaceBonus: '+4% Énergie/GP • +1 Harmonie',
  },
  {
    id: 'TRIATHLON',
    label: 'Triathlon & Haute Montagne',
    icon: '🚴',
    description: 'Cardio d’athlète olympique pour encaisser Singapour et le Qatar.',
    perRaceBonus: '+6% Énergie/GP • +25 XP',
  },
  {
    id: 'FASHION',
    label: 'Mode, Musique & Cinéma',
    icon: '🕶️',
    description: 'Icône style dans le paddock, les sponsors luxe s’arrachent ton image.',
    perRaceBonus: '+3 Hype/GP • +2 Sponsors/GP',
  },
  {
    id: 'CHARITY',
    label: 'Fondation & Jeunes Pilotes',
    icon: '🤝',
    description: 'Mentorat en karting et actions caritatives très appréciées de la FIA.',
    perRaceBonus: '+2 Confiance Écurie • +2 Sponsors',
  },
];

export interface PetMeta {
  id: DriverPetId;
  label: string;
  icon: string;
  defaultName?: string;
  cost: number; // $M one-time
  description: string;
  perRaceBonus: string;
  energyPerRace: number;
  hypePerRace: number;
  sponsorPerRace: number;
  teammatePerRace: number;
  prestigeGain: number;
}

export const PET_OPTIONS: PetMeta[] = [
  {
    id: 'NONE',
    label: 'Sans animal',
    icon: '✈️',
    cost: 0,
    description: 'Bagages ultra-légers et déplacements 100 % improvisés.',
    perRaceBonus: '+15 XP/GP',
    energyPerRace: 0,
    hypePerRace: 0,
    sponsorPerRace: 0,
    teammatePerRace: 0,
    prestigeGain: 0,
  },
  {
    id: 'BULLDOG',
    label: 'Bouledogue Star du Paddock',
    icon: '🐶',
    defaultName: 'Enzo',
    cost: 0.03,
    description: 'Mascotte officielle qui vole la vedette sur toutes les photos de grille.',
    perRaceBonus: '+3 Hype/GP • +3% Énergie/GP',
    energyPerRace: 3,
    hypePerRace: 3,
    sponsorPerRace: 0,
    teammatePerRace: 0,
    prestigeGain: 4,
  },
  {
    id: 'SHIBA',
    label: 'Shiba Inu Viral',
    icon: '🦊',
    defaultName: 'Kaito',
    cost: 0.04,
    description: 'Son compte Instagram dépasse déjà le million d’abonnés.',
    perRaceBonus: '+4 Hype/GP • +1 Sponsors/GP',
    energyPerRace: 0,
    hypePerRace: 4,
    sponsorPerRace: 1,
    teammatePerRace: 0,
    prestigeGain: 5,
  },
  {
    id: 'GOLDEN',
    label: 'Golden Retriever Zen',
    icon: '🦮',
    defaultName: 'Atlas',
    cost: 0.02,
    description: 'Anti-stress naturel parfait après les week-ends sous pression.',
    perRaceBonus: '+5% Énergie/GP • +1 Harmonie/GP',
    energyPerRace: 5,
    hypePerRace: 0,
    sponsorPerRace: 0,
    teammatePerRace: 1,
    prestigeGain: 3,
  },
  {
    id: 'HORSE',
    label: 'Pur-Sang d’Écurie Privée',
    icon: '🐎',
    defaultName: 'Apex Royale',
    cost: 0.35,
    description: 'Symbole de grande classe qui ouvre les portes des cercles VIP.',
    perRaceBonus: '+2 Prestige/GP • +2 Sponsors/GP',
    energyPerRace: 1,
    hypePerRace: 1,
    sponsorPerRace: 2,
    teammatePerRace: 0,
    prestigeGain: 10,
  },
];

export interface StyleMeta {
  id: DriverStyleId;
  label: string;
  icon: string;
  cost: number; // $M one-time
  description: string;
  perRaceBonus: string;
  xpPerRace: number;
  hypePerRace: number;
  sponsorPerRace: number;
  engineerPerRace: number;
  trustPerRace: number;
  prestigeGain: number;
}

export const STYLE_OPTIONS: StyleMeta[] = [
  {
    id: 'MINIMAL',
    label: 'Sobriété & Techwear Écurie',
    icon: '🧢',
    cost: 0,
    description: 'Toujours en polo officiel, concentré uniquement sur les datas.',
    perRaceBonus: '+25 XP/GP • +1 Ingénieur/GP',
    xpPerRace: 25,
    hypePerRace: 0,
    sponsorPerRace: 0,
    engineerPerRace: 1,
    trustPerRace: 0,
    prestigeGain: 0,
  },
  {
    id: 'STREETWEAR',
    label: 'Streetwear Oversize & Sneakers',
    icon: '👟',
    cost: 0.08,
    description: 'Chaque entrée de paddock devient un événement sur les réseaux.',
    perRaceBonus: '+4 Hype/GP • +1 Sponsors/GP',
    xpPerRace: 0,
    hypePerRace: 4,
    sponsorPerRace: 1,
    engineerPerRace: 0,
    trustPerRace: 0,
    prestigeGain: 4,
  },
  {
    id: 'VINTAGE_ICON',
    label: 'Vintage 70s & Lunettes Aviateur',
    icon: '🕶️',
    cost: 0.12,
    description: 'Charisme intemporel rappelant l’âge d’or de la Formule 1.',
    perRaceBonus: '+2 Hype/GP • +2 Confiance/GP • +1 Prestige/GP',
    xpPerRace: 0,
    hypePerRace: 2,
    sponsorPerRace: 0,
    engineerPerRace: 0,
    trustPerRace: 2,
    prestigeGain: 6,
  },
  {
    id: 'LUXURY_WATCH',
    label: 'Haute Horlogerie & Costumes',
    icon: '⌚',
    cost: 0.25,
    description: 'Signature couture qui séduit immédiatement les partenaires premium.',
    perRaceBonus: '+3 Sponsors/GP • +2 Hype/GP',
    xpPerRace: 0,
    hypePerRace: 2,
    sponsorPerRace: 3,
    engineerPerRace: 0,
    trustPerRace: 0,
    prestigeGain: 9,
  },
];

export function getLifestyleStatusLabel(prestige: number): {
  title: string;
  badgeClass: string;
  prevThreshold: number;
  nextThreshold: number | null;
} {
  if (prestige >= 240) {
    return {
      title: 'Immortel de l’Apex',
      badgeClass: 'bg-gradient-to-r from-amber-400/25 via-rose-500/20 to-purple-500/25 text-amber-200 border-amber-300/60',
      prevThreshold: 240,
      nextThreshold: null,
    };
  }
  if (prestige >= 160) {
    return {
      title: 'Magnat Légendaire du Paddock',
      badgeClass: 'bg-amber-400/20 text-amber-300 border-amber-400/50',
      prevThreshold: 160,
      nextThreshold: 240,
    };
  }
  if (prestige >= 95) {
    return {
      title: 'Icône Mondiale F1 & Business',
      badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/50',
      prevThreshold: 95,
      nextThreshold: 160,
    };
  }
  if (prestige >= 45) {
    return {
      title: 'Star Résidente de Monaco',
      badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50',
      prevThreshold: 45,
      nextThreshold: 95,
    };
  }
  if (prestige >= 18) {
    return {
      title: 'Pilote / Manager Établi',
      badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/50',
      prevThreshold: 18,
      nextThreshold: 45,
    };
  }
  return {
    title: 'Espoir du Paddock',
    badgeClass: 'bg-slate-700/60 text-slate-300 border-slate-600',
    prevThreshold: 0,
    nextThreshold: 18,
  };
}
