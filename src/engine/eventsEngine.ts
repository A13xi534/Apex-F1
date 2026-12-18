import { DEPARTMENT_INFO } from '../data/constants';
import {
  CarDepartment,
  CareerState,
  PaddockEvent,
  PressArticle,
  RegulationChange,
  RivalryState,
} from '../types/f1';

export function generateUpcomingRegulation(nextSeason: number): RegulationChange {
  const presets: Omit<RegulationChange, 'seasonTarget'>[] = [
    {
      title: 'Directive Aéro Active 2.0 (FIA TD-27)',
      description:
        'Nouvelle réglementation sur les volets mobiles avant/arrière : gros impact sur l’aéro haute vitesse et la traînée.',
      affectedDepts: ['aeroHigh', 'dragEfficiency'],
      severity: 'MAJOR',
    },
    {
      title: 'Refonte Pneumatiques & Effet de Sol',
      description:
        'Pirelli introduit des carcasses plus tendres et la FIA relève le fond plat : le châssis et l’appui basse vitesse seront décisifs.',
      affectedDepts: ['chassis', 'aeroLow'],
      severity: 'MAJOR',
    },
    {
      title: 'Hybridation Renforcée 55/45 & Fiabilité',
      description:
        'Augmentation de la part électrique MGU-K : les moteurs et le refroidissement seront mis à rude épreuve.',
      affectedDepts: ['powerUnit', 'reliability'],
      severity: 'MINOR',
    },
  ];
  const pick = presets[nextSeason % presets.length];
  return { ...pick, seasonTarget: nextSeason };
}

export function createInitialRivalry(state: Pick<CareerState, 'mode' | 'drivers' | 'teams' | 'playerTeamId' | 'playerDriverId'>): RivalryState | null {
  if (state.mode === 'driver' && state.playerDriverId) {
    const teammate = state.drivers.find(
      (d) => d.teamId === state.playerTeamId && d.id !== state.playerDriverId
    );
    if (!teammate) return null;
    return {
      rivalDriverId: teammate.id,
      playerWins: 0,
      rivalWins: 0,
      tension: 32,
      objectiveText: `Devancer ${teammate.firstName} ${teammate.lastName} en course (duel interne).`,
    };
  }

  // Manager mode: pick closest rival team's #1 driver
  const myTeam = state.teams.find((t) => t.id === state.playerTeamId);
  if (!myTeam) return null;
  const sorted = [...state.teams].sort((a, b) => b.car.aeroHigh + b.car.powerUnit - (a.car.aeroHigh + a.car.powerUnit));
  const idx = sorted.findIndex((t) => t.id === myTeam.id);
  const rivalTeam = sorted[idx > 0 ? idx - 1 : 1] ?? sorted[0];
  const rivalDriver = state.drivers.find((d) => d.teamId === rivalTeam.id && d.seat === 1);
  if (!rivalDriver) return null;

  return {
    rivalDriverId: rivalDriver.id,
    playerWins: 0,
    rivalWins: 0,
    tension: 40,
    objectiveText: `Placer une monoplace devant ${rivalDriver.firstName} ${rivalDriver.lastName} (${rivalTeam.shortName}).`,
  };
}

export function generatePaddockEvent(state: CareerState): PaddockEvent | null {
  // Trigger roughly every 2 rounds (even rounds or round 3, 5, etc.)
  if (state.currentRound % 2 !== 0 && state.currentRound !== 3) return null;

  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const engName = team.staff.raceEngineer?.name ?? `votre ingénieur de course`;
  const recent = state.recentMediaPromptIds ?? [];

  if (state.mode === 'manager') {
    const managerEvents: (Omit<PaddockEvent, 'id' | 'round'> & { key: string })[] = [
      {
        key: 'mgr-fia-wings',
        category: 'FIA',
        title: 'Directive Technique FIA sur les Ailerons Flexibles',
        body: `La FIA publie une directive surprise visant la flexibilité des ailerons avant dès le prochain GP. Votre directeur technique (${team.staff.technicalDirector.name}) vous propose deux stratégies.`,
        options: [
          {
            id: 'fia-comply',
            label: 'Rigidifier en urgence (-$2.2M)',
            description: 'Fabrication nocturne à l’usine de pièces conformes avec gain de fiabilité.',
            effectsSummary: '-$2.2M Budget • +1.2 Aéro Rapide • +5 Confiance Conseil',
            effects: { budgetDelta: -2.2, carDept: 'aeroHigh', carDelta: 1.2, teamTrust: 5 },
          },
          {
            id: 'fia-lobby',
            label: 'Contester auprès de la FIA',
            description: 'Économise le budget, mais la presse s’empare de la polémique et le châssis souffre légèrement.',
            effectsSummary: '+$0M • +6 Hype Médias • -0.8 Aéro Lente • -3 Confiance Conseil',
            effects: { fanHype: 6, carDept: 'aeroLow', carDelta: -0.8, teamTrust: -3 },
          },
        ],
      },
      {
        key: 'mgr-livery',
        category: 'SPONSOR',
        title: 'Proposition de Livrée Spéciale & Sponsor Éphémère',
        body: `Une marque de luxe internationale propose un partenariat ponctuel pour une livrée spéciale au prochain GP, avec un gros chèque à la clé.`,
        options: [
          {
            id: 'sp-accept',
            label: 'Accepter la Livrée Spéciale (+$3.2M)',
            description: 'Énorme coup marketing et cash immédiat, malgré un léger surpoids de peinture (+0.3kg).',
            effectsSummary: '+$3.2M Budget • +9 Hype Fans • +7 Sponsors • -0.5 Traînée',
            effects: { budgetDelta: 3.2, fanHype: 9, sponsorRating: 7, carDept: 'dragEfficiency', carDelta: -0.5 },
          },
          {
            id: 'sp-decline',
            label: 'Refuser (Priorité Poids & Carbone)',
            description: 'Les ingénieurs saluent votre rigueur sportive absolue.',
            effectsSummary: '+6 Confiance Ingénieurs • +0.6 Châssis',
            effects: { teamTrust: 6, engineerRelation: 5, carDept: 'chassis', carDelta: 0.6 },
          },
        ],
      },
      {
        key: 'mgr-poach-aero',
        category: 'TECH',
        title: 'Débauchage d’un Ingénieur Aérodynamique Rival',
        body: `Un spécialiste CFD senior d’une écurie de pointe souhaite quitter son poste. Vous pouvez lui offrir un pont d’or dès cette semaine.`,
        options: [
          {
            id: 'tech-hire',
            label: 'Recruter l’Ingénieur (-$3.4M)',
            description: 'Booste durablement votre Chef Aéro et l’efficacité en courbes lentes.',
            effectsSummary: '-$3.4M Budget • +3 Note Chef Aéro • +1.5 Aéro Lente',
            effects: { budgetDelta: -3.4, headAeroDelta: 3, carDept: 'aeroLow', carDelta: 1.5 },
          },
          {
            id: 'tech-internal',
            label: 'Promouvoir un Jeune Ingénieur Interne',
            description: 'Renforce la cohésion d’usine et forme l’équipe stands sans toucher au budget.',
            effectsSummary: '+2 Équipe Stands • +5 Confiance Conseil • +6 Ingénieur',
            effects: { pitCrewDelta: 2, teamTrust: 5, engineerRelation: 6 },
          },
        ],
      },
      {
        key: 'mgr-netflix',
        category: 'DRAMA',
        title: 'Équipe de Tournage « Drive to Win » dans votre Garage',
        body: `Les caméras du documentaire mondial demandent un accès total à vos briefings stratégiques ce weekend.`,
        options: [
          {
            id: 'doc-yes',
            label: 'Ouvrir les portes du garage',
            description: 'Visibilité explosive auprès des fans et sponsors, mais légère pression interne.',
            effectsSummary: '+$1.5M Sponsors • +10 Hype Fans • -4 Harmonie Garage',
            effects: { budgetDelta: 1.5, fanHype: 10, sponsorRating: 6, teammateRelation: -4 },
          },
          {
            id: 'doc-no',
            label: 'Protéger nos secrets techniques',
            description: 'Atmosphère sereine au garage et respect des pilotes.',
            effectsSummary: '+6 Harmonie Garage • +5 Complicité Ingénieur',
            effects: { teammateRelation: 6, engineerRelation: 5, teamTrust: 4 },
          },
        ],
      },
      {
        key: 'mgr-board-summit',
        category: 'SPONSOR',
        title: 'Réunion Extraordinaire du Conseil d’Administration',
        body: `Les actionnaires de ${team.shortName} veulent valider vos priorités du semestre : accélérer l’investissement technique immédiatement ou sécuriser les dividendes sponsors.`,
        options: [
          {
            id: 'brd-rd',
            label: 'Débloquer un Fonds R&D (+$4.5M Budget)',
            description: 'Les dirigeants injectent du capital mais exigent des résultats rapides au championnat.',
            effectsSummary: '+$4.5M Budget • +0.8 Châssis • -4 Confiance Conseil',
            effects: { budgetDelta: 4.5, carDept: 'chassis', carDelta: 0.8, teamTrust: -4 },
          },
          {
            id: 'brd-safe',
            label: 'Promettre la Stabilité & Rentabilité',
            description: 'Les actionnaires saluent votre sérieux de gestionnaire et renforcent le partenariat.',
            effectsSummary: '+10 Confiance Conseil • +7 Sponsors • +$1.2M Perso',
            effects: { teamTrust: 10, sponsorRating: 7, personalCashDelta: 1.2 },
          },
        ],
      },
      {
        key: 'mgr-sponsor-summit',
        category: 'SPONSOR',
        title: 'Sommet Annuel du Sponsor Titre à Genève',
        body: `Votre partenaire principal organise un dîner VIP avec son PDG. Vous pouvez négocier une rallonge commerciale ou offrir une journée piste privée à leurs cadres.`,
        options: [
          {
            id: 'sum-cash',
            label: 'Négocier une Rallonge Sponsor (+$3.8M)',
            description: 'Booste instantanément la trésorerie de l’écurie pour la fin de saison.',
            effectsSummary: '+$3.8M Budget • +8 Sponsors • +4 Hype',
            effects: { budgetDelta: 3.8, sponsorRating: 8, fanHype: 4 },
          },
          {
            id: 'sum-vip',
            label: 'Soirée Prestige & Réseau Privé',
            description: 'Renforce vos liens personnels et votre statut de magnat dans le paddock.',
            effectsSummary: '+$0.8M Perso • +10 Sponsors • +6 Confiance Conseil',
            effects: { personalCashDelta: 0.8, sponsorRating: 10, teamTrust: 6 },
          },
        ],
      },
      {
        key: 'mgr-factory-nightshift',
        category: 'TECH',
        title: 'Mobilisation Générale à l’Usine (Équipe de Nuit)',
        body: `Votre directeur technique propose un week-end intensif pour corréler les données CFD et fiabiliser les arrêts aux stands.`,
        options: [
          {
            id: 'fac-pit',
            label: 'Priorité Performance Stands (-$1.4M)',
            description: 'Primes d’heures sup. et matériel pneumatique de pointe pour gagner 2 dixièmes au pit stop.',
            effectsSummary: '-$1.4M Budget • +3 Équipe Stands • +6 Harmonie',
            effects: { budgetDelta: -1.4, pitCrewDelta: 3, teammateRelation: 6 },
          },
          {
            id: 'fac-aero',
            label: 'Priorité Soufflerie & Traînée (-$1.6M)',
            description: 'Affûte la vitesse de pointe pour les prochains circuits rapides.',
            effectsSummary: '-$1.6M Budget • +1.1 Efficacité Traînée • +5 Ingénieur',
            effects: { budgetDelta: -1.6, carDept: 'dragEfficiency', carDelta: 1.1, engineerRelation: 5 },
          },
        ],
      },
      {
        key: 'mgr-gala-lifestyle',
        category: 'LIFESTYLE',
        title: 'Invitation Conférence Business & Gala Investisseurs à Monaco',
        body: `Un fonds d'investissement international vous invite comme conférencier d'honneur. Vous recevez un cachet personnel ou pouvez l'utiliser pour recruter des partenaires pour l'écurie.`,
        options: [
          {
            id: 'mgala-personal',
            label: 'Accepter le cachet conférencier (+$0.55M Perso !)',
            description: 'Renforce votre fortune personnelle et votre aura de dirigeant star.',
            effectsSummary: '+$0.55M Cash Perso • +7 Hype Médias • +4 Sponsors',
            effects: { personalCashDelta: 0.55, fanHype: 7, sponsorRating: 4 },
          },
          {
            id: 'mgala-team',
            label: 'Dédier la soirée aux sponsors de l’écurie (+$2.0M Budget)',
            description: 'Convertit l’événement en partenariat direct pour financer la R&D.',
            effectsSummary: '+$2.0M Budget Écurie • +8 Confiance Conseil • +6 Sponsors',
            effects: { budgetDelta: 2.0, teamTrust: 8, sponsorRating: 6 },
          },
        ],
      },
      {
        key: 'mgr-engineer-summit',
        category: 'TECH',
        title: 'Séminaire Télémétrie Nocturne avec le Mur des Stands',
        body: `${engName} propose une refonte des procédures d'arrêts aux stands sous Safety Car avant la prochaine manche.`,
        options: [
          {
            id: 'meng-approve',
            label: 'Valider le protocole agressif',
            description: 'Réduit le temps d’exécution stands et soude la relation avec les ingénieurs.',
            effectsSummary: '+2 Équipe Stands • +9 Complicité Ingénieur • +0.6 Fiabilité',
            effects: { pitCrewDelta: 2, engineerRelation: 9, carDept: 'reliability', carDelta: 0.6 },
          },
          {
            id: 'meng-safe',
            label: 'Conserver les procédures éprouvées',
            description: 'Moins risqué et approuvé par le conseil d’administration.',
            effectsSummary: '+6 Confiance Conseil • +4 Harmonie Pilotes',
            effects: { teamTrust: 6, teammateRelation: 4 },
          },
        ],
      },
    ];

    const unseen = managerEvents.filter((e) => !recent.some((id) => id.includes(e.key)));
    const pool = unseen.length > 0 ? unseen : managerEvents;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const { key, ...rest } = pick;
    return { ...rest, id: `evt-${key}-${state.season}-${state.currentRound}`, round: state.currentRound };
  }

  // === DRIVER CAREER DILEMMAS (6 RICH SCENARIOS!) ===
  const driverEvents: (Omit<PaddockEvent, 'id' | 'round'> & { key: string })[] = [
    {
      key: 'drv-pirelli',
      category: 'DRIVER',
      title: 'Invitation Test Privé Pirelli vs Journée Sponsors',
      body: `Entre deux Grands Prix, votre agenda explose : Pirelli vous invite pour un roulage développement pneus, mais votre sponsor titre réclame une opération médias à Paris.`,
      options: [
        {
          id: 'drv-pirelli',
          label: 'Participer au Test Pneus Pirelli',
          description: 'Travail de fond sur la dégradation thermique et retour technique précieux.',
          effectsSummary: '+1 Gestion Pneus (Permanent !) • +110 XP • +6 Ingénieur',
          effects: { driverStat: 'tireManagement', driverStatDelta: 1, xpDelta: 110, engineerRelation: 6, teamTrust: 4 },
        },
        {
          id: 'drv-sponsor',
          label: 'Honorer l’Opération Sponsors (+$0.35M Perso)',
          description: 'Fait grimper votre cote médiatique, vos sponsors et votre compte personnel.',
          effectsSummary: '+$0.35M Cash Perso • +10 Sponsors • +8 Hype Fans • +3 Réputation',
          effects: { personalCashDelta: 0.35, sponsorRating: 10, fanHype: 8, reputationDelta: 3 },
        },
      ],
    },
    {
      key: 'drv-sim-dil',
      category: 'TECH',
      title: 'Session Intensive Simulateur DIL avec ton Ingénieur',
      body: `${engName} vous propose un marathon de 14 heures au simulateur pour travailler les freinages sous la pluie ou le tour chrono Q3.`,
      options: [
        {
          id: 'drv-sim-wet',
          label: 'Focus Pilotage sous la Pluie',
          description: 'Perfectionne vos trajectoires humides et votre complicité avec ton ingénieur.',
          effectsSummary: '+1 Maîtrise Pluie (Permanent !) • +90 XP • +8 Ingénieur',
          effects: { driverStat: 'wetSkill', driverStatDelta: 1, xpDelta: 90, engineerRelation: 8 },
        },
        {
          id: 'drv-sim-quali',
          label: 'Focus Tour Chrono & Qualifs',
          description: 'Optimise la mise en température des Soft en Q3.',
          effectsSummary: '+1 Tour Chrono (Permanent !) • +90 XP • +6 Ingénieur',
          effects: { driverStat: 'qualiPace', driverStatDelta: 1, xpDelta: 90, engineerRelation: 6 },
        },
      ],
    },
    {
      key: 'drv-netflix',
      category: 'DRAMA',
      title: 'Épisode Spécial « Drive to Win » sur votre Duel Interne',
      body: `Les producteurs souhaitent centrer un épisode entier sur votre rivalité en piste et votre ascension chez ${team.shortName}.`,
      options: [
        {
          id: 'drv-netflix-spice',
          label: 'Jouer le jeu du Show & de la Rivalité',
          description: 'Explosion sur les réseaux sociaux, les top teams parlent de vous — mais votre coéquipier grince des dents.',
          effectsSummary: '+12 Hype Fans • +4 Réputation • -8 Relation Coéquipier',
          effects: { fanHype: 12, reputationDelta: 4, teammateRelation: -8 },
        },
        {
          id: 'drv-netflix-chill',
          label: 'Rester humble et concentré sur la piste',
          description: 'Image mature et respect total dans le garage.',
          effectsSummary: '+7 Relation Coéquipier • +6 Confiance Écurie • +70 XP',
          effects: { teammateRelation: 7, teamTrust: 6, xpDelta: 70 },
        },
      ],
    },
    {
      key: 'drv-lifestyle-pub',
      category: 'LIFESTYLE',
      title: 'Spot TV International & Séance Photo Magazine',
      body: `Une grande marque horlogère souhaite tourner un spot publicitaire de 30 secondes avec vous en hélicoptère au-dessus de Monaco.`,
      options: [
        {
          id: 'drv-pub-yes',
          label: 'Tourner le Spot TV (+$0.6M Cash Perso !)',
          description: 'Gros chèque personnel et explosion de popularité internationale.',
          effectsSummary: '+$0.60M Cash Perso • +10 Hype Fans • +8 Sponsors',
          effects: { personalCashDelta: 0.6, fanHype: 10, sponsorRating: 8, reputationDelta: 2 },
        },
        {
          id: 'drv-pub-track',
          label: 'Décliner pour un stage Karting & Réflexes',
          description: 'Affûte votre vitesse pure et impressionne les ingénieurs par votre dévouement.',
          effectsSummary: '+1 Vitesse Pure (Permanent !) • +75 XP • +6 Ingénieur',
          effects: { driverStat: 'pace', driverStatDelta: 1, xpDelta: 75, engineerRelation: 6 },
        },
      ],
    },
    {
      key: 'drv-life-anniversary',
      category: 'LIFESTYLE',
      title: 'Anniversaire & Escapade Romantique au Lac de Côme',
      body: `La presse people s’agite autour de votre vie privée : vous avez un week-end libre avant la tournée outre-mer pour célébrer un moment fort avec vos proches.`,
      options: [
        {
          id: 'drv-anniv-offgrid',
          label: 'Week-end Privé Loin des Caméras (-$0.15M)',
          description: 'Repos total et équilibre personnel qui vous redonnent un mental d’acier.',
          effectsSummary: '-$0.15M Perso • +1 Régularité (Permanent !) • +6 Confiance Écurie',
          effects: { personalCashDelta: -0.15, driverStat: 'consistency', driverStatDelta: 1, teamTrust: 6 },
        },
        {
          id: 'drv-anniv-press',
          label: 'Partager des Photos VIP sur les Réseaux',
          description: 'Énorme vague de sympathie des fans et sollicitations de marques de luxe.',
          effectsSummary: '+12 Hype Fans • +8 Sponsors • +$0.25M Droits Image',
          effects: { fanHype: 12, sponsorRating: 8, personalCashDelta: 0.25 },
        },
      ],
    },
    {
      key: 'drv-life-padel-invite',
      category: 'LIFESTYLE',
      title: 'Tournoi de Padel Privé avec d’Autres Pilotes F1',
      body: `Votre coéquipier et deux stars du paddock organisent un tournoi de padel caritatif à Monte-Carlo la veille du voyage vers le prochain Grand Prix.`,
      options: [
        {
          id: 'drv-padel-play',
          label: 'Participer & Souder le Paddock',
          description: 'Ambiance extraordinaire, excellente coordination et image de leader fédérateur.',
          effectsSummary: '+10 Relation Coéquipier • +7 Hype Fans • +55 XP',
          effects: { teammateRelation: 10, fanHype: 7, xpDelta: 55 },
        },
        {
          id: 'drv-padel-sim',
          label: 'Rester au Simulateur Préparer le Départ',
          description: 'Sacrifie la vie sociale pour peaufiner vos départs et votre vision de course.',
          effectsSummary: '+1 Vigilance / Départs (Permanent !) • +7 Ingénieur',
          effects: { driverStat: 'awareness', driverStatDelta: 1, engineerRelation: 7 },
        },
      ],
    },
    {
      key: 'drv-life-fashion-deal',
      category: 'LIFESTYLE',
      title: 'Proposition de Collection Capsule Mode à Milan',
      body: `Une maison de couture italienne veut lancer une collection limitée à votre nom (vestes racing & lunettes de soleil) présentée dans le paddock.`,
      options: [
        {
          id: 'drv-fash-sign',
          label: 'Signer la Collaboration (+$0.75M Perso)',
          description: 'Forte hausse de notoriété mondiale et revenus personnels immédiats.',
          effectsSummary: '+$0.75M Cash Perso • +11 Sponsors • +9 Hype Fans • +3 Réputation',
          effects: { personalCashDelta: 0.75, sponsorRating: 11, fanHype: 9, reputationDelta: 3 },
        },
        {
          id: 'drv-fash-focus',
          label: 'Refuser pour Rester 100 % Pilote',
          description: 'Le mur des stands apprécie votre concentration totale en pleine lutte pour le titre.',
          effectsSummary: '+8 Confiance Écurie • +6 Ingénieur • +80 XP',
          effects: { teamTrust: 8, engineerRelation: 6, xpDelta: 80 },
        },
      ],
    },
    {
      key: 'drv-life-milestone',
      category: 'LIFESTYLE',
      title: 'Grande Nouvelle Familiale & Hommage des Fans',
      body: `Un événement personnel marquant (fiançailles / anniversaire familial) est relayé dans le paddock avant le départ du Grand Prix.`,
      options: [
        {
          id: 'drv-mile-dedicate',
          label: 'Dédier le Week-end à sa Famille',
          description: 'Sérénité mentale exceptionnelle : un pilote heureux pilote plus vite !',
          effectsSummary: '+1 Rythme Course (Permanent !) • +8 Hype Fans • +5 Confiance Écurie',
          effects: { driverStat: 'pace', driverStatDelta: 1, fanHype: 8, teamTrust: 5 },
        },
        {
          id: 'drv-mile-charity',
          label: 'Organiser une Vente aux Enchères Caritative',
          description: 'Vente de votre casque commémoratif pour la jeunesse motorsport : immense respect.',
          effectsSummary: '+12 Hype Fans • +9 Sponsors • +4 Réputation',
          effects: { fanHype: 12, sponsorRating: 9, reputationDelta: 4 },
        },
      ],
    },
    {
      key: 'drv-engineer-setup',
      category: 'TECH',
      title: 'Débat Technique : Concept Suspension Audacieux',
      body: `${engName} veut tester un réglage de suspension radicalement plus rigide pour attaquer les vibreurs, mais l'ingénieur en chef hésite.`,
      options: [
        {
          id: 'drv-eng-trust',
          label: 'Soutenir ton Ingénieur de Course',
          description: 'Booste énormément votre complicité et vous fait progresser en lecture de piste.',
          effectsSummary: '+11 Complicité Ingénieur • +1 Duel (Permanent !) • +65 XP',
          effects: { engineerRelation: 11, driverStat: 'racecraft', driverStatDelta: 1, xpDelta: 65 },
        },
        {
          id: 'drv-eng-safe',
          label: 'Suivre la recommandation prudente de l’Usine',
          description: 'Rassure la direction technique mais frustre légèrement ton ingénieur.',
          effectsSummary: '+8 Confiance Direction • -4 Ingénieur • +75 XP',
          effects: { teamTrust: 8, engineerRelation: -4, xpDelta: 75 },
        },
      ],
    },
    {
      key: 'drv-business-angel',
      category: 'LIFESTYLE',
      title: 'Proposition Business : Investisseur Startup Mobilité',
      body: `Un entrepreneur du Paddock Club vous propose de devenir ambassadeur & co-fondateur d'une appli de télémétrie grand public.`,
      options: [
        {
          id: 'drv-ba-join',
          label: 'Rejoindre le projet (+$0.45M Cash Perso)',
          description: 'Toucher un bonus immédiat tout en développant votre réseau d’affaires.',
          effectsSummary: '+$0.45M Cash Perso • +7 Sponsors • +5 Hype Fans',
          effects: { personalCashDelta: 0.45, sponsorRating: 7, fanHype: 5 },
        },
        {
          id: 'drv-ba-charity',
          label: 'Reverser le cachet à une école de karting',
          description: 'Geste unanimement salué par la presse mondiale et la FIA.',
          effectsSummary: '+12 Hype Fans • +4 Réputation • +6 Confiance Écurie',
          effects: { fanHype: 12, reputationDelta: 4, teamTrust: 6 },
        },
      ],
    },
  ];

  const unseen = driverEvents.filter((e) => !recent.some((id) => id.includes(e.key)));
  const pool = unseen.length > 0 ? unseen : driverEvents;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  const { key, ...rest } = pick;
  return { ...rest, id: `evt-${key}-${state.season}-${state.currentRound}`, round: state.currentRound };
}

export function applyPaddockEventChoice(state: CareerState, optionId: string): CareerState {
  const evt = state.pendingEvent;
  if (!evt) return state;
  const opt = evt.options.find((o) => o.id === optionId);
  if (!opt) return state;

  const clamp = (v: number, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(v)));
  const ef = opt.effects;

  const teams = state.teams.map((t) => ({
    ...t,
    car: { ...t.car },
    staff: {
      ...t.staff,
      headOfAero: { ...t.staff.headOfAero },
    },
  }));
  const drivers = state.drivers.map((d) => ({ ...d, stats: { ...d.stats } }));
  const transactions = [...state.transactions];

  const team = teams.find((t) => t.id === state.playerTeamId);
  if (team) {
    if (ef.budgetDelta && state.mode === 'manager') {
      team.budget = +(team.budget + ef.budgetDelta).toFixed(2);
      transactions.unshift({
        id: `tx-evt-${Date.now()}`,
        round: evt.round,
        label: `Décision Paddock : ${evt.title.slice(0, 38)}`,
        amount: ef.budgetDelta,
        category: ef.budgetDelta > 0 ? 'MEDIA' : 'RD',
      });
    }
    if (ef.carDept && ef.carDelta) {
      team.car[ef.carDept] = Math.max(60, Math.min(99, +(team.car[ef.carDept] + ef.carDelta).toFixed(1)));
    }
    if (ef.pitCrewDelta) {
      team.staff.pitCrewRating = clamp(team.staff.pitCrewRating + ef.pitCrewDelta, 60, 99);
    }
    if (ef.headAeroDelta) {
      team.staff.headOfAero.rating = clamp(team.staff.headOfAero.rating + ef.headAeroDelta, 60, 99);
    }
    if (ef.teamTrust) {
      team.boardConfidence = clamp(team.boardConfidence + ef.teamTrust);
    }
  }

  if (state.mode === 'driver' && state.playerDriverId) {
    const p = drivers.find((d) => d.id === state.playerDriverId);
    if (p) {
      if (ef.driverStat && ef.driverStatDelta) {
        p.stats[ef.driverStat] = Math.min(p.potential, p.stats[ef.driverStat] + ef.driverStatDelta);
      }
      if (ef.reputationDelta) {
        p.reputation = clamp(p.reputation + ef.reputationDelta);
      }
      if (ef.xpDelta) {
        const totalXp = (p.xp ?? 0) + ef.xpDelta;
        p.skillPoints = (p.skillPoints ?? 0) + Math.floor(totalXp / 350);
        p.xp = totalXp % 350;
      }
    }
  }

  const relations = {
    ...state.relations,
    fanHype: clamp(state.relations.fanHype + (ef.fanHype ?? 0)),
    teamTrust: clamp(state.relations.teamTrust + (ef.teamTrust ?? 0)),
    engineerRelation: clamp(state.relations.engineerRelation + (ef.engineerRelation ?? 0)),
    teammateRelation: clamp(state.relations.teammateRelation + (ef.teammateRelation ?? 0)),
    sponsorRating: clamp(state.relations.sponsorRating + (ef.sponsorRating ?? 0)),
  };

  let personalFinances = state.personalFinances;
  if (ef.personalCashDelta) {
    const delta = ef.personalCashDelta;
    personalFinances = {
      ...personalFinances,
      cash: Math.max(0, +(personalFinances.cash + delta).toFixed(2)),
      totalEarned:
        delta > 0 ? +(personalFinances.totalEarned + delta).toFixed(2) : personalFinances.totalEarned,
      transactions: [
        {
          id: `ptx-evt-${Date.now()}`,
          round: evt.round,
          season: state.season,
          label: `Événement Paddock : ${evt.title.slice(0, 36)}`,
          amount: delta,
          category: 'BONUS' as const,
        },
        ...personalFinances.transactions,
      ].slice(0, 50),
    };
  }

  const deptNote =
    ef.carDept && ef.carDelta
      ? ` (${DEPARTMENT_INFO[ef.carDept].short} ${ef.carDelta > 0 ? '+' : ''}${ef.carDelta})`
      : '';

  const article: PressArticle = {
    id: `art-evt-${Date.now()}`,
    round: evt.round,
    season: state.season,
    outlet: evt.category === 'LIFESTYLE' ? 'Paddock Magazine & Lifestyle' : 'F1 Paddock Insider',
    tag:
      evt.category === 'LIFESTYLE'
        ? 'LIFESTYLE'
        : evt.category === 'FIA' || evt.category === 'TECH'
        ? 'TECHNIQUE'
        : 'ANALYSE',
    headline: `${evt.title} : ${state.managerName} tranche !`,
    lead: `Choix retenu : « ${opt.label} »${deptNote}. ${opt.description}`,
  };

  return {
    ...state,
    teams,
    drivers,
    transactions: transactions.slice(0, 80),
    relations,
    personalFinances,
    pendingEvent: null,
    pressArticles: [article, ...state.pressArticles].slice(0, 45),
  };
}
