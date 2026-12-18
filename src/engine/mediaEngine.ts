import { INVESTMENT_ASSETS, LIFESTYLE_ITEMS } from '../data/lifestyleCatalog';
import {
  CareerState,
  Circuit,
  CompletedRaceSummary,
  MediaInterview,
  MediaOption,
  PaddockRumor,
  PersonalSponsor,
  PressArticle,
  RivalPressConference,
  SocialPost,
  SponsorMarketOffer,
} from '../types/f1';

const OUTLETS = [
  { name: "L'Équipe Motorsport", journalist: 'Julien Fébreau-B.' },
  { name: 'Canal+ F1 Paddock', journalist: 'Margot Laffite-D.' },
  { name: 'Auto Motor und Sport', journalist: 'Michael Schmidt' },
  { name: 'Sky Sports F1', journalist: 'Ted Kravitz' },
  { name: 'Motorsport.com', journalist: 'Roberto Chinchero' },
  { name: 'La Gazzetta dello Sport', journalist: 'Luigi Perna' },
  { name: 'F1 TV Live', journalist: 'Will Buxton' },
  { name: 'BBC Sport F1', journalist: 'Andrew Benson' },
];

export type PlayerSocialPostType = 'THANKS' | 'RIVAL' | 'SPONSOR' | 'ENGINEER' | 'LIFESTYLE';

function pickFresh<T extends { key: string }>(candidates: T[], recentIds: string[]): T {
  const unseen = candidates.filter((c) => !recentIds.some((id) => id.includes(c.key)));
  const pool = unseen.length > 0 ? unseen : candidates;
  return pool[Math.floor(Math.random() * pool.length)];
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generatePostRaceInterview(
  state: CareerState,
  summary: CompletedRaceSummary
): MediaInterview {
  const outlet = OUTLETS[(summary.round * 3 + state.season + Math.floor(Math.random() * 2)) % OUTLETS.length];
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const engName = team.staff.raceEngineer?.name ?? `l'ingénieur ${team.shortName}`;
  const engNick = team.staff.raceEngineer?.nickname ?? engName;
  const recent = state.recentMediaPromptIds ?? [];

  const rivalDrv = state.rivalry
    ? state.drivers.find((d) => d.id === state.rivalry!.rivalDriverId)
    : null;
  const ownedLuxury = state.personalFinances?.ownedLifestyleIds
    .map((id) => LIFESTYLE_ITEMS.find((i) => i.id === id))
    .filter((i): i is NonNullable<typeof i> => Boolean(i && i.category === 'LUXURY')) ?? [];
  const ownedInvestments = state.personalFinances?.investments ?? [];

  // === BUILD RICH CONTEXTUAL FOLLOW-UP (Q2) POOL ===
  const buildFollowUp = (teammateName: string | null) => {
    const q2Pool: {
      key: string;
      contextBadge: string;
      question: string;
      options: MediaOption[];
    }[] = [
      {
        key: 'q2-engineer',
        contextBadge: 'QUESTION 2 / 2 • RADIO & INGÉNIEUR',
        question: `On a beaucoup entendu vos échanges radio avec ${engName} aujourd'hui. Quelle importance a cette relation sur vos réglages et votre rythme en course ?`,
        options: [
          {
            id: 'q2-eng-praise',
            tone: 'TEAM',
            toneLabel: 'Éloge Total',
            text: `« ${engNick} est mon cerveau sur le mur des stands ! Quand la piste évolue, sa lecture des datas me fait gagner plusieurs dixièmes. »`,
            effectsSummary: '+9 Complicité Ingénieur • +4 Confiance Écurie • +40 XP',
            effects: { engineerRelation: 9, teamTrust: 4, xpDelta: 40 },
            headlineQuote: `« ${engNick} est mon cerveau sur le mur des stands. »`,
          },
          {
            id: 'q2-eng-banter',
            tone: 'HUMOR',
            toneLabel: 'Humour Radio',
            text: `« Parfois je lui crie dessus à 310 km/h, parfois on rigole en tour de décélération — c'est comme un vieux couple, mais en F1 ! »`,
            effectsSummary: '+7 Hype Fans • +6 Complicité Ingénieur • +2 Réputation',
            effects: { fanHype: 7, engineerRelation: 6, reputation: 2 },
            headlineQuote: `« Avec ${engNick} à la radio, c'est un vieux couple à 310 km/h ! »`,
          },
          {
            id: 'q2-eng-demanding',
            tone: 'CONFIDENT',
            toneLabel: 'Exigeant',
            text: `« On travaille bien, mais j'attends encore plus de réactivité sur les appels aux stands. À ce niveau, la moindre seconde compte. »`,
            effectsSummary: '+5 Hype Médias • -5 Complicité Ingénieur • +4 Confiance Conseil',
            effects: { fanHype: 5, engineerRelation: -5, teamTrust: 4 },
            headlineQuote: `« J'attends encore plus de réactivité de mon mur des stands. »`,
          },
          {
            id: 'q2-eng-sponsor',
            tone: 'SPONSOR',
            toneLabel: 'Message Partenaires',
            text: `« La télémétrie en direct est la vitrine de nos partenaires technologiques. On démontre chaque week-end la force du collectif. »`,
            effectsSummary: '+8 Satisfaction Sponsors • +4 Complicité Ingénieur • +3 Hype',
            effects: { sponsorRating: 8, engineerRelation: 4, fanHype: 3 },
            headlineQuote: `« Notre mur des stands est la meilleure vitrine de nos partenaires tech ! »`,
          },
        ],
      },
      {
        key: 'q2-stewards',
        contextBadge: 'QUESTION 2 / 2 • COMMISSAIRES FIA',
        question: `Les limites de piste et les décisions des commissaires FIA ont encore fait débat ce weekend à ${summary.gpName}. Trouvez-vous le règlement trop strict ?`,
        options: [
          {
            id: 'q2-fia-spicy',
            tone: 'CONFIDENT',
            toneLabel: 'Cash / Sans Filtre',
            text: `« Laissez-nous courir ! Mettez du gravier au lieu de distribuer des pénalités de 5 secondes pour deux centimètres de vibreur. »`,
            effectsSummary: '+10 Hype Fans • +3 Réputation • -3 Confiance Conseil',
            effects: { fanHype: 10, reputation: 3, teamTrust: -3 },
            headlineQuote: `« Laissez-nous courir au lieu de sortir des pénalités pour deux centimètres ! »`,
          },
          {
            id: 'q2-fia-pro',
            tone: 'TECHNICAL',
            toneLabel: 'Pragmatique',
            text: `« Les règles sont écrites avant le départ et sont les mêmes pour les 22 voitures. À nous d'être chirurgicaux sur les trajectoires. »`,
            effectsSummary: '+6 Confiance Écurie • +4 Complicité Ingénieur • +45 XP',
            effects: { teamTrust: 6, engineerRelation: 4, xpDelta: 45 },
            headlineQuote: `« Les règles sont identiques pour tout le monde, à nous d'être chirurgicaux. »`,
          },
          {
            id: 'q2-fia-humor',
            tone: 'HUMOR',
            toneLabel: 'Second Degré',
            text: `« Je vais demander à ${engNick} de peindre des lignes blanches dans mon salon pour m'entraîner entre deux Grands Prix ! »`,
            effectsSummary: '+8 Hype Fans • +4 Sponsors • +3 Complicité Ingénieur',
            effects: { fanHype: 8, sponsorRating: 4, engineerRelation: 3 },
            headlineQuote: `« Je vais peindre des lignes blanches dans mon salon pour m'entraîner ! »`,
          },
          {
            id: 'q2-fia-legal',
            tone: 'SPONSOR',
            toneLabel: 'Pression Diplomatique FIA',
            text: `« Nous souhaitons simplement plus de constance d'un Grand Prix à l'autre. Nous en discuterons calmement avec la FIA au prochain briefing. »`,
            effectsSummary: '+6 Sponsors • +5 Confiance Conseil • +2 Réputation',
            effects: { sponsorRating: 6, teamTrust: 5, reputation: 2 },
            headlineQuote: `« Nous demandons avant tout de la constance dans les décisions FIA. »`,
          },
        ],
      },
      {
        key: 'q2-pirelli',
        contextBadge: 'QUESTION 2 / 2 • PNEUS & STRATÉGIE',
        question: `La dégradation thermique des Pirelli a piégé plusieurs écuries aujourd'hui. Est-ce devenu trop une course de gestion plutôt que d'attaque pure ?`,
        options: [
          {
            id: 'q2-tir-tech',
            tone: 'TECHNICAL',
            toneLabel: 'Analyse Fine',
            text: `« Gérer la fenêtre de température entre 95°C et 105°C tout en attaquant dans le trafic, c'est justement ça la noblesse de la F1 moderne. »`,
            effectsSummary: '+7 Complicité Ingénieur • +5 Confiance Écurie • +55 XP',
            effects: { engineerRelation: 7, teamTrust: 5, xpDelta: 55 },
            headlineQuote: `« Maîtriser la fenêtre thermique des gommes, c'est tout l'art de la F1 moderne. »`,
          },
          {
            id: 'q2-tir-attack',
            tone: 'CONFIDENT',
            toneLabel: 'Pilote Pur',
            text: `« On aimerait tous attaquer à 100% du premier au dernier tour comme en qualifs ! J'espère des gommes encore plus résistantes bientôt. »`,
            effectsSummary: '+8 Hype Fans • +2 Réputation • +3 Sponsors',
            effects: { fanHype: 8, reputation: 2, sponsorRating: 3 },
            headlineQuote: `« On rêve tous de pouvoir attaquer à bloc du premier au dernier tour ! »`,
          },
          {
            id: 'q2-tir-sponsor',
            tone: 'SPONSOR',
            toneLabel: 'Diplomate',
            text: `« Pirelli crée volontairement des choix stratégiques à 1 ou 2 arrêts pour offrir un spectacle génial aux téléspectateurs et aux partenaires. »`,
            effectsSummary: '+9 Satisfaction Sponsors • +4 Confiance Écurie',
            effects: { sponsorRating: 9, teamTrust: 4 },
            headlineQuote: `« Ces choix à 1 ou 2 arrêts créent exactement le spectacle que le public adore. »`,
          },
          {
            id: 'q2-tir-bluff',
            tone: 'HUMOR',
            toneLabel: 'Intox Paddock',
            text: `« Si je vous disais comment on prépare nos températures de gommes avant les relais, je devrais vous embaucher dans notre garage ! »`,
            effectsSummary: '+7 Hype Fans • +5 Complicité Ingénieur • +2 Réputation',
            effects: { fanHype: 7, engineerRelation: 5, reputation: 2 },
            headlineQuote: `« Nos secrets de gestion thermique restent bien gardés à l'usine ! »`,
          },
        ],
      },
      {
        key: 'q2-upgrades',
        contextBadge: 'QUESTION 2 / 2 • USINE & DÉVELOPPEMENT',
        question: `Les rivaux apportent des évolutions quasi à chaque course. Que peut-on attendre de l'usine de ${team.shortName} sur les prochaines manches ?`,
        options: [
          {
            id: 'q2-upg-hype',
            tone: 'SPONSOR',
            toneLabel: 'Teasing Ambitieux',
            text: `« Je ne peux pas tout révéler, mais ce que j'ai vu en soufflerie cette semaine va faire sourire nos fans et nos sponsors très bientôt ! »`,
            effectsSummary: '+8 Satisfaction Sponsors • +7 Hype Fans • +$0.4M Bonus (Manager)',
            effects: { sponsorRating: 8, fanHype: 7, budgetDelta: 0.4 },
            headlineQuote: `« Ce que j'ai vu en soufflerie cette semaine va faire beaucoup parler ! »`,
          },
          {
            id: 'q2-upg-humble',
            tone: 'TEAM',
            toneLabel: 'Soutien Usine',
            text: `« Les femmes et les hommes à l'usine travaillent jour et nuit sous le Cost Cap. On apporte des pièces uniquement quand les chiffres sont prouvés. »`,
            effectsSummary: '+8 Confiance Écurie • +5 Complicité Ingénieur',
            effects: { teamTrust: 8, engineerRelation: 5 },
            headlineQuote: `« À l'usine, on travaille jour et nuit avec une discipline remarquable. »`,
          },
          {
            id: 'q2-upg-push',
            tone: 'CONFIDENT',
            toneLabel: 'Mettre la Pression',
            text: `« Il faut accélérer. Nos adversaires ne nous attendent pas, et j'ai besoin d'une voiture capable de jouer devant tous les dimanches. »`,
            effectsSummary: '+7 Hype Médias • +3 Réputation • -5 Confiance Écurie',
            effects: { fanHype: 7, reputation: 3, teamTrust: -5 },
            headlineQuote: `« Il faut accélérer le développement : nos rivaux ne nous attendront pas ! »`,
          },
        ],
      },
      {
        key: 'q2-rivalry',
        contextBadge: 'QUESTION 2 / 2 • DUEL & PADDOCK',
        question: rivalDrv
          ? `Votre duel avec ${rivalDrv.firstName} ${rivalDrv.lastName} électrise le paddock cette saison. Y a-t-il de vraies tensions hors-piste entre vous ?`
          : `L'intensité dans le peloton monte d'un cran à chaque GP. La limite entre combat viril et contact est-elle respectée selon vous ?`,
        options: [
          {
            id: 'q2-riv-respect',
            tone: 'TEAM',
            toneLabel: 'Respect Sportif',
            text: rivalDrv
              ? `« Zéro animosité hors de la voiture. ${rivalDrv.lastName} est un compétiteur redoutable, c'est ce qui rend chaque dépassement encore meilleur. »`
              : `« Tant qu'on laisse la largeur d'une monoplace au freinage, j'adore ces batailles roue contre roue. »`,
            effectsSummary: '+6 Relation Coéquipier • +5 Confiance Écurie • +4 Sponsors',
            effects: { teammateRelation: 6, teamTrust: 5, sponsorRating: 4 },
            headlineQuote: `« Zéro rancune hors-piste, mais en piste personne ne lève le pied ! »`,
          },
          {
            id: 'q2-riv-fire',
            tone: 'CONFIDENT',
            toneLabel: 'Allumer la Mèche',
            text: rivalDrv
              ? `« S'il veut fermer la porte si tard au freinage, qu'il ne s'étonne pas de me voir dans ses rétros jusqu'au dernier tour ! »`
              : `« Certains pilotes oublient vite où sont leurs rétroviseurs. Je ne suis pas du genre à me laisser intimider ! »`,
            effectsSummary: '+11 Hype Fans • +4 Réputation • -6 Relation Coéquipier',
            effects: { fanHype: 11, reputation: 4, teammateRelation: -6 },
            headlineQuote: `« Qu'il ne s'étonne pas de me voir dans ses rétros jusqu'au dernier tour ! »`,
          },
          {
            id: 'q2-riv-cool',
            tone: 'HUMOR',
            toneLabel: 'Flegme Total',
            text: `« Les médias adorent fabriquer des dramas façon série Netflix ! Nous on se contente d'appuyer sur la pédale de droite. »`,
            effectsSummary: '+7 Hype Fans • +5 Sponsors • +40 XP',
            effects: { fanHype: 7, sponsorRating: 5, xpDelta: 40 },
            headlineQuote: `« Les médias adorent fabriquer du drama, nous on appuie sur la pédale de droite ! »`,
          },
        ],
      },
      {
        key: 'q2-garage',
        contextBadge: 'QUESTION 2 / 2 • COULISSES GARAGE',
        question: teammateName
          ? `Certains observateurs pensent que les réglages et priorités chez ${team.shortName} commencent à pencher d'un côté du garage face à ${teammateName}. Votre réaction ?`
          : `Vos sponsors scrutent de près l'exposition télévisée de ${team.shortName}. Quelle est votre priorité d'ici la prochaine manche ?`,
        options: [
          {
            id: 'q2-gar-unity',
            tone: 'TEAM',
            toneLabel: 'Front Uni',
            text: `« C'est de la pure fiction de paddock. On partage 100% de la télémétrie dans le garage et c'est ce qui fait progresser ${team.shortName}. »`,
            effectsSummary: '+8 Relation Coéquipier • +5 Complicité Ingénieur',
            effects: { teammateRelation: 8, engineerRelation: 5 },
            headlineQuote: `« On partage 100% de la télémétrie dans le garage, aucune tension chez nous. »`,
          },
          {
            id: 'q2-gar-alpha',
            tone: 'CONFIDENT',
            toneLabel: 'Revendiquer le Leadership',
            text: `« Le chronomètre ne ment jamais. Celui qui ramène les plus gros points mérite naturellement que l'équipe construise autour de lui. »`,
            effectsSummary: '+9 Hype Médias • +3 Réputation • -8 Relation Coéquipier',
            effects: { fanHype: 9, reputation: 3, teammateRelation: -8 },
            headlineQuote: `« Le chronomètre ne ment jamais : l'équipe doit construire autour du plus rapide. »`,
          },
          {
            id: 'q2-gar-biz',
            tone: 'SPONSOR',
            toneLabel: 'Message Partenaires',
            text: `« Nos partenaires voient surtout une écurie qui attaque et qui prend de la lumière à chaque Grand Prix. Le meilleur reste à venir ! »`,
            effectsSummary: '+9 Satisfaction Sponsors • +4 Hype Fans • +$0.2M Prime Perso',
            effects: { sponsorRating: 9, fanHype: 4, personalCashDelta: 0.2 },
            headlineQuote: `« Nos partenaires voient une équipe conquérante — le meilleur reste à venir ! »`,
          },
        ],
      },
    ];

    // Add Lifestyle / Business press follow-up if the player owns luxury items or investments!
    if (ownedLuxury.length > 0) {
      const topLux = ownedLuxury[ownedLuxury.length - 1];
      q2Pool.push({
        key: 'q2-lifestyle-lux',
        contextBadge: 'QUESTION 2 / 2 • PADDOCK & LIFESTYLE',
        question: `Les photos de votre récente acquisition (« ${topLux.name} ») ont fait le tour des réseaux sociaux cette semaine ! Craignez-vous qu'on vous reproche ce train de vie ?`,
        options: [
          {
            id: 'q2-lux-assume',
            tone: 'CONFIDENT',
            toneLabel: 'Assumer à 100%',
            text: `« Je travaille 300 jours par an à 330 km/h : j'ai le droit de profiter de ma réussite et de faire rêver les fans de Formule 1 ! »`,
            effectsSummary: '+11 Hype Fans • +4 Réputation • +5 Sponsors',
            effects: { fanHype: 11, reputation: 4, sponsorRating: 5 },
            headlineQuote: `« Je bosse 300 jours par an à 330 km/h : j'assume totalement mon style de vie ! »`,
          },
          {
            id: 'q2-lux-focus',
            tone: 'TEAM',
            toneLabel: 'Recentrer sur la Piste',
            text: `« C'est sympa hors des circuits, mais dès que je mets la visière, seul le travail avec ${engNick} et ${team.shortName} compte. »`,
            effectsSummary: '+6 Complicité Ingénieur • +6 Confiance Écurie',
            effects: { engineerRelation: 6, teamTrust: 6 },
            headlineQuote: `« Dès que je baisse la visière, seul le chronomètre existe. »`,
          },
          {
            id: 'q2-lux-invite',
            tone: 'HUMOR',
            toneLabel: 'Invitation Décontractée',
            text: `« Promis, si on signe un podium à la prochaine course, j'invite toute l'équipe et même les journalistes pour célébrer ! »`,
            effectsSummary: '+8 Hype Fans • +6 Harmonie • +6 Sponsors',
            effects: { fanHype: 8, teammateRelation: 6, sponsorRating: 6 },
            headlineQuote: `« Si on fait podium au prochain GP, j'invite tout le garage à célébrer ! »`,
          },
        ],
      });
    }

    if (ownedInvestments.length > 0) {
      const topInv = ownedInvestments[ownedInvestments.length - 1];
      const assetMeta = INVESTMENT_ASSETS.find((a) => a.id === topInv.assetId);
      if (assetMeta) {
        q2Pool.push({
          key: 'q2-lifestyle-biz',
          contextBadge: 'QUESTION 2 / 2 • BUSINESS & EMPIRE',
          question: `Vous développez déjà votre empire hors-piste avec « ${assetMeta.name} ». Préparez-vous déjà l'après-carrière ou est-ce une force mentale ?`,
          options: [
            {
              id: 'q2-biz-pitch',
              tone: 'SPONSOR',
              toneLabel: 'Esprit Entrepreneur (+Cash !)',
              text: `« Construire des projets ambitieux hors des circuits me rend encore plus fort en F1 — et mes partenaires adorent cette vision long terme ! »`,
              effectsSummary: '+$0.35M Bonus Business Perso • +9 Sponsors • +6 Hype',
              effects: { personalCashDelta: 0.35, sponsorRating: 9, fanHype: 6 },
              headlineQuote: `« Entreprendre hors des circuits me rend encore plus lucide dans le baquet. »`,
            },
            {
              id: 'q2-biz-balance',
              tone: 'TECHNICAL',
              toneLabel: 'Discipline Totale',
              text: `« J'ai une excellente équipe de gestion pour m'en occuper pendant la saison. Mon cerveau reste à 100% dédié à la télémétrie. »`,
              effectsSummary: '+6 Confiance Écurie • +5 Complicité Ingénieur • +45 XP',
              effects: { teamTrust: 6, engineerRelation: 5, xpDelta: 45 },
              headlineQuote: `« Mon esprit reste à 100% focalisé sur la télémétrie pendant les week-ends de course. »`,
            },
          ],
        });
      }
    }

    const pickedQ2 = pickFresh(q2Pool, recent);
    return {
      contextBadge: pickedQ2.contextBadge,
      question: pickedQ2.question,
      options: pickedQ2.options,
      key: pickedQ2.key,
    };
  };

  // ==========================================================
  // === DRIVER CAREER INTERVIEWS (BESPOKE SCENARIO BANK) ===
  // ==========================================================
  if (state.mode === 'driver' && state.playerDriverId) {
    const player = state.drivers.find((d) => d.id === state.playerDriverId)!;
    const teammate = state.drivers.find((d) => d.teamId === team.id && d.id !== player.id);
    const pRes = summary.results.find((r) => r.driverId === player.id);
    const tmRes = teammate ? summary.results.find((r) => r.driverId === teammate.id) : null;

    const won = Boolean(pRes && !pRes.dnf && pRes.position === 1);
    const podium = Boolean(pRes && !pRes.dnf && pRes.position <= 3);
    const dnf = Boolean(pRes?.dnf);
    const isMechDnf = dnf && /(moteur|hydraulique|boîte|ers|turbo|frein)/i.test(pRes?.dnfReason ?? '');
    const gainedLots = Boolean(pRes && !pRes.dnf && pRes.positionsGained >= 4);
    const wasWet = /(pluie|humide|orage|inter|wet)/i.test(summary.weatherSummary);
    const hadSc = summary.safetyCarCount >= 1;
    const beatTeammate = Boolean(pRes && tmRes && !pRes.dnf && (tmRes.dnf || pRes.position < tmRes.position));
    const outsidePoints = Boolean(pRes && !pRes.dnf && pRes.position > 10);
    const gapToP2 = summary.results[1]?.gapToLeader ?? 5;

    const candidates: {
      key: string;
      contextBadge: string;
      question: string;
      options: MediaOption[];
    }[] = [];

    if (won) {
      candidates.push({
        key: 'drv-win-thriller',
        contextBadge: `🏆 VICTOIRE AU ${summary.gpName.toUpperCase()} !`,
        question:
          gapToP2 < 2.5
            ? `Quelle victoire haletante à ${summary.gpName} avec seulement ${gapToP2.toFixed(2)}s d'avance ! Comment avez-vous gardé votre sang-froid dans les derniers tours ?`
            : `Victoire magistrale au ${summary.gpName} ! Vous avez semblé intouchable aujourd'hui. Est-ce votre plus beau dimanche en ${state.category} ?`,
        options: [
          {
            id: 'win-team',
            tone: 'TEAM',
            toneLabel: 'Dédier à l’Équipe & Ingénieur',
            text: `« Cette victoire appartient à ${engNick} et à chaque mécanicien de ${team.shortName}. La voiture était sur des rails du premier au dernier tour ! »`,
            effectsSummary: '+8 Complicité Ingénieur • +7 Confiance Écurie • +55 XP',
            effects: { engineerRelation: 8, teamTrust: 7, fanHype: 4, xpDelta: 55 },
            headlineQuote: `« La voiture était sur des rails — merci à ${engNick} et toute l'usine ! »`,
          },
          {
            id: 'win-king',
            tone: 'CONFIDENT',
            toneLabel: 'Message aux Rivaux',
            text: `« Quand on me donne une voiture pour me battre devant, je ne laisse aucune miette. Le message envoyé au championnat est limpide ! »`,
            effectsSummary: '+11 Hype Fans • +4 Réputation • -4 Coéquipier • +70 XP',
            effects: { fanHype: 11, reputation: 4, teammateRelation: -4, xpDelta: 70 },
            headlineQuote: `« Quand j'ai l'arme pour gagner, je ne laisse aucune miette à mes rivaux ! »`,
          },
          {
            id: 'win-champagne',
            tone: 'HUMOR',
            toneLabel: 'Célébration & Humour',
            text: `« Dans le dernier tour je chantais presque à la radio — ${engNick} a dû me dire de me taire pour franchir la ligne proprement ! »`,
            effectsSummary: '+9 Hype Fans • +6 Complicité Ingénieur • +5 Sponsors',
            effects: { fanHype: 9, engineerRelation: 6, sponsorRating: 5, xpDelta: 45 },
            headlineQuote: `« Je chantais presque dans le dernier tour, ${engNick} m'a recadré à la radio ! »`,
          },
          {
            id: 'win-sponsors',
            tone: 'SPONSOR',
            toneLabel: 'Foule & Partenaires',
            text: `« Entendre cette foule en bas du podium à ${summary.gpName}, c'est indescriptible ! Merci aux fans et à tous nos partenaires qui croient en nous. »`,
            effectsSummary: '+10 Satisfaction Sponsors • +6 Hype • +$0.3M Prime Perso',
            effects: { sponsorRating: 10, fanHype: 6, personalCashDelta: 0.3, reputation: 2 },
            headlineQuote: `« Entendre le public exploser sous le podium, c'est pour ça qu'on pilote ! »`,
          },
        ],
      });
    }

    if (dnf) {
      candidates.push(
        isMechDnf
          ? {
              key: 'drv-dnf-mech',
              contextBadge: `💥 ABANDON MÉCANIQUE (${pRes?.dnfReason?.toUpperCase()})`,
              question: `Cruelle désillusion : votre monoplace vous a lâché (${pRes?.dnfReason}) au ${summary.gpName}. La colère domine-t-elle envers la fiabilité de ${team.shortName} ?`,
              options: [
                {
                  id: 'dnfm-protect',
                  tone: 'TEAM',
                  toneLabel: 'Protéger les Mécanos',
                  text: `« C'est dur à avaler, mais on gagne et on perd ensemble. Les gars dans le garage sont encore plus déçus que moi, on va régler ce souci ensemble. »`,
                  effectsSummary: '+8 Confiance Écurie • +7 Complicité Ingénieur • +40 XP',
                  effects: { teamTrust: 8, engineerRelation: 7, xpDelta: 40 },
                  headlineQuote: `« On gagne et on perd ensemble : personne ne lâche dans ce garage. »`,
                },
                {
                  id: 'dnfm-angry',
                  tone: 'CONFIDENT',
                  toneLabel: 'Coup de Gueule',
                  text: `« Ce n'est pas acceptable à ce niveau ! On laisse filer des points gratuits pendant que nos rivaux en profitent. L'usine doit réagir immédiatement. »`,
                  effectsSummary: '+9 Hype Médias • +2 Réputation • -8 Confiance Écurie',
                  effects: { fanHype: 9, reputation: 2, teamTrust: -8, engineerRelation: -4 },
                  headlineQuote: `« Ce manque de fiabilité est inacceptable à ce niveau ! »`,
                },
                {
                  id: 'dnfm-tech',
                  tone: 'TECHNICAL',
                  toneLabel: 'Rester Positif sur le Rythme',
                  text: `« Avant la casse, nos chronos sur les relais moyens étaient super solides. Je préfère une voiture rapide à fiabiliser qu'une voiture lente ! »`,
                  effectsSummary: '+6 Complicité Ingénieur • +5 Sponsors • +55 XP',
                  effects: { engineerRelation: 6, sponsorRating: 5, xpDelta: 55 },
                  headlineQuote: `« Je préfère une voiture très rapide à fiabiliser qu'une voiture lente ! »`,
                },
                {
                  id: 'dnfm-humor',
                  tone: 'HUMOR',
                  toneLabel: 'Ironie (Style Kimi)',
                  text: `« Au moins j'ai économisé mes pneus pour la prochaine course et je suis rentré au paddock avant les bouchons ! »`,
                  effectsSummary: '+8 Hype Fans • +3 Sponsors • +2 Réputation',
                  effects: { fanHype: 8, sponsorRating: 3, reputation: 2 },
                  headlineQuote: `« Au moins je suis rentré au paddock avant les bouchons ! »`,
                },
              ],
            }
          : {
              key: 'drv-dnf-crash',
              contextBadge: `🚨 ABANDON SUR INCIDENT (${pRes?.dnfReason?.toUpperCase()})`,
              question: `Fin de course brutale au ${summary.gpName} (${pRes?.dnfReason}) ! Comment expliquez-vous cet incident à chaud ?`,
              options: [
                {
                  id: 'dnfc-own',
                  tone: 'TEAM',
                  toneLabel: 'Assumer & S’excuser',
                  text: `« Je m'excuse auprès de toute l'équipe et des mécaniciens qui vont devoir reconstruire la voiture. J'ai poussé un poil au-delà de la limite. »`,
                  effectsSummary: '+7 Confiance Écurie • +6 Complicité Ingénieur • +60 XP',
                  effects: { teamTrust: 7, engineerRelation: 6, xpDelta: 60 },
                  headlineQuote: `« Je présente mes excuses aux mécaniciens, j'ai franchi la limite. »`,
                },
                {
                  id: 'dnfc-racing',
                  tone: 'CONFIDENT',
                  toneLabel: 'Fait de Course / Combat',
                  text: `« Si tu ne tentes jamais le trou qui s'ouvre, tu n'es plus un pilote de course. Aujourd'hui ça n'est pas passé, demain ça passera ! »`,
                  effectsSummary: '+10 Hype Fans • +3 Réputation • -4 Confiance Écurie',
                  effects: { fanHype: 10, reputation: 3, teamTrust: -4 },
                  headlineQuote: `« Si tu ne tentes pas l'ouverture, tu n'as rien à faire en F1 ! »`,
                },
                {
                  id: 'dnfc-data',
                  tone: 'TECHNICAL',
                  toneLabel: 'Analyser la Perte d’Appui',
                  text: `« J'ai perdu brutalement l'arrière dans l'air sale en freinant sur la bosse. On va regarder les datas avec ${engNick} pour verrouiller le train arrière. »`,
                  effectsSummary: '+6 Complicité Ingénieur • +4 Sponsors • +50 XP',
                  effects: { engineerRelation: 6, sponsorRating: 4, xpDelta: 50 },
                  headlineQuote: `« Une perte soudaine d'appui dans l'air sale, on va corriger ça sur les datas. »`,
                },
              ],
            }
      );
    }

    if (podium && !won) {
      candidates.push({
        key: 'drv-podium-charge',
        contextBadge: `🥂 PODIUM P${pRes?.position} AU ${summary.gpName.toUpperCase()} !`,
        question: `Magnifique podium (P${pRes?.position}) aujourd'hui ! Sentez-vous que la victoire n'est plus qu'une question de semaines avec ${team.shortName} ?`,
        options: [
          {
            id: 'pod-hungry',
            tone: 'CONFIDENT',
            toneLabel: 'Affamé de Victoire',
            text: `« Le champagne c'est génial, mais la marche la plus haute m'obsède déjà. On se rapproche dangereusement des leaders ! »`,
            effectsSummary: '+9 Hype Fans • +3 Réputation • +65 XP',
            effects: { fanHype: 9, reputation: 3, xpDelta: 65 },
            headlineQuote: `« Le podium c'est bien, mais la victoire m'obsède déjà ! »`,
          },
          {
            id: 'pod-eng',
            tone: 'TECHNICAL',
            toneLabel: 'Saluer le Setup & Stratégie',
            text: `« Ce podium, on l'a construit dès les essais libres avec ${engNick}. Notre équilibre en fin de relais nous a permis de faire la différence. »`,
            effectsSummary: '+8 Complicité Ingénieur • +6 Confiance Écurie • +50 XP',
            effects: { engineerRelation: 8, teamTrust: 6, xpDelta: 50 },
            headlineQuote: `« Ce podium s'est gagné dès les essais libres avec ${engNick}. »`,
          },
          {
            id: 'pod-sponsors',
            tone: 'SPONSOR',
            toneLabel: 'Mettre en Avant les Partenaires',
            text: `« Offrir un trophée à ${team.shortName} et à tous nos partenaires devant ce public, c'est une récompense immense pour tout le monde ! »`,
            effectsSummary: '+10 Sponsors • +5 Hype • +$0.2M Prime Perso',
            effects: { sponsorRating: 10, fanHype: 5, personalCashDelta: 0.2 },
            headlineQuote: `« Ramener ce trophée pour nos fans et partenaires, c'est immense ! »`,
          },
          {
            id: 'pod-fun',
            tone: 'HUMOR',
            toneLabel: 'Détendu',
            text: `« J'ai dû retenir mes bras sur les 5 derniers tours tellement j'avais envie de fêter ça ! Ce soir, c'est moi qui paie le dîner au garage. »`,
            effectsSummary: '+7 Hype Fans • +6 Coéquipier • +5 Complicité Ingénieur',
            effects: { fanHype: 7, teammateRelation: 6, engineerRelation: 5 },
            headlineQuote: `« Ce soir, c'est moi qui invite tout le garage pour fêter ce podium ! »`,
          },
        ],
      });
    }

    if (gainedLots && !won) {
      candidates.push({
        key: 'drv-comeback',
        contextBadge: `⚡ REMONTADA (+${pRes?.positionsGained} PLACES !)`,
        question: `Quel spectacle ! Parti P${pRes?.gridPosition} et à l'arrivée P${pRes?.position} avec ${pRes?.overtakesMade} dépassement(s) ! Vous vous êtes régalé dans le peloton ?`,
        options: [
          {
            id: 'cmb-show',
            tone: 'CONFIDENT',
            toneLabel: 'Roi du Dépassement',
            text: `« J'adore remonter le peloton ! Chaque freinage tardif au bout de la zone DRS était un pur régal — c'est pour ces bagarres que je cours ! »`,
            effectsSummary: '+10 Hype Fans • +4 Réputation • +70 XP',
            effects: { fanHype: 10, reputation: 4, xpDelta: 70 },
            headlineQuote: `« Remonter tout le peloton au freinage tardif, c'est un pur régal ! »`,
          },
          {
            id: 'cmb-strat',
            tone: 'TECHNICAL',
            toneLabel: 'Créditer la Stratégie',
            text: `« L'undercut appelé par ${engNick} nous a ouvert de l'air libre au moment parfait. On a sauvé notre week-end grâce à l'intelligence tactique ! »`,
            effectsSummary: '+8 Complicité Ingénieur • +6 Confiance Écurie • +55 XP',
            effects: { engineerRelation: 8, teamTrust: 6, xpDelta: 55 },
            headlineQuote: `« L'undercut de ${engNick} a transformé notre dimanche ! »`,
          },
          {
            id: 'cmb-quali',
            tone: 'TEAM',
            toneLabel: 'Objectif Meilleure Qualif',
            text: `« C'est super fun de doubler, mais si on se qualifie mieux samedi avec ${team.shortName}, on joue directement le top 3 dès le virage 1 ! »`,
            effectsSummary: '+6 Confiance Écurie • +5 Sponsors • +50 XP',
            effects: { teamTrust: 6, sponsorRating: 5, xpDelta: 50 },
            headlineQuote: `« Avec une meilleure qualif samedi, on se battra directement devant ! »`,
          },
        ],
      });
    }

    if (wasWet && !dnf) {
      candidates.push({
        key: 'drv-wet-chaos',
        contextBadge: `🌧️ COURSE SOUS LA PLUIE (${summary.weatherSummary})`,
        question: `Conditions piégeuses aujourd'hui (${summary.weatherSummary}) ! Qu'est-ce qui a été le plus difficile : lire l'adhérence ou choisir le bon tour pour chausser les Inter/Slicks ?`,
        options: [
          {
            id: 'wet-instinct',
            tone: 'CONFIDENT',
            toneLabel: 'Instinct sous la Pluie',
            text: `« Sous la pluie, la voiture compte moins et le pilotage pur reprend ses droits. J'adore sentir la piste virage après virage ! »`,
            effectsSummary: '+9 Hype Fans • +3 Réputation • +65 XP',
            effects: { fanHype: 9, reputation: 3, xpDelta: 65 },
            headlineQuote: `« Sous la pluie, c'est le pilotage pur qui reprend ses droits ! »`,
          },
          {
            id: 'wet-radar',
            tone: 'TECHNICAL',
            toneLabel: 'Duo avec le Mur',
            text: `« Sans les infos radar de ${engNick}, c'est la roulette russe. Notre communication sur l'état des secteurs S1 et S2 a été décisive. »`,
            effectsSummary: '+9 Complicité Ingénieur • +5 Confiance Écurie • +50 XP',
            effects: { engineerRelation: 9, teamTrust: 5, xpDelta: 50 },
            headlineQuote: `« Notre dialogue météo avec ${engNick} a fait toute la différence. »`,
          },
          {
            id: 'wet-humor',
            tone: 'HUMOR',
            toneLabel: 'Humour Humide',
            text: `« À un moment je voyais surtout des gerbes d'eau dans la visière et je priais pour que le virage tourne encore au même endroit ! »`,
            effectsSummary: '+8 Hype Fans • +5 Sponsors • +35 XP',
            effects: { fanHype: 8, sponsorRating: 5, xpDelta: 35 },
            headlineQuote: `« Je priais pour que le virage tourne encore au même endroit dans les gerbes d'eau ! »`,
          },
        ],
      });
    }

    if (hadSc && !dnf) {
      candidates.push({
        key: 'drv-sc-drama',
        contextBadge: `🚨 CHAOS SAFETY CAR (${summary.safetyCarCount}x SC)`,
        question: `La Safety Car a totalement relancé le ${summary.gpName} ! Comment avez-vous géré les relances avec des pneus refroidis et le peloton collé derrière vous ?`,
        options: [
          {
            id: 'sc-nerves',
            tone: 'CONFIDENT',
            toneLabel: 'Nerfs d’Acier',
            text: `« Les relances, c'est là que tu vois qui garde les nerfs solides. J'ai mis les freins en température au max et attaqué dès le drapeau vert ! »`,
            effectsSummary: '+8 Hype Fans • +3 Réputation • +60 XP',
            effects: { fanHype: 8, reputation: 3, xpDelta: 60 },
            headlineQuote: `« Les relances sous Safety Car, c'est le test ultime des nerfs ! »`,
          },
          {
            id: 'sc-pit',
            tone: 'TECHNICAL',
            toneLabel: 'Réactivité Stratégique',
            text: `« On avait anticipé la fenêtre Safety Car dans le briefing du matin avec ${engNick}. Tout le monde a réagi en deux secondes chrono ! »`,
            effectsSummary: '+8 Complicité Ingénieur • +6 Confiance Écurie • +45 XP',
            effects: { engineerRelation: 8, teamTrust: 6, xpDelta: 45 },
            headlineQuote: `« Le mur des stands a réagi en deux secondes chrono sous Safety Car ! »`,
          },
          {
            id: 'sc-show',
            tone: 'SPONSOR',
            toneLabel: 'Spectacle F1',
            text: `« Ce sont exactement ces rebondissements qui collent des millions de fans devant leur écran ! Super exposition pour ${team.shortName}. »`,
            effectsSummary: '+8 Sponsors • +5 Hype Fans • +35 XP',
            effects: { sponsorRating: 8, fanHype: 5, xpDelta: 35 },
            headlineQuote: `« Ces relances sous Safety Car offrent un show incroyable aux fans ! »`,
          },
        ],
      });
    }

    if (beatTeammate && teammate && !won) {
      candidates.push({
        key: 'drv-beat-tm',
        contextBadge: `DUEL INTERNE : DEVANT ${teammate.code}`,
        question: `Vous devancez encore ${teammate.firstName} ${teammate.lastName} aujourd'hui (P${pRes?.position} vs ${tmRes?.dnf ? 'DNF' : `P${tmRes?.position}`}). Prenez-vous l'ascendant psychologique chez ${team.shortName} ?`,
        options: [
          {
            id: 'btm-respect',
            tone: 'TEAM',
            toneLabel: 'Collectif & Classe',
            text: `« ${teammate.firstName} me pousse à être meilleur chaque matin. Le vrai adversaire, ce sont les autres écuries, pas l'autre côté du garage. »`,
            effectsSummary: '+8 Relation Coéquipier • +6 Confiance Écurie • +45 XP',
            effects: { teammateRelation: 8, teamTrust: 6, xpDelta: 45 },
            headlineQuote: `« ${teammate.firstName} me tire vers le haut, notre cible ce sont les autres écuries. »`,
          },
          {
            id: 'btm-alpha',
            tone: 'CONFIDENT',
            toneLabel: 'Assumer le Leadership',
            text: `« Ton coéquipier est toujours le premier pilote que tu dois battre en F1. Aujourd'hui j'ai fait le boulot, et je compte bien continuer ! »`,
            effectsSummary: '+10 Hype Médias • +4 Réputation • -7 Coéquipier • +60 XP',
            effects: { fanHype: 10, reputation: 4, teammateRelation: -7, xpDelta: 60 },
            headlineQuote: `« En F1, ton coéquipier est la première référence — et j'ai répondu présent ! »`,
          },
          {
            id: 'btm-setup',
            tone: 'TECHNICAL',
            toneLabel: 'Direction de Setup',
            text: `« On a trouvé une fenêtre d'équilibre avant qui colle parfaitement à mon pilotage avec ${engNick}. C'est ça qui fait les deux dixièmes au tour. »`,
            effectsSummary: '+7 Complicité Ingénieur • +3 Réputation • +55 XP',
            effects: { engineerRelation: 7, reputation: 3, xpDelta: 55 },
            headlineQuote: `« Notre direction de réglages avec ${engNick} commence vraiment à payer. »`,
          },
        ],
      });
    }

    if (outsidePoints && !dnf) {
      candidates.push({
        key: 'drv-tough-day',
        contextBadge: `P${pRes?.position} • DIMANCHE DIFFICILE`,
        question: `Pas de points aujourd'hui à ${summary.gpName} (P${pRes?.position}). Qu'a-t-il manqué à la ${team.shortName} pour accrocher le top 10 ?`,
        options: [
          {
            id: 'tgh-honest',
            tone: 'TECHNICAL',
            toneLabel: 'Lucidité & Travail',
            text: `« On manquait de traction en sortie de virages lents et on a trop vite surchauffé l'arrière. On va décortiquer la télémétrie dès ce soir avec ${engNick}. »`,
            effectsSummary: '+8 Complicité Ingénieur • +5 Confiance Écurie • +65 XP',
            effects: { engineerRelation: 8, teamTrust: 5, xpDelta: 65 },
            headlineQuote: `« On manquait de traction à l'arrière — on retourne immédiatement dans les datas. »`,
          },
          {
            id: 'tgh-fire',
            tone: 'CONFIDENT',
            toneLabel: 'Revanche Immédiate',
            text: `« Je déteste finir hors des points. Croyez-moi, je vais passer la semaine au simulateur et revenir le couteau entre les dents au prochain GP ! »`,
            effectsSummary: '+8 Hype Fans • +3 Réputation • +60 XP',
            effects: { fanHype: 8, reputation: 3, xpDelta: 60 },
            headlineQuote: `« Je déteste rentrer bredouille : on va revenir le couteau entre les dents ! »`,
          },
          {
            id: 'tgh-thank',
            tone: 'SPONSOR',
            toneLabel: 'Rassurer Sponsors & Fans',
            text: `« Une saison de F1 est un marathon. Merci aux supporters et aux partenaires qui restent derrière nous même dans les week-ends plus rudes. »`,
            effectsSummary: '+8 Satisfaction Sponsors • +5 Confiance Écurie • +4 Hype',
            effects: { sponsorRating: 8, teamTrust: 5, fanHype: 4 },
            headlineQuote: `« Une saison est un marathon, merci à tous ceux qui restent derrière nous. »`,
          },
        ],
      });
    }

    // Solid points / general versatile scenarios so pool is always rich
    candidates.push(
      {
        key: 'drv-solid-pace',
        contextBadge: `P${pRes?.position ?? '-'} AU ${summary.gpName.toUpperCase()}`,
        question: `Une course propre et engagée aujourd'hui à ${summary.gpName} (P${pRes?.position}). Qu'est-ce qui vous a le plus surpris dans le comportement de la voiture ?`,
        options: [
          {
            id: 'sol-eng',
            tone: 'TECHNICAL',
            toneLabel: 'Sensations & Télémétrie',
            text: `« En air libre, l'équilibre était super sain sur les gommes dures. C'est dans le trafic que nos freins chauffaient un peu — ${engNick} a déjà des idées. »`,
            effectsSummary: '+7 Complicité Ingénieur • +5 Confiance Écurie • +55 XP',
            effects: { engineerRelation: 7, teamTrust: 5, xpDelta: 55 },
            headlineQuote: `« En air libre, notre rythme sur les durs était très prometteur. »`,
          },
          {
            id: 'sol-ambition',
            tone: 'CONFIDENT',
            toneLabel: 'Viser Plus Haut',
            text: `« On prend les points, mais je ne suis pas venu en ${state.category} pour me contenter de ça. On a le potentiel pour bousculer les gros bras ! »`,
            effectsSummary: '+8 Hype Fans • +3 Réputation • +55 XP',
            effects: { fanHype: 8, reputation: 3, xpDelta: 55 },
            headlineQuote: `« On prend les points, mais mon ambition est de bousculer le sommet de la grille ! »`,
          },
          {
            id: 'sol-team',
            tone: 'TEAM',
            toneLabel: 'Saluer les Arrêts Stands',
            text: `« Un énorme bravo aux mécanos sur les pit stops aujourd'hui ! C'est ce genre d'exécution propre qui fait grimper ${team.shortName} au classement constructeurs. »`,
            effectsSummary: '+7 Confiance Écurie • +6 Relation Coéquipier • +40 XP',
            effects: { teamTrust: 7, teammateRelation: 6, xpDelta: 40 },
            headlineQuote: `« Nos mécaniciens ont été impériaux aux stands aujourd'hui ! »`,
          },
          {
            id: 'sol-fans',
            tone: 'SPONSOR',
            toneLabel: 'Ambiance & Partenaires',
            text: `« Les tribunes étaient pleines dès le vendredi à ${summary.gpName} ! C'est un vrai privilège de rouler pour ces fans et nos partenaires. »`,
            effectsSummary: '+9 Sponsors • +6 Hype Fans • +35 XP',
            effects: { sponsorRating: 9, fanHype: 6, xpDelta: 35 },
            headlineQuote: `« Rouler devant des tribunes pleines dès le vendredi donne un supplément d'âme. »`,
          },
        ],
      },
      {
        key: 'drv-physical-toll',
        contextBadge: `EXIGENCE PHYSIQUE • ${summary.gpName.toUpperCase()}`,
        question: `On vous a vu marqué physiquement à la sortie du baquet après ${summary.gpName}. À quel point la chaleur et les G latéraux ont-ils compté en fin de course ?`,
        options: [
          {
            id: 'phy-beast',
            tone: 'CONFIDENT',
            toneLabel: 'Condition Athlétique',
            text: `« J'ai bossé comme un fou cet hiver pour tenir ces 20 derniers tours à bloc ! C'est justement quand les autres fatiguent que je fais la différence. »`,
            effectsSummary: '+8 Hype Fans • +3 Réputation • +65 XP',
            effects: { fanHype: 8, reputation: 3, xpDelta: 65 },
            headlineQuote: `« C'est dans les 20 derniers tours, quand ça devient dur, que je fais la différence ! »`,
          },
          {
            id: 'phy-humor',
            tone: 'HUMOR',
            toneLabel: 'Humour Cockpit',
            text: `« J'ai dû perdre trois kilos dans le cockpit — autant dire que je mérite un énorme burger ce soir avant le vol retour ! »`,
            effectsSummary: '+9 Hype Fans • +5 Sponsors • +40 XP',
            effects: { fanHype: 9, sponsorRating: 5, xpDelta: 40 },
            headlineQuote: `« Trois kilos perdus dans le cockpit : j'ai clairement mérité mon burger ce soir ! »`,
          },
          {
            id: 'phy-focus',
            tone: 'TEAM',
            toneLabel: 'Concentration Radio',
            text: `« Quand la fatigue arrive, entendre la voix calme de ${engNick} pour gérer l'ERS et les freins aide énormément à ne faire aucune erreur. »`,
            effectsSummary: '+8 Complicité Ingénieur • +5 Confiance Écurie • +45 XP',
            effects: { engineerRelation: 8, teamTrust: 5, xpDelta: 45 },
            headlineQuote: `« La voix calme de ${engNick} dans le final m'a évité la moindre erreur. »`,
          },
        ],
      }
    );

    const chosenQ1 = pickFresh(candidates, recent);
    const chosenQ2 = buildFollowUp(teammate ? `${teammate.firstName} ${teammate.lastName}` : null);

    return {
      id: `int-${chosenQ1.key}-${summary.season}-${summary.round}`,
      outlet: outlet.name,
      journalist: outlet.journalist,
      round: summary.round,
      contextBadge: chosenQ1.contextBadge,
      question: chosenQ1.question,
      options: chosenQ1.options,
      followUp: {
        contextBadge: chosenQ2.contextBadge,
        question: chosenQ2.question,
        options: chosenQ2.options,
      },
    };
  }

  // ==========================================================
  // === MANAGER / TEAM PRINCIPAL INTERVIEWS ===
  // ==========================================================
  const teamRes = summary.results.filter((r) => r.teamId === team.id);
  const bestPos = teamRes.length > 0 ? Math.min(...teamRes.map((r) => (r.dnf ? 22 : r.position))) : 20;
  const totalPts = teamRes.reduce((s, r) => s + r.points, 0);
  const hasDnf = teamRes.some((r) => r.dnf);
  const doublePoints = teamRes.length >= 2 && teamRes.every((r) => !r.dnf && r.position <= 10);
  const wasWet = /(pluie|humide|orage|inter|wet)/i.test(summary.weatherSummary);

  const mgrCandidates: {
    key: string;
    contextBadge: string;
    question: string;
    options: MediaOption[];
  }[] = [];

  if (bestPos === 1) {
    mgrCandidates.push({
      key: 'mgr-win',
      contextBadge: `🏆 VICTOIRE ÉCURIE — ${team.shortName.toUpperCase()} !`,
      question: `Victoire retentissante pour ${team.name} au ${summary.gpName} ! Est-ce le triomphe de votre stratégie sur le mur des stands ou du travail R&D à l'usine ?`,
      options: [
        {
          id: 'mw-factory',
          tone: 'TEAM',
          toneLabel: 'Hommage à l’Usine',
          text: `« C'est 100% la victoire des 900 personnes à l'usine et de nos stratèges ! Tout le monde a exécuté un week-end parfait sous pression. »`,
          effectsSummary: '+9 Confiance Conseil • +7 Complicité Ingénieur • +6 Harmonie',
          effects: { teamTrust: 9, engineerRelation: 7, teammateRelation: 6 },
          headlineQuote: `« C'est la victoire de nos 900 collaborateurs à l'usine ! »`,
        },
        {
          id: 'mw-sponsors',
          tone: 'SPONSOR',
          toneLabel: 'Triomphe Commercial',
          text: `« Quelle vitrine planétaire pour nos sponsors titres ! Mon téléphone n'arrête déjà plus de vibrer avec de nouvelles marques intéressées. »`,
          effectsSummary: '+11 Sponsors • +$1.5M Budget Écurie • +$0.35M Prime Perso',
          effects: { sponsorRating: 11, budgetDelta: 1.5, personalCashDelta: 0.35, fanHype: 6 },
          headlineQuote: `« Mon téléphone explose déjà : tout le monde veut s'associer à ${team.shortName} ! »`,
        },
        {
          id: 'mw-rivals',
          tone: 'CONFIDENT',
          toneLabel: 'Avertissement au Paddock',
          text: `« Certains doutaient de notre concept technique cet hiver. Aujourd'hui on leur a répondu sur la piste, et on a encore de la marge ! »`,
          effectsSummary: '+11 Hype Médias • +5 Confiance Conseil • +4 Sponsors',
          effects: { fanHype: 11, teamTrust: 5, sponsorRating: 4 },
          headlineQuote: `« On a répondu aux sceptiques sur la piste, et on a encore de la marge ! »`,
        },
        {
          id: 'mw-champagne',
          tone: 'HUMOR',
          toneLabel: 'Célébration Paddock',
          text: `« Ce soir tout le garage a droit au champagne et à une grasse matinée… enfin jusqu'à 8h, car le travail continue déjà pour la suite ! »`,
          effectsSummary: '+8 Hype Fans • +6 Harmonie • +5 Sponsors',
          effects: { fanHype: 8, teammateRelation: 6, sponsorRating: 5 },
          headlineQuote: `« Grasse matinée autorisée demain jusqu'à 8h pour célébrer cette victoire ! »`,
        },
      ],
    });
  }

  if (hasDnf) {
    mgrCandidates.push({
      key: 'mgr-dnf',
      contextBadge: `🚨 ABANDON COÛTEUX POUR ${team.shortName.toUpperCase()}`,
      question: `Un abandon vient amputer votre récolte de points à ${summary.gpName} (${totalPts} pts). Le conseil d'administration s'inquiète-t-il de la facture pièces sous le Cost Cap ?`,
      options: [
        {
          id: 'md-calm',
          tone: 'TECHNICAL',
          toneLabel: 'Rassurer sur le Cost Cap',
          text: `« Nous avons budgété une marge sécurité pour les pièces de rechange. La priorité absolue est d'identifier la cause racine avec nos ingénieurs. »`,
          effectsSummary: '+7 Confiance Conseil • +6 Complicité Ingénieur',
          effects: { teamTrust: 7, engineerRelation: 6 },
          headlineQuote: `« Notre marge Cost Cap est sous contrôle, on analyse déjà la cause racine. »`,
        },
        {
          id: 'md-tough',
          tone: 'CONFIDENT',
          toneLabel: 'Recadrage Ferme',
          text: `« En Formule 1, chaque abandon coûte des millions au classement constructeurs. On va faire un débriefing très franc lundi matin à l'usine. »`,
          effectsSummary: '+8 Hype Médias • +4 Confiance Conseil • -5 Harmonie Pilotes',
          effects: { fanHype: 8, teamTrust: 4, teammateRelation: -5 },
          headlineQuote: `« Lundi matin à l'usine, le débriefing sera très franc. »`,
        },
        {
          id: 'md-unite',
          tone: 'TEAM',
          toneLabel: 'Faire Bloc',
          text: `« La course automobile est impitoyable. Je préfère voir une équipe qui prend des risques pour gagner qu'une équipe qui joue petit bras. »`,
          effectsSummary: '+7 Harmonie Pilotes • +5 Hype Fans • +4 Sponsors',
          effects: { teammateRelation: 7, fanHype: 5, sponsorRating: 4 },
          headlineQuote: `« Je préfère une équipe audacieuse qui attaque plutôt que de jouer petit bras. »`,
        },
        {
          id: 'md-sponsor-reassure',
          tone: 'SPONSOR',
          toneLabel: 'Rassurer les Sponsors',
          text: `« Nos partenaires savent que la F1 est faite de hauts et de bas. Ce qui compte, c'est notre rythme intrinsèque et la réaction dès la prochaine manche. »`,
          effectsSummary: '+9 Sponsors • +5 Confiance Conseil • +3 Hype',
          effects: { sponsorRating: 9, teamTrust: 5, fanHype: 3 },
          headlineQuote: `« Notre rythme intrinsèque est excellent, on rebondira dès la prochaine manche. »`,
        },
      ],
    });
  }

  if (doublePoints) {
    mgrCandidates.push({
      key: 'mgr-double-pts',
      contextBadge: `✅ DOUBLE TOP 10 (${totalPts} PTS !)`,
      question: `Vos deux monoplaces terminent dans les points au ${summary.gpName} (${totalPts} pts) ! Est-ce la régularité qui va faire la différence au championnat constructeurs ?`,
      options: [
        {
          id: 'mdp-duo',
          tone: 'TEAM',
          toneLabel: 'Saluer le Duo de Pilotes',
          text: `« Avoir deux pilotes capables de marquer gros chaque dimanche est notre plus grande force. Leur entente tire toute l'écurie vers le haut ! »`,
          effectsSummary: '+9 Harmonie Pilotes • +7 Confiance Conseil • +5 Sponsors',
          effects: { teammateRelation: 9, teamTrust: 7, sponsorRating: 5 },
          headlineQuote: `« Notre duo de pilotes est l'un des plus homogènes du plateau ! »`,
        },
        {
          id: 'mdp-biz',
          tone: 'SPONSOR',
          toneLabel: 'Capitaliser en Business',
          text: `« Deux voitures dans le top 10, c'est un temps d'antenne maximal pour nos partenaires ! Les primes constructeurs vont directement financer la R&D. »`,
          effectsSummary: '+10 Sponsors • +$1.2M Budget Écurie • +4 Hype',
          effects: { sponsorRating: 10, budgetDelta: 1.2, fanHype: 4 },
          headlineQuote: `« Ces points financent directement nos prochaines évolutions soufflerie ! »`,
        },
        {
          id: 'mdp-tech',
          tone: 'TECHNICAL',
          toneLabel: 'Corrélation Soufflerie',
          text: `« Les datas des deux voitures confirment une corrélation CFD remarquable. On sait exactement quel département pousser pour la suite. »`,
          effectsSummary: '+8 Confiance Conseil • +6 Complicité Ingénieur',
          effects: { engineerRelation: 8, teamTrust: 6 },
          headlineQuote: `« La corrélation entre la soufflerie et la piste est quasi parfaite. »`,
        },
        {
          id: 'mdp-bonus',
          tone: 'TEAM',
          toneLabel: 'Prime & Unité Usine',
          text: `« Ce double résultat est celui des centaines de personnes restées à l'usine ce week-end. Toute l'équipe va savourer cette soirée ! »`,
          effectsSummary: '+9 Confiance Conseil • +7 Harmonie • +5 Hype',
          effects: { teamTrust: 9, teammateRelation: 7, fanHype: 5 },
          headlineQuote: `« Ce double résultat appartient avant tout à nos équipes à l'usine. »`,
        },
        {
          id: 'mdp-warning',
          tone: 'CONFIDENT',
          toneLabel: 'Objectif Podiums',
          text: `« Très satisfait, mais on ne va pas s'enflammer : je veux que ce niveau de performance devienne notre minimum syndical ! »`,
          effectsSummary: '+8 Hype Médias • +4 Sponsors • +3 Confiance Conseil',
          effects: { fanHype: 8, sponsorRating: 4, teamTrust: 3 },
          headlineQuote: `« Je veux que ce doublé dans les points devienne notre nouvelle norme. »`,
        },
      ],
    });
  }

  if (wasWet) {
    mgrCandidates.push({
      key: 'mgr-wet',
      contextBadge: `🌧️ STRATÉGIE SOUS LA PLUIE`,
      question: `Quelle loterie météo aujourd'hui (${summary.weatherSummary}) ! Quelle a été la décision la plus stressante sur votre mur des stands ?`,
      options: [
        {
          id: 'mwet-wall',
          tone: 'TECHNICAL',
          toneLabel: 'Féliciter le Mur',
          text: `« Nos stratèges et ${engNick} ont gardé un calme olympien devant le radar météo. On n'a jamais paniqué sur les arrêts aux stands. »`,
          effectsSummary: '+9 Complicité Ingénieur • +6 Confiance Conseil',
          effects: { engineerRelation: 9, teamTrust: 6 },
          headlineQuote: `« Un calme olympien sur le mur des stands malgré les averses ! »`,
        },
        {
          id: 'mwet-humor',
          tone: 'HUMOR',
          toneLabel: 'Humour Team Principal',
          text: `« J'ai dû prendre dix ans d'âge en quinze tours ! Mais c'est pour cette adrénaline qu'on aime diriger une écurie de F1. »`,
          effectsSummary: '+9 Hype Médias • +6 Sponsors • +4 Harmonie',
          effects: { fanHype: 9, sponsorRating: 6, teammateRelation: 4 },
          headlineQuote: `« J'ai pris dix ans d'âge en quinze tours sous la pluie ! »`,
        },
        {
          id: 'mwet-drivers',
          tone: 'TEAM',
          toneLabel: 'Bravo aux Pilotes',
          text: `« On peut avoir le meilleur radar du monde, ce sont nos deux pilotes qui ont gardé la monoplace hors du mur dans l'eau stagnante. »`,
          effectsSummary: '+10 Harmonie Pilotes • +5 Confiance Conseil • +4 Hype',
          effects: { teammateRelation: 10, teamTrust: 5, fanHype: 4 },
          headlineQuote: `« Nos pilotes ont livré un récital d'équilibre dans ces conditions pièges. »`,
        },
        {
          id: 'mwet-risk',
          tone: 'CONFIDENT',
          toneLabel: 'Pari Stratégique Assumé',
          text: `« En Formule 1, jouer petit bras ne paie jamais sous la pluie. On a pris des risques assumés sur le crossover Inter/Slick ! »`,
          effectsSummary: '+8 Hype Fans • +6 Sponsors • +$0.8M Bonus Média',
          effects: { fanHype: 8, sponsorRating: 6, budgetDelta: 0.8 },
          headlineQuote: `« En F1, la prudence ne rapporte rien : on a assumé nos paris météo ! »`,
        },
      ],
    });
  }

  // Brand-new Rich Manager Scenarios (4 choices each!)
  mgrCandidates.push(
    {
      key: 'mgr-cost-cap',
      contextBadge: `💼 COST CAP & RESSOURCES ${state.season}`,
      question: `La presse évoque un bras de fer budgétaire entre les écuries de pointe sur le plafond salarial 2026. Comment ${team.shortName} arbitre-t-elle entre R&D immédiate et projet 2027 ?`,
      options: [
        {
          id: 'mcap-efficiency',
          tone: 'TECHNICAL',
          toneLabel: 'Rigueur Industrielle',
          text: `« Chaque dollar investi chez ${team.shortName} est traqué au centime. Notre efficacité interne vaut aujourd'hui une dizaine de millions de plus en piste. »`,
          effectsSummary: '+8 Confiance Conseil • +6 Complicité Ingénieur',
          effects: { teamTrust: 8, engineerRelation: 6 },
          headlineQuote: `« Notre efficacité budgétaire nous fait gagner des dixièmes sans tricher. »`,
        },
        {
          id: 'mcap-sponsor',
          tone: 'SPONSOR',
          toneLabel: 'Attirer les Partenaires',
          text: `« La stabilité financière de la F1 attire des marques mondiales. Nos partenaires financent des projets durables sur cinq saisons. »`,
          effectsSummary: '+11 Sponsors • +$1.2M Bonus Commercial',
          effects: { sponsorRating: 11, budgetDelta: 1.2 },
          headlineQuote: `« Nos partenaires investissent avec nous dans un projet solide sur cinq ans. »`,
        },
        {
          id: 'mcap-attack',
          tone: 'CONFIDENT',
          toneLabel: 'Piquer la Concurrence',
          text: `« On reste strictement dans le cadre FIA, et j'espère vraiment que tous nos rivaux en font autant ! »`,
          effectsSummary: '+10 Hype Médias • +4 Confiance Conseil • -3 Harmonie',
          effects: { fanHype: 10, teamTrust: 4, teammateRelation: -3 },
          headlineQuote: `« J'espère que tous nos rivaux respectent vraiment le plafond budgétaire… »`,
        },
        {
          id: 'mcap-team',
          tone: 'TEAM',
          toneLabel: 'Priorité Humaine',
          text: `« Nos ingénieurs méritent les meilleures conditions possibles. On privilégie les bonus de performance collectifs plutôt que les dépenses superflues. »`,
          effectsSummary: '+7 Harmonie • +6 Confiance Conseil • +4 Hype',
          effects: { teammateRelation: 7, teamTrust: 6, fanHype: 4 },
          headlineQuote: `« Nous préférons récompenser nos équipes plutôt que flamber en marketing. »`,
        },
      ],
    },
    {
      key: 'mgr-driver-clash',
      contextBadge: `⚔️ GESTION DES DEUX PILOTES`,
      question: `La tension monte dans la presse entre vos deux baquets chez ${team.shortName}. Avez-vous établi un pilote numéro 1 clair ou laissez-vous vos pilotes libres de se battre ?`,
      options: [
        {
          id: 'mdrv-equal',
          tone: 'TEAM',
          toneLabel: 'Égalité Totale',
          text: `« Chez nous, même matériel, mêmes données et liberté totale en piste tant que les voitures ne se touchent pas ! »`,
          effectsSummary: '+10 Harmonie Équipe • +5 Hype • +4 Sponsors',
          effects: { teammateRelation: 10, fanHype: 5, sponsorRating: 4 },
          headlineQuote: `« Même voiture, mêmes chances : ils sont libres tant qu'ils s'évitent ! »`,
        },
        {
          id: 'mdrv-teamfirst',
          tone: 'TECHNICAL',
          toneLabel: 'L’Écurie Avant Tout',
          text: `« Le logo sur le museau passe toujours avant l'ego des pilotes. En cas de fenêtre stratégique critique, le mur tranche sans hésiter. »`,
          effectsSummary: '+8 Confiance Conseil • +7 Complicité Ingénieur',
          effects: { teamTrust: 8, engineerRelation: 7 },
          headlineQuote: `« Le blason de l'écurie passera toujours avant les egos individuels. »`,
        },
        {
          id: 'mdrv-cinema',
          tone: 'HUMOR',
          toneLabel: 'Humour Médiatique',
          text: `« Deux lions dans le même garage, c'est bruyant mais ça garantit le spectacle le dimanche et l'audience pour nos sponsors ! »`,
          effectsSummary: '+9 Hype Fans • +8 Sponsors • -3 Harmonie',
          effects: { fanHype: 9, sponsorRating: 8, teammateRelation: -3 },
          headlineQuote: `« Deux lions dans le même garage, ça garantit le spectacle le dimanche ! »`,
        },
        {
          id: 'mdrv-strict',
          tone: 'CONFIDENT',
          toneLabel: 'Discipline de Fer',
          text: `« Celui qui livre le meilleur rythme et la meilleure constance obtient la priorité stratégique au championnat, c'est aussi simple que ça. »`,
          effectsSummary: '+6 Confiance Conseil • +5 Hype • -4 Harmonie',
          effects: { teamTrust: 6, fanHype: 5, teammateRelation: -4 },
          headlineQuote: `« La priorité stratégique se mérite au chronomètre, jamais en interview. »`,
        },
      ],
    },
    {
      key: 'mgr-engine-deal',
      contextBadge: `⚡ UNITÉ DE PUISSANCE 2026`,
      question: `Avec la révolution hybride 2026, le choix et le refroidissement du moteur ${team.engineSupplier} sont scrutés. Quelle est votre lecture technique de la saison ?`,
      options: [
        {
          id: 'meng-praise',
          tone: 'TECHNICAL',
          toneLabel: 'Alliance Solide',
          text: `« Le package ${team.engineSupplier} gagne en maturité à chaque course : gestion ERS, déploiement ligne droite et fiabilité sont au rendez-vous. »`,
          effectsSummary: '+8 Complicité Ingénieur • +7 Sponsors • +4 Confiance',
          effects: { engineerRelation: 8, sponsorRating: 7, teamTrust: 4 },
          headlineQuote: `« Le moteur ${team.engineSupplier} progresse à vue d'œil course après course. »`,
        },
        {
          id: 'meng-push',
          tone: 'CONFIDENT',
          toneLabel: 'Demander Plus de Chevaux',
          text: `« On a besoin de quelques kilowatts électriques supplémentaires en sortie de virage lent pour menacer les leaders sur la durée. »`,
          effectsSummary: '+8 Hype Médias • +4 Confiance Conseil • -4 Ingénieur',
          effects: { fanHype: 8, teamTrust: 4, engineerRelation: -4 },
          headlineQuote: `« Il nous manque encore quelques kilowatts pour inquiéter la tête ! »`,
        },
        {
          id: 'meng-market',
          tone: 'SPONSOR',
          toneLabel: 'Vision Éco & Tech',
          text: `« Les carburants 100 % durables et l'hybridation 50/50 donnent une crédibilité industrielle exceptionnelle à notre programme. »`,
          effectsSummary: '+10 Sponsors • +$1.0M Bonus Partenaire • +5 Hype',
          effects: { sponsorRating: 10, budgetDelta: 1.0, fanHype: 5 },
          headlineQuote: `« Le virage durable 2026 séduit massivement nos partenaires industriels. »`,
        },
        {
          id: 'meng-secret',
          tone: 'HUMOR',
          toneLabel: 'Langue de Bois Souriante',
          text: `« Nos cartographies moteur marchent à merveille… et j'adore voir nos concurrents essayer de lire nos courbes GPS ! »`,
          effectsSummary: '+8 Hype Fans • +4 Ingénieur • +3 Harmonie',
          effects: { fanHype: 8, engineerRelation: 4, teammateRelation: 3 },
          headlineQuote: `« Nos concurrents peuvent bien scruter nos courbes GPS autant qu'ils veulent ! »`,
        },
      ],
    }
  );

  if (team.isCustomMyTeam) {
    mgrCandidates.push({
      key: 'mgr-myteam',
      contextBadge: `🚀 PROJET 12E ÉCURIE — ${team.shortName.toUpperCase()}`,
      question: `En tant que toute nouvelle 12e écurie de la grille 2026, ${team.name} fascine les fans. Êtes-vous en avance sur votre plan de marche face aux constructeurs historiques ?`,
      options: [
        {
          id: 'mmt-proud',
          tone: 'SPONSOR',
          toneLabel: 'Succès Populaire & Sponsors',
          text: `« Les fans adorent l'histoire d'un challenger indépendant ! Nos audiences et demandes de sponsoring dépassent toutes nos prévisions. »`,
          effectsSummary: '+11 Hype Fans • +9 Sponsors • +$1.3M Budget',
          effects: { fanHype: 11, sponsorRating: 9, budgetDelta: 1.3 },
          headlineQuote: `« Le public adore notre aventure de 12e écurie indépendante ! »`,
        },
        {
          id: 'mmt-humble',
          tone: 'TECHNICAL',
          toneLabel: 'Vision 3 Ans',
          text: `« On construit des fondations solides : nos 116h de soufflerie ATR et nos recrutements commencent déjà à payer sur le chrono. »`,
          effectsSummary: '+8 Confiance Conseil • +6 Complicité Ingénieur',
          effects: { teamTrust: 8, engineerRelation: 6 },
          headlineQuote: `« Nos heures de soufflerie ATR construisent une machine redoutable. »`,
        },
        {
          id: 'mmt-bold',
          tone: 'CONFIDENT',
          toneLabel: 'Défier les Géants',
          text: `« On n'est pas venus faire de la figuration pour remplir la grille ! Dès qu'une ouverture se présente, on ira la chercher. »`,
          effectsSummary: '+10 Hype Médias • +4 Confiance Conseil • -3 Harmonie',
          effects: { fanHype: 10, teamTrust: 4, teammateRelation: -3 },
          headlineQuote: `« Nous ne sommes pas venus en F1 pour faire de la figuration ! »`,
        },
        {
          id: 'mmt-humor',
          tone: 'HUMOR',
          toneLabel: 'Clin d’Œil Paddock',
          text: `« Il y a six mois on signait encore des plans de cuisine pour notre bureau d'études — aujourd'hui on double des F1 à 320 km/h ! »`,
          effectsSummary: '+9 Hype Fans • +6 Sponsors • +5 Harmonie',
          effects: { fanHype: 9, sponsorRating: 6, teammateRelation: 5 },
          headlineQuote: `« Il y a six mois on montait les bureaux, aujourd'hui on double à 320 km/h ! »`,
        },
      ],
    });
  }

  mgrCandidates.push({
    key: 'mgr-general-review',
    contextBadge: `${totalPts} PTS • BILAN ${summary.gpName.toUpperCase()}`,
    question: `${state.managerName}, ${team.shortName} repart de ${summary.gpName} avec ${totalPts} point(s) (meilleure place P${bestPos}). Quelle est votre feuille de route avant le prochain GP ?`,
    options: [
      {
        id: 'mg-team',
        tone: 'TEAM',
        toneLabel: 'Sérénité & Travail',
        text: `« On garde la tête froide. Les ingénieurs et les pilotes savent exactement où gagner deux dixièmes dès vendredi prochain. »`,
        effectsSummary: '+7 Confiance Conseil • +6 Complicité Ingénieur • +4 Harmonie',
        effects: { teamTrust: 7, engineerRelation: 6, teammateRelation: 4 },
        headlineQuote: `« On sait exactement où aller chercher deux dixièmes dès vendredi prochain. »`,
      },
      {
        id: 'mg-pressure',
        tone: 'CONFIDENT',
        toneLabel: 'Exigence Maximale',
        text: `« Je veux voir plus d'agressivité en piste et à l'usine. ${team.shortName} a les moyens de viser plus haut au classement constructeurs ! »`,
        effectsSummary: '+9 Hype Médias • +4 Confiance Conseil • -4 Harmonie',
        effects: { fanHype: 9, teamTrust: 4, teammateRelation: -4 },
        headlineQuote: `« J'attends plus d'agressivité en piste comme à l'usine ! »`,
      },
      {
        id: 'mg-sponsor',
        tone: 'SPONSOR',
        toneLabel: 'Opération Partenaires',
        text: `« Notre progression attire l'attention de tout le paddock commercial. Nos sponsors vivent une saison passionnante avec nous ! »`,
        effectsSummary: '+10 Sponsors • +$1.1M Bonus Média • +4 Hype',
        effects: { sponsorRating: 10, budgetDelta: 1.1, fanHype: 4 },
        headlineQuote: `« ${team.name} est l'une des marques les plus attractives du paddock. »`,
      },
      {
        id: 'mg-humor',
        tone: 'HUMOR',
        toneLabel: 'Décontracté',
        text: `« Ce soir on boit un bon espresso, on regarde les replays, et demain on rallume la soufflerie à 7h tapantes ! »`,
        effectsSummary: '+7 Hype Fans • +5 Harmonie • +5 Sponsors',
        effects: { fanHype: 7, teammateRelation: 5, sponsorRating: 5 },
        headlineQuote: `« Un bon espresso ce soir, et la soufflerie tourne à plein régime dès demain 7h ! »`,
      },
    ],
  });

  const chosenMgrQ1 = pickFresh(mgrCandidates, recent);
  const chosenMgrQ2 = buildFollowUp(null);

  return {
    id: `int-${chosenMgrQ1.key}-${summary.season}-${summary.round}`,
    outlet: outlet.name,
    journalist: outlet.journalist,
    round: summary.round,
    contextBadge: chosenMgrQ1.contextBadge,
    question: chosenMgrQ1.question,
    options: chosenMgrQ1.options,
    followUp: {
      contextBadge: chosenMgrQ2.contextBadge,
      question: chosenMgrQ2.question,
      options: chosenMgrQ2.options,
    },
  };
}

export function generatePostRacePressArticles(
  state: CareerState,
  summary: CompletedRaceSummary
): PressArticle[] {
  const articles: PressArticle[] = [];
  const winnerRes = summary.results[0];
  const winnerDrv = state.drivers.find((d) => d.id === winnerRes?.driverId);
  const winnerTeam = state.teams.find((t) => t.id === winnerRes?.teamId);
  const p2Drv = state.drivers.find((d) => d.id === summary.results[1]?.driverId);

  if (winnerDrv && winnerTeam) {
    const gap2 = summary.results[1]?.gapToLeader ?? 0;
    const tightFinish = gap2 < 2.2;
    const outlet = pickRandom(["L'Équipe Motorsport", 'Canal+ F1', 'Motorsport.com', 'Sky Sports F1']);
    const tightHeadlines = [
      `THRILLER À ${summary.gpName.toUpperCase()} : ${winnerDrv.lastName.toUpperCase()} RÉSISTE À ${p2Drv?.lastName.toUpperCase() ?? 'LA MEUTE'} !`,
      `FINAL À COUPER LE SOUFFLE : ${winnerDrv.lastName.toUpperCase()} S'IMPOSE POUR ${gap2.toFixed(2)}s !`,
      `DUEL DE TITANS AU ${summary.gpName.toUpperCase()} : ${winnerDrv.firstName} ${winnerDrv.lastName} DERNIER MOT !`,
    ];
    const domHeadlines = [
      `${winnerDrv.firstName} ${winnerDrv.lastName} et ${winnerTeam.shortName} dictent leur loi au ${summary.gpName}`,
      `RÉCITAL DE ${winnerDrv.lastName.toUpperCase()} : ${winnerTeam.shortName.toUpperCase()} INTRAITABLE !`,
      `${summary.gpName.toUpperCase()} : ${winnerDrv.firstName} ${winnerDrv.lastName} signe une démonstration de force`,
    ];

    articles.push({
      id: `art-main-${summary.season}-${summary.round}`,
      round: summary.round,
      season: summary.season,
      outlet,
      tag: 'UNE',
      headline: tightFinish ? pickRandom(tightHeadlines) : pickRandom(domHeadlines),
      lead: `${tightFinish ? `Moins de ${gap2.toFixed(2)}s à l'arrivée ! ` : ''}${winnerDrv.firstName} ${winnerDrv.lastName} s'impose en ${summary.category} (${summary.weatherSummary}, ${summary.safetyCarCount} Safety Car) devant ${p2Drv ? `${p2Drv.firstName} ${p2Drv.lastName}` : 'ses poursuivants'}.`,
    });
  }

  // Big mover / overtake analysis article
  const bestClimber = [...summary.results]
    .filter((r) => !r.dnf)
    .sort((a, b) => b.positionsGained - a.positionsGained)[0];
  if (bestClimber && bestClimber.positionsGained >= 4) {
    const cDrv = state.drivers.find((d) => d.id === bestClimber.driverId);
    const cTeam = state.teams.find((t) => t.id === bestClimber.teamId);
    if (cDrv && cTeam) {
      articles.push({
        id: `art-climb-${summary.season}-${summary.round}`,
        round: summary.round,
        season: summary.season,
        outlet: pickRandom(['Auto Motor und Sport', 'La Gazzetta dello Sport', 'F1 TV Live']),
        tag: 'ANALYSE',
        headline: pickRandom([
          `Remontada du jour : ${cDrv.firstName} ${cDrv.lastName} gagne ${bestClimber.positionsGained} places !`,
          `Festival de dépassements : ${cDrv.lastName} (+${bestClimber.positionsGained}) illumine ${summary.gpName}`,
        ]),
        lead: `Parti P${bestClimber.gridPosition} pour terminer P${bestClimber.position} (${bestClimber.overtakesMade} dépassements en piste), le pilote ${cTeam.shortName} a brillé par sa gestion stratégique.`,
      });
    }
  }

  // Record broken article
  if (summary.brokenRecord && summary.fastestLapDriverId && summary.fastestLapTime) {
    const rDrv = state.drivers.find((d) => d.id === summary.fastestLapDriverId);
    if (rDrv) {
      articles.push({
        id: `art-rec-${summary.season}-${summary.round}`,
        round: summary.round,
        season: summary.season,
        outlet: 'Sky Sports F1',
        tag: 'TECHNIQUE',
        headline: `RECORD DU CIRCUIT PULVÉRISÉ PAR ${rDrv.lastName.toUpperCase()} !`,
        lead: `Nouveau chrono de référence absolu en course lors du ${summary.gpName} — preuve de l'efficacité aérodynamique de la génération ${summary.season}.`,
      });
    }
  }

  return articles;
}

export function applyInterviewChoice(state: CareerState, optionId: string): CareerState {
  const interview = state.pendingInterview;
  if (!interview) return state;
  const opt = interview.options.find((o) => o.id === optionId);
  if (!opt) return state;

  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
  const rel = {
    ...state.relations,
    fanHype: clamp(state.relations.fanHype + (opt.effects.fanHype ?? 0)),
    teamTrust: clamp(state.relations.teamTrust + (opt.effects.teamTrust ?? 0)),
    engineerRelation: clamp(state.relations.engineerRelation + (opt.effects.engineerRelation ?? 0)),
    teammateRelation: clamp(state.relations.teammateRelation + (opt.effects.teammateRelation ?? 0)),
    sponsorRating: clamp(state.relations.sponsorRating + (opt.effects.sponsorRating ?? 0)),
  };

  const teams = state.teams.map((t) => ({ ...t }));
  const drivers = state.drivers.map((d) => ({ ...d }));
  const transactions = [...state.transactions];
  let personalFinances = state.personalFinances;

  const myTeam = teams.find((t) => t.id === state.playerTeamId);
  if (myTeam) {
    if (opt.effects.teamTrust) {
      myTeam.boardConfidence = clamp(myTeam.boardConfidence + Math.round(opt.effects.teamTrust * 0.7));
    }
    if (opt.effects.budgetDelta && state.mode === 'manager') {
      myTeam.budget = +(myTeam.budget + opt.effects.budgetDelta).toFixed(2);
      transactions.unshift({
        id: `tx-media-${Date.now()}`,
        round: interview.round,
        label: `Bonus Visibilité Média & Sponsors (${interview.outlet})`,
        amount: opt.effects.budgetDelta,
        category: 'MEDIA',
      });
    }
  }

  if (opt.effects.personalCashDelta) {
    const delta = opt.effects.personalCashDelta;
    personalFinances = {
      ...personalFinances,
      cash: Math.max(0, +(personalFinances.cash + delta).toFixed(2)),
      totalEarned:
        delta > 0 ? +(personalFinances.totalEarned + delta).toFixed(2) : personalFinances.totalEarned,
      transactions: [
        {
          id: `ptx-int-${Date.now()}`,
          round: interview.round,
          season: state.season,
          label: `Prime Média & Partenaires (${interview.outlet})`,
          amount: delta,
          category: 'BONUS' as const,
        },
        ...personalFinances.transactions,
      ].slice(0, 50),
    };
  }

  if (state.mode === 'driver' && state.playerDriverId) {
    const p = drivers.find((d) => d.id === state.playerDriverId);
    if (p) {
      if (opt.effects.reputation) p.reputation = clamp(p.reputation + opt.effects.reputation);
      if (opt.effects.xpDelta) {
        const totalXp = (p.xp ?? 0) + opt.effects.xpDelta;
        p.skillPoints = (p.skillPoints ?? 0) + Math.floor(totalXp / 350);
        p.xp = totalXp % 350;
      }
    }
  }

  const interviewArticle: PressArticle = {
    id: `art-int-${Date.now()}`,
    round: interview.round,
    season: state.season,
    outlet: interview.outlet,
    tag: 'INTERVIEW',
    headline: pickRandom([
      `${state.managerName} répond sans détour au micro de ${interview.outlet}`,
      `DÉCLA CHOC : ${state.managerName} se confie à ${interview.journalist}`,
      `${interview.outlet} : la mise au point de ${state.managerName} après le GP #${interview.round}`,
    ]),
    lead: `${interview.journalist} a recueilli la réaction à chaud après la manche #${interview.round} (${opt.toneLabel}).`,
    quote: opt.headlineQuote,
  };

  // If a Question 2 follow-up exists, advance to Question 2 instead of closing!
  const nextInterview: MediaInterview | null = interview.followUp
    ? {
        ...interview,
        contextBadge: interview.followUp.contextBadge,
        question: interview.followUp.question,
        options: interview.followUp.options,
        followUp: undefined,
      }
    : null;

  return {
    ...state,
    teams,
    drivers,
    transactions: transactions.slice(0, 80),
    relations: rel,
    personalFinances,
    pendingInterview: nextInterview,
    pressArticles: [interviewArticle, ...state.pressArticles].slice(0, 45),
  };
}

export function generatePaddockRumor(state: CareerState): PaddockRumor {
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const engName = team.staff.raceEngineer?.name ?? `ton ingénieur`;
  const activeDrivers = state.drivers.filter((d) => d.teamId !== null);
  const starRival =
    activeDrivers.find((d) => d.teamId !== team.id && d.stats.pace >= 90) ?? activeDrivers[0];
  const rivalTeam = state.teams.find((t) => t.id !== team.id) ?? state.teams[0];
  const teammate = state.drivers.find(
    (d) => d.teamId === team.id && d.id !== state.playerDriverId
  );
  const recent = state.recentMediaPromptIds ?? [];

  const pool: (Omit<PaddockRumor, 'id' | 'round'> & { key: string })[] = [
    {
      key: 'rum-mercato-star',
      source: 'La Gazzetta dello Sport',
      severity: 'TRANSFER',
      headline: `RUMEUR MERCATO : ${starRival.firstName} ${starRival.lastName} aperçu en discussion avec ${rivalTeam.shortName} !`,
      details: `Selon le paddock italien, un jeu de chaises musicales massif se prépare pour la saison ${state.season + 1}, pouvant libérer un baquet de pointe.`,
      responseOptions: [
        {
          id: 'rum-comment-spicy',
          label: 'Commenter dans la presse (« Tout peut arriver »)',
          quote: `« Le marché est ouvert, et personne n'est intouchable en Formule 1. »`,
          effectsSummary: '+6 Hype Médias • +2 Réputation • -3 Confiance Conseil',
          effects: { fanHype: 6, reputation: 2, teamTrust: -3 },
        },
        {
          id: 'rum-focus',
          label: 'Rester concentré sur son écurie',
          quote: `« Je ne commente pas les rumeurs des autres écuries, seul notre travail compte. »`,
          effectsSummary: '+5 Confiance Écurie • +3 Sponsors',
          effects: { teamTrust: 5, sponsorRating: 3 },
        },
      ],
    },
    {
      key: 'rum-tech-diffuser',
      source: 'Auto Motor und Sport',
      severity: 'TECH',
      headline: `COULISSES TECH : Le diffuseur de ${team.shortName} intrigue la concurrence !`,
      details: `Deux directeurs techniques rivaux auraient demandé une clarification à la FIA concernant la solution aérodynamique de votre monoplace.`,
      responseOptions: [
        {
          id: 'rum-tech-proud',
          label: 'Assumer l’innovation (« 100% légal »)',
          quote: `« Quand les rivaux se plaignent à la FIA, c'est que nos ingénieurs ont trouvé quelque chose de brillant ! »`,
          effectsSummary: '+7 Hype Médias • +6 Ingénieur • +5 Sponsors',
          effects: { fanHype: 7, engineerRelation: 6, teamTrust: 4, sponsorRating: 5 },
        },
        {
          id: 'rum-tech-quiet',
          label: 'Jouer profil bas pour ne pas alerter la FIA',
          quote: `« Ce sont des évolutions mineures tout à fait classiques. »`,
          effectsSummary: '+5 Confiance Conseil • +45 XP',
          effects: { teamTrust: 5, xpDelta: 45 },
        },
      ],
    },
    {
      key: 'rum-sponsor-renego',
      source: 'F1 Paddock Insider',
      severity: 'DRAMA',
      headline: `BRUIT DE COULOIR : Un sponsor majeur prêt à renégocier son soutien avec ${team.shortName} ?`,
      details: `Les équipes marketing surveillent votre exposition télévisée et votre relation avec ${teammate?.lastName ?? 'le garage'} avant d'augmenter leur enveloppe.`,
      responseOptions: [
        {
          id: 'rum-sp-push',
          label: 'Organiser un point presse positif avec les sponsors',
          quote: `« Nos partenaires sont au cœur de notre projet sportif et médiatique. »`,
          effectsSummary: '+9 Satisfaction Sponsors • +4 Hype • +$0.8M (Mgr) / +$0.25M Perso',
          effects: { sponsorRating: 9, fanHype: 4, budgetDelta: 0.8, personalCashDelta: 0.25, xpDelta: 45 },
        },
        {
          id: 'rum-sp-sport',
          label: 'Privilégier la piste (« Les podiums parleront »)',
          quote: `« La meilleure publicité, ce sont les résultats le dimanche. »`,
          effectsSummary: '+5 Confiance Écurie • +5 Relation Coéquipier',
          effects: { teamTrust: 5, teammateRelation: 5 },
        },
      ],
    },
    {
      key: 'rum-engineer-poach',
      source: 'Sky Sports F1',
      severity: 'HOT',
      headline: `ALERTE GARAGE : ${rivalTeam.shortName} tenterait de débaucher ${engName} !`,
      details: `D'après Ted Kravitz, votre ingénieur de course aurait reçu une offre salariale très élevée pour rejoindre un concurrent dès la fin de saison.`,
      responseOptions: [
        {
          id: 'rum-eng-back',
          label: 'Déclarer publiquement qu’il est irremplaçable',
          quote: `« ${engName} est le pilier de notre performance. On construit l'avenir ensemble chez ${team.shortName} ! »`,
          effectsSummary: '+10 Complicité Ingénieur • +5 Confiance Écurie',
          effects: { engineerRelation: 10, teamTrust: 5 },
        },
        {
          id: 'rum-eng-pro',
          label: 'Rester détaché (« Personne n’est irremplaçable »)',
          quote: `« En F1 les gens bougent, notre force c'est toute la structure. »`,
          effectsSummary: '+5 Hype Médias • -7 Complicité Ingénieur • +3 Sponsors',
          effects: { fanHype: 5, engineerRelation: -7, sponsorRating: 3 },
        },
      ],
    },
    {
      key: 'rum-monaco-paparazzi',
      source: 'Paddock People & Lifestyle',
      severity: 'LIFESTYLE',
      headline: `PAPARAZZI À MONACO : ${state.managerName} aperçu à une soirée VIP 48h avant le départ !`,
      details: `Des clichés volés sur un yacht à Port Hercule font le buzz sur X. Certains commentateurs questionnent votre concentration.`,
      responseOptions: [
        {
          id: 'rum-pap-cool',
          label: 'Répondre avec autodérision (« J’étais au lit à 22h ! »)',
          quote: `« C'était un dîner sponsors, j'ai bu de l'eau pétillante et j'étais au lit à 22h — détendez-vous ! »`,
          effectsSummary: '+9 Hype Fans • +6 Sponsors • +3 Confiance',
          effects: { fanHype: 9, sponsorRating: 6, teamTrust: 3 },
        },
        {
          id: 'rum-pap-rockstar',
          label: 'Assumer le côté rockstar F1',
          quote: `« James Hunt faisait bien pire et il est champion du monde ! Jugez-moi au chrono dimanche. »`,
          effectsSummary: '+12 Hype Fans • +3 Réputation • -5 Confiance Conseil',
          effects: { fanHype: 12, reputation: 3, teamTrust: -5 },
        },
      ],
    },
    {
      key: 'rum-brand-deal',
      source: 'F1 Business Insider',
      severity: 'LIFESTYLE',
      headline: `BUSINESS : Une grande maison de mode veut créer une collection capsule avec ${state.managerName} !`,
      details: `Le contrat inclut un shooting photo express entre deux GP et une belle enveloppe personnelle sur votre compte.`,
      responseOptions: [
        {
          id: 'rum-biz-sign',
          label: 'Signer la collaboration (+$0.45M Cash Perso !)',
          quote: `« La F1 croise la mode et la culture mondiale — ravi de lancer cette capsule ! »`,
          effectsSummary: '+$0.45M Cash Perso • +8 Hype Fans • +6 Sponsors • -2 Ingénieur',
          effects: { personalCashDelta: 0.45, fanHype: 8, sponsorRating: 6, engineerRelation: -2 },
        },
        {
          id: 'rum-biz-skip',
          label: 'Décliner pour rester 100% simulateur',
          quote: `« Très flatté, mais ma priorité cette semaine c'est la préparation piste à l'usine. »`,
          effectsSummary: '+7 Complicité Ingénieur • +6 Confiance Écurie • +65 XP',
          effects: { engineerRelation: 7, teamTrust: 6, xpDelta: 65 },
        },
      ],
    },
    {
      key: 'rum-pu-rumor',
      source: 'Motorsport.com',
      severity: 'TECH',
      headline: `MOTORISTES 2026 : Des rumeurs de gain de +12 ch sur le bloc ${team.engineSupplier} !`,
      details: `Une mise à jour logicielle ERS et cartographie carburant ferait sensation dans les couloirs du paddock.`,
      responseOptions: [
        {
          id: 'rum-pu-smile',
          label: 'Laisser planer le mystère',
          quote: `« Nos motoristes ${team.engineSupplier} travaillent super bien... vous verrez les vitesses de pointe dans la ligne droite ! »`,
          effectsSummary: '+7 Hype Médias • +5 Sponsors • +4 Confiance',
          effects: { fanHype: 7, sponsorRating: 5, teamTrust: 4 },
        },
        {
          id: 'rum-pu-calm',
          label: 'Tempérer les attentes',
          quote: `« Les règles moteurs sont très encadrées, on cherche surtout de la fiabilité et de la souplesse. »`,
          effectsSummary: '+6 Complicité Ingénieur • +5 Confiance Conseil',
          effects: { engineerRelation: 6, teamTrust: 5 },
        },
      ],
    },
    {
      key: 'rum-teammate-cold',
      source: 'Canal+ F1 Paddock',
      severity: 'DRAMA',
      headline: teammate
        ? `TENSION AU GARAGE : ${teammate.firstName} ${teammate.lastName} aurait réclamé la priorité en Q3 !`
        : `STRATÉGIE : Des voix réclament une hiérarchie n°1 / n°2 claire chez ${team.shortName}`,
      details: `Les micros ouverts en zone mixte ont relancé le débat sur l'aspiration en qualifications et le premier choix aux stands.`,
      responseOptions: [
        {
          id: 'rum-tm-fair',
          label: 'Rappeler la règle d’alternance équitable',
          quote: `« On alterne chaque week-end pour sortir en premier en Q3. Zéro débat, 100% équité. »`,
          effectsSummary: '+8 Relation Coéquipier • +5 Confiance Écurie',
          effects: { teammateRelation: 8, teamTrust: 5 },
        },
        {
          id: 'rum-tm-spicy',
          label: 'Envoyer un message clair',
          quote: `« Sur la piste, le statut de leader se gagne au chrono, pas dans la presse ! »`,
          effectsSummary: '+9 Hype Médias • +3 Réputation • -6 Relation Coéquipier',
          effects: { fanHype: 9, reputation: 3, teammateRelation: -6 },
        },
      ],
    },
  ];

  const pick = pickFresh(pool, recent);
  const { key, ...rest } = pick;
  return {
    ...rest,
    id: `rum-${key}-${state.season}-${state.currentRound}-${Date.now()}`,
    round: state.currentRound,
  };
}

export function respondToPaddockRumor(
  state: CareerState,
  rumorId: string,
  optionId: string
): CareerState {
  const rumor = state.rumors.find((r) => r.id === rumorId);
  if (!rumor || rumor.responded) return state;
  const opt = rumor.responseOptions.find((o) => o.id === optionId);
  if (!opt) return state;

  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
  const ef = opt.effects;

  const relations = {
    ...state.relations,
    fanHype: clamp(state.relations.fanHype + (ef.fanHype ?? 0)),
    teamTrust: clamp(state.relations.teamTrust + (ef.teamTrust ?? 0)),
    engineerRelation: clamp(state.relations.engineerRelation + (ef.engineerRelation ?? 0)),
    teammateRelation: clamp(state.relations.teammateRelation + (ef.teammateRelation ?? 0)),
    sponsorRating: clamp(state.relations.sponsorRating + (ef.sponsorRating ?? 0)),
  };

  const teams = state.teams.map((t) => ({ ...t }));
  const drivers = state.drivers.map((d) => ({ ...d }));
  const transactions = [...state.transactions];
  let personalFinances = state.personalFinances;
  const myTeam = teams.find((t) => t.id === state.playerTeamId);

  if (myTeam && ef.budgetDelta && state.mode === 'manager') {
    myTeam.budget = +(myTeam.budget + ef.budgetDelta).toFixed(2);
    transactions.unshift({
      id: `tx-rum-${Date.now()}`,
      round: state.currentRound,
      label: `Activation Sponsors suite réaction média`,
      amount: ef.budgetDelta,
      category: 'MEDIA',
    });
  }

  if (ef.personalCashDelta) {
    const delta = ef.personalCashDelta;
    personalFinances = {
      ...personalFinances,
      cash: Math.max(0, +(personalFinances.cash + delta).toFixed(2)),
      totalEarned:
        delta > 0 ? +(personalFinances.totalEarned + delta).toFixed(2) : personalFinances.totalEarned,
      transactions: [
        {
          id: `ptx-rum-${Date.now()}`,
          round: state.currentRound,
          season: state.season,
          label: `Contrat Image / Rumeur Paddock (${rumor.source})`,
          amount: delta,
          category: 'BONUS' as const,
        },
        ...personalFinances.transactions,
      ].slice(0, 50),
    };
  }

  if (state.mode === 'driver' && state.playerDriverId) {
    const p = drivers.find((d) => d.id === state.playerDriverId);
    if (p) {
      if (ef.reputation) p.reputation = clamp(p.reputation + ef.reputation);
      if (ef.xpDelta) {
        const totalXp = (p.xp ?? 0) + ef.xpDelta;
        p.skillPoints = (p.skillPoints ?? 0) + Math.floor(totalXp / 350);
        p.xp = totalXp % 350;
      }
    }
  }

  const rumors = state.rumors.map((r) => (r.id === rumorId ? { ...r, responded: true } : r));
  const article: PressArticle = {
    id: `art-rum-${Date.now()}`,
    round: state.currentRound,
    season: state.season,
    outlet: rumor.source,
    tag: rumor.severity === 'LIFESTYLE' ? 'LIFESTYLE' : 'INTERVIEW',
    headline: `${state.managerName} réagit à la rumeur : « ${opt.label} »`,
    lead: rumor.headline,
    quote: opt.quote,
  };

  return {
    ...state,
    teams,
    drivers,
    transactions: transactions.slice(0, 80),
    relations,
    personalFinances,
    rumors,
    pressArticles: [article, ...state.pressArticles].slice(0, 45),
  };
}

export function createSponsorMarketOffers(): SponsorMarketOffer[] {
  return [
    {
      id: 'sm-nvidia',
      name: 'NVIDIA AI Compute',
      sector: 'Intelligence Artificielle',
      tier: 'TITLE',
      minFanHype: 72,
      perRacePayout: 4.5,
      bonusCondition: 'Podium en course',
      bonusTargetType: 'PODIUM',
      bonusPayout: 2.0,
      durationRaces: 12,
    },
    {
      id: 'sm-rolex',
      name: 'Rolex Chronometers',
      sector: 'Haute Horlogerie',
      tier: 'TITLE',
      minFanHype: 80,
      perRacePayout: 5.2,
      bonusCondition: 'Victoire en GP',
      bonusTargetType: 'WIN',
      bonusPayout: 2.8,
      durationRaces: 16,
    },
    {
      id: 'sm-emirates',
      name: 'Fly Emirates Global',
      sector: 'Aviation Internationale',
      tier: 'TITLE',
      minFanHype: 60,
      perRacePayout: 3.6,
      bonusCondition: 'Top 5 en course',
      bonusTargetType: 'TOP5',
      bonusPayout: 1.5,
      durationRaces: 12,
    },
    {
      id: 'sm-stripe',
      name: 'Stripe FinTech',
      sector: 'Paiements & Cloud',
      tier: 'MAJOR',
      minFanHype: 55,
      perRacePayout: 2.3,
      bonusCondition: 'Terminer dans les points',
      bonusTargetType: 'POINTS',
      bonusPayout: 1.0,
      durationRaces: 10,
    },
    {
      id: 'sm-tag',
      name: 'TAG Heuer Avant-Garde',
      sector: 'Horlogerie Sportive',
      tier: 'MAJOR',
      minFanHype: 68,
      perRacePayout: 2.9,
      bonusCondition: '2 voitures dans les points',
      bonusTargetType: 'BOTH_POINTS',
      bonusPayout: 1.3,
      durationRaces: 12,
    },
    {
      id: 'sm-bose',
      name: 'Bose Telemetry Audio',
      sector: 'Électronique & Tech',
      tier: 'TECH',
      minFanHype: 45,
      perRacePayout: 1.9,
      bonusCondition: 'Qualification Q3',
      bonusTargetType: 'Q3',
      bonusPayout: 0.9,
      durationRaces: 10,
    },
  ];
}

export function createPersonalSponsorCatalog(): PersonalSponsor[] {
  return [
    {
      id: 'ps-puma',
      brand: 'Puma Motorsport',
      sector: 'Équipementier Combinaison',
      minReputation: 50,
      minFanHype: 50,
      xpBonusPerRace: 45,
      reputationPerRace: 1,
      signingBonusLabel: '+45 XP / GP • +$0.14M / GP',
      active: false,
    },
    {
      id: 'ps-oakley',
      brand: 'Oakley Performance',
      sector: 'Lunettes & Lifestyle',
      minReputation: 62,
      minFanHype: 60,
      xpBonusPerRace: 65,
      reputationPerRace: 1,
      signingBonusLabel: '+65 XP / GP • +$0.14M / GP',
      active: false,
    },
    {
      id: 'ps-monster',
      brand: 'Monster Energy Athlete',
      sector: 'Boisson Énergisante (Casque)',
      minReputation: 70,
      minFanHype: 68,
      xpBonusPerRace: 90,
      reputationPerRace: 2,
      signingBonusLabel: '+90 XP / GP • +$0.14M / GP',
      active: false,
    },
    {
      id: 'ps-rm',
      brand: 'Richard Mille Ambassadeur',
      sector: 'Haute Horlogerie Prestige',
      minReputation: 82,
      minFanHype: 76,
      xpBonusPerRace: 130,
      reputationPerRace: 2,
      signingBonusLabel: '+130 XP / GP • +$0.14M / GP',
      active: false,
    },
  ];
}

export function createInitialSocialPosts(teamShort: string, managerOrDriverName: string, season: number): SocialPost[] {
  return [
    {
      id: 'soc-init-1',
      round: 1,
      authorName: 'F1 Paddock FR',
      handle: '@F1PaddockFR',
      verified: true,
      avatarColor: '#E10600',
      tag: 'MEDIA',
      content: `🚨 C'est parti pour la saison ${season} ! Tous les yeux sont rivés sur ${managerOrDriverName} et ${teamShort} dès les essais de pré-saison. Vos pronostics pour le titre ? 👇`,
      likes: 4820,
      reposts: 912,
      reply: { handle: '@Tifosi_94', text: 'Cette grille à 11+ écuries va être complètement folle cette année 🔥' },
    },
    {
      id: 'soc-init-2',
      round: 1,
      authorName: 'F1 Memes Paddock',
      handle: '@F1MemesFR',
      verified: false,
      avatarColor: '#F59E0B',
      tag: 'MEME',
      content: `Les ingénieurs stratégie pendant que la météo annonce 22% de pluie : « Reste en slicks, fais-moi confiance frère » 💀🌧️`,
      likes: 12400,
      reposts: 3150,
    },
  ];
}

export function generatePostRaceSocialPosts(
  state: CareerState,
  summary: CompletedRaceSummary
): SocialPost[] {
  const posts: SocialPost[] = [];
  const winnerRes = summary.results[0];
  const winnerDrv = state.drivers.find((d) => d.id === winnerRes?.driverId);
  const winnerTeam = state.teams.find((t) => t.id === winnerRes?.teamId);
  const dnfRes = summary.results.find((r) => r.dnf);
  const dnfDrv = dnfRes ? state.drivers.find((d) => d.id === dnfRes.driverId) : null;

  if (winnerDrv && winnerTeam) {
    posts.push({
      id: `soc-win-${summary.season}-${summary.round}`,
      round: summary.round,
      authorName: `${winnerDrv.firstName} ${winnerDrv.lastName}`,
      handle: `@${winnerDrv.firstName}${winnerDrv.lastName}`.replace(/\s+/g, ''),
      verified: true,
      avatarColor: winnerTeam.color,
      tag: 'PILOTE',
      content: pickRandom([
        `P1 au ${summary.gpName} !! 🏆 Quel rythme incroyable de la ${winnerTeam.shortName} aujourd'hui. Merci à toute l'usine et aux fans ! 🙌`,
        `VICTOIRE À ${summary.gpName.toUpperCase()} ! 🍾 La gestion des pneus a payé dans le dernier relais. Fier de toute l'équipe ${winnerTeam.shortName} !`,
        `ON L'A FAIT !! 🏁🏆 Dimanche de rêve au ${summary.gpName} — le travail au simulateur paie enfin !`,
      ]),
      likes: 18500 + Math.round(Math.random() * 14000),
      reposts: 3400 + Math.round(Math.random() * 2100),
      reply: {
        handle: `@${winnerTeam.shortName.replace(/\s+/g, '')}F1`,
        text: `Quel pilotage aujourd'hui ${winnerDrv.code} ! On remet ça à la prochaine manche 💪`,
      },
    });
  }

  if (dnfDrv && dnfRes) {
    posts.push({
      id: `soc-dnf-${summary.season}-${summary.round}`,
      round: summary.round,
      authorName: 'F1 Memes Paddock',
      handle: '@F1MemesFR',
      verified: false,
      avatarColor: '#8B5CF6',
      tag: 'MEME',
      content: pickRandom([
        `POV : Tu viens de mettre des pneus neufs et ta monoplace décide d'abandonner (${dnfRes.dnfReason})... Force à ${dnfDrv.code} 😭🔧`,
        `Les fans de ${dnfDrv.code} devant leur télé au ${summary.gpName} après « ${dnfRes.dnfReason} » : 📺💥💀`,
      ]),
      likes: 9400 + Math.round(Math.random() * 7500),
      reposts: 2100 + Math.round(Math.random() * 1400),
    });
  }

  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const myRes =
    state.mode === 'driver' && state.playerDriverId
      ? summary.results.find((r) => r.driverId === state.playerDriverId)
      : summary.results.filter((r) => r.teamId === team.id).sort((a, b) => a.position - b.position)[0];

  if (myRes) {
    posts.push({
      id: `soc-fan-${summary.season}-${summary.round}`,
      round: summary.round,
      authorName: 'Apex Telemetry FanClub',
      handle: '@ApexFanWall',
      verified: true,
      avatarColor: '#38BDF8',
      tag: 'FAN',
      content: myRes.dnf
        ? `Dur pour ${team.shortName} au ${summary.gpName}... Mais le rythme était là, on revient plus fort ! 💪`
        : myRes.position <= 3
        ? `INCROYABLE PODIUM P${myRes.position} pour ${team.shortName} au ${summary.gpName} !! Les data de dégradation pneus étaient chirurgicales 📈🔥`
        : `Belle gestion stratégique de ${team.shortName} (P${myRes.position}, ${myRes.overtakesMade} dépassement(s)) ! Hâte de voir les prochaines évolutions R&D 👀`,
      likes: 3100 + Math.round(state.relations.fanHype * 95),
      reposts: 420 + Math.round(state.relations.fanHype * 14),
    });
  }

  return posts;
}

export function publishPlayerSocialPost(
  state: CareerState,
  postType: PlayerSocialPostType
): CareerState {
  if (state.lastSocialPostRound === state.currentRound) return state;
  const team = state.teams.find((t) => t.id === state.playerTeamId)!;
  const engName = team.staff.raceEngineer?.name ?? `mon ingénieur`;
  const rival = state.rivalry
    ? state.drivers.find((d) => d.id === state.rivalry!.rivalDriverId)
    : null;
  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));

  let content = '';
  let replyHandle = '@F1PaddockFR';
  let replyText = '';
  const rel = { ...state.relations };

  if (postType === 'THANKS') {
    content = pickRandom([
      `Immense merci aux fans et à toute l'équipe ${team.shortName} pour le soutien ! On continue de pousser à 100% pour le prochain Grand Prix. 🏁🔥`,
      `Retour à l'usine demain matin avec le sourire 💪 Merci pour tous vos messages après ce week-end, on ne lâche rien chez ${team.shortName} !`,
      `Quelle énergie dans les tribunes cette saison ! On se retrouve très vite en piste pour aller chercher de gros points 🙌🏎️`,
    ]);
    replyHandle = '@SupporterF1_';
    replyText = 'On est derrière toi à fond cette saison ! Allez cherche le podium 🔥';
    rel.fanHype = clamp(rel.fanHype + 5);
    rel.teamTrust = clamp(rel.teamTrust + 3);
    rel.teammateRelation = clamp(rel.teammateRelation + 2);
  } else if (postType === 'RIVAL') {
    content = rival
      ? pickRandom([
          `Beau duel avec @${rival.lastName} récemment 👀 Mais rendez-vous au prochain virage 1, on ne compte pas rester derrière longtemps ! 🔥🏁`,
          `Chaud devant @${rival.lastName} 😈 Nos derniers relais montrent qu'on revient fort dans tes rétros... À très vite sur la grille !`,
          `Respect à @${rival.lastName}, mais prépare tes rétroviseurs pour le prochain GP — ${team.shortName} arrive à bloc ! ⚡`,
        ])
      : `À tous nos rivaux sur la grille : préparez vos rétroviseurs pour le prochain GP ! 🔥🏎️`;
    replyHandle = rival ? `@${rival.firstName}${rival.lastName}`.replace(/\s+/g, '') : '@F1PaddockFR';
    replyText = pickRandom([
      'On verra bien ça en Q3 samedi 😉',
      'J’aime la confiance ! Rendez-vous au premier freinage 🏁',
      'Les chronos parleront dimanche, bonne chance 👀',
    ]);
    rel.fanHype = clamp(rel.fanHype + 9);
    rel.teammateRelation = clamp(rel.teammateRelation - 3);
  } else if (postType === 'ENGINEER') {
    content = pickRandom([
      `Gros coup de chapeau à ${engName} pour les soirées télémétrie et les réglages millimétrés ! Un vrai duo sur le mur des stands 🎧📊`,
      `On ne montre jamais assez le boulot de l'ombre : merci ${engName} et toute l'équipe data de ${team.shortName} pour la confiance ! 💻🏎️`,
      `Session simulateur bouclée avec ${engName} ✅ On a trouvé un super équilibre pour le prochain circuit !`,
    ]);
    replyHandle = `@${team.shortName.replace(/\s+/g, '')}F1`;
    replyText = `${engName} approuve ce message depuis le mur des stands ! 🎧💪`;
    rel.engineerRelation = clamp(rel.engineerRelation + 7);
    rel.teamTrust = clamp(rel.teamTrust + 4);
  } else if (postType === 'LIFESTYLE') {
    const ownedLux = state.personalFinances?.ownedLifestyleIds
      .map((id) => LIFESTYLE_ITEMS.find((i) => i.id === id))
      .filter((i): i is NonNullable<typeof i> => Boolean(i)) ?? [];
    const latestItem = ownedLux[ownedLux.length - 1];
    content = latestItem
      ? `Off-track recharge avant le prochain vol ✈️ Profiter un peu de « ${latestItem.name} » (${latestItem.icon}) puis retour au boulot à 200% !`
      : `Entre deux Grands Prix : entraînement physique, soleil de Monaco et préparation mentale ☀️🏋️ Prêt pour la suite !`;
    replyHandle = '@PaddockStyleF1';
    replyText = 'La vie de pilote F1 fait tellement rêver 😍🔥';
    rel.fanHype = clamp(rel.fanHype + 7);
    rel.sponsorRating = clamp(rel.sponsorRating + 5);
  } else {
    content = pickRandom([
      `Super tournage aujourd'hui avec nos partenaires officiels ! Fier de porter les couleurs de ${team.shortName} et de nos sponsors cette saison. 🤝✨`,
      `Coulisses du Paddock Club avec nos sponsors aujourd'hui 📸 Sans leur soutien, aucune performance en piste ne serait possible !`,
      `Journée média bouclée avec nos partenaires 🎙️ De très belles surprises arrivent pour les fans cette saison !`,
    ]);
    replyHandle = '@F1BusinessNews';
    replyText = 'Les marques adorent cette visibilité — excellente opération commerciale 📈';
    rel.sponsorRating = clamp(rel.sponsorRating + 8);
    rel.fanHype = clamp(rel.fanHype + 3);
  }

  const newPost: SocialPost = {
    id: `soc-player-${Date.now()}`,
    round: state.currentRound,
    authorName: state.managerName,
    handle: `@${state.managerName.replace(/\s+/g, '')}`,
    verified: true,
    avatarColor: team.color,
    tag: 'VOUS',
    content,
    likes: 4200 + Math.round(rel.fanHype * 140),
    reposts: 650 + Math.round(rel.fanHype * 22),
    reply: { handle: replyHandle, text: replyText },
  };

  return {
    ...state,
    relations: rel,
    lastSocialPostRound: state.currentRound,
    socialPosts: [newPost, ...state.socialPosts].slice(0, 40),
  };
}

// === FACE-À-FACE RIVAL PRESS CONFERENCE (Before Big GPs / Every 3 Rounds) ===
export function generateRivalFaceOffConference(
  state: CareerState,
  nextCircuit: Circuit
): RivalPressConference | null {
  if (!state.rivalry) return null;
  const isMarquee = ['monaco', 'silverstone', 'monza', 'spa', 'suzuka', 'abudhabi', 'lasvegas'].includes(
    nextCircuit.id
  );
  if (!isMarquee && state.currentRound % 3 !== 0) return null;

  const rival = state.drivers.find((d) => d.id === state.rivalry!.rivalDriverId);
  if (!rival) return null;
  const rivalTeam = state.teams.find((t) => t.id === rival.teamId);
  const myTeam = state.teams.find((t) => t.id === state.playerTeamId);
  const outlet = pickRandom(['Canal+ F1 Live', 'Sky Sports F1', 'F1 TV Conférence FIA', "L'Équipe"]);

  const scenarios = [
    {
      rivalQuote: `« Franchement, ${state.managerName} parle beaucoup dans les médias, mais sur un circuit aussi exigeant que ${nextCircuit.gpName}, on va vite voir qui a vraiment le rythme en Q3 ! »`,
      options: [
        {
          id: 'fo-fire',
          tone: 'CONFIDENT' as const,
          toneLabel: 'Réplique Cinglante',
          text: `« Regarde le classement H2H (${state.rivalry.playerWins}-${state.rivalry.rivalWins}), ${rival.firstName}. Garde ton souffle pour mes échappements dimanche ! »`,
          effectsSummary: '+10 Hype Fans • +12 Tension Rivalité • +3 Réputation • -3 Harmonie',
          effects: { fanHype: 10, reputation: 3, teammateRelation: -3 },
          headlineQuote: `« Garde ton souffle pour mes échappements dimanche à ${nextCircuit.city} ! »`,
        },
        {
          id: 'fo-ice',
          tone: 'TECHNICAL' as const,
          toneLabel: 'Glacial & Analytique',
          text: `« Je laisse ${rival.lastName} faire le spectacle au micro. Nos simulations de longs relais chez ${myTeam?.shortName ?? 'nous'} répondent déjà à sa question. »`,
          effectsSummary: '+7 Complicité Ingénieur • +6 Confiance Écurie • +55 XP',
          effects: { engineerRelation: 7, teamTrust: 6, xpDelta: 55 },
          headlineQuote: `« Nos longs relais répondront sur l'asphalte, pas au micro. »`,
        },
        {
          id: 'fo-humor',
          tone: 'HUMOR' as const,
          toneLabel: 'Sourire & Pique Légère',
          text: `« C'est mignon de voir qu'il pense autant à moi avant même les Essais Libres ! Ça prouve qu'on commence à lui faire peur. »`,
          effectsSummary: '+8 Hype Fans • +6 Sponsors • +2 Réputation',
          effects: { fanHype: 8, sponsorRating: 6, reputation: 2 },
          headlineQuote: `« S'il parle déjà de moi le jeudi, c'est qu'on commence à l'inquiéter ! »`,
        },
      ],
    },
    {
      rivalQuote: `« À ${nextCircuit.city}, les freinages tardifs ne pardonnent pas. La dernière fois, ${myTeam?.shortName ?? 'leur écurie'} a eu de la chance avec la stratégie, mais dimanche ce sera à la régulière ! »`,
      options: [
        {
          id: 'fo2-defend',
          tone: 'TEAM' as const,
          toneLabel: 'Défendre ton Mur des Stands',
          text: `« Ce n'est pas de la chance quand tes ingénieurs lisent mieux la course que ${rivalTeam?.shortName ?? 'les autres'}. On va recommencer dimanche ! »`,
          effectsSummary: '+9 Complicité Ingénieur • +6 Confiance Écurie • +4 Hype',
          effects: { engineerRelation: 9, teamTrust: 6, fanHype: 4 },
          headlineQuote: `« Ce n'est pas de la chance quand ton mur des stands est plus malin ! »`,
        },
        {
          id: 'fo2-bet',
          tone: 'CONFIDENT' as const,
          toneLabel: 'Lancer un Pari Paddock',
          text: `« Parfait ! Rendez-vous au premier virage roue contre roue — et celui qui finit derrière paie le champagne dimanche soir ! »`,
          effectsSummary: '+11 Hype Fans • +8 Sponsors • +45 XP',
          effects: { fanHype: 11, sponsorRating: 8, xpDelta: 45 },
          headlineQuote: `« Rendez-vous au virage 1 : le perdant paie le champagne dimanche soir ! »`,
        },
        {
          id: 'fo2-calm',
          tone: 'SPONSOR' as const,
          toneLabel: 'Fair-Play Médiatique',
          text: `« Les fans paient leur billet pour voir ce genre de duel intense entre ${myTeam?.shortName ?? 'nous'} et ${rivalTeam?.shortName ?? 'eux'}. Que le meilleur gagne ! »`,
          effectsSummary: '+9 Sponsors • +5 Harmonie • +4 Hype',
          effects: { sponsorRating: 9, teammateRelation: 5, fanHype: 4 },
          headlineQuote: `« Les fans veulent un grand duel à ${nextCircuit.city} — que le meilleur gagne ! »`,
        },
      ],
    },
  ];

  const picked = pickRandom(scenarios);
  return {
    id: `faceoff-${state.season}-${state.currentRound}-${Date.now()}`,
    round: state.currentRound,
    gpName: nextCircuit.gpName,
    outlet,
    rivalDriverId: rival.id,
    rivalName: `${rival.firstName} ${rival.lastName}`,
    rivalTeam: rivalTeam?.shortName ?? 'Rival',
    rivalColor: rivalTeam?.color ?? '#E10600',
    rivalQuote: picked.rivalQuote,
    options: picked.options,
  };
}

export function resolveRivalPressConference(state: CareerState, optionId: string): CareerState {
  const conf = state.rivalPressConference;
  if (!conf) return state;
  const opt = conf.options.find((o) => o.id === optionId);
  if (!opt) return state;

  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
  const ef = opt.effects;
  const drivers = state.drivers.map((d) => ({ ...d }));

  if (state.mode === 'driver' && state.playerDriverId) {
    const p = drivers.find((d) => d.id === state.playerDriverId);
    if (p) {
      if (ef.reputation) p.reputation = clamp(p.reputation + ef.reputation);
      if (ef.xpDelta) {
        const totalXp = (p.xp ?? 0) + ef.xpDelta;
        p.skillPoints = (p.skillPoints ?? 0) + Math.floor(totalXp / 350);
        p.xp = totalXp % 350;
      }
    }
  }

  const tensionDelta = opt.tone === 'CONFIDENT' ? 12 : opt.tone === 'HUMOR' ? 6 : 3;
  const nextRivalry = state.rivalry
    ? { ...state.rivalry, tension: clamp(state.rivalry.tension + tensionDelta) }
    : null;

  const relations = {
    ...state.relations,
    fanHype: clamp(state.relations.fanHype + (ef.fanHype ?? 0)),
    teamTrust: clamp(state.relations.teamTrust + (ef.teamTrust ?? 0)),
    engineerRelation: clamp(state.relations.engineerRelation + (ef.engineerRelation ?? 0)),
    teammateRelation: clamp(state.relations.teammateRelation + (ef.teammateRelation ?? 0)),
    sponsorRating: clamp(state.relations.sponsorRating + (ef.sponsorRating ?? 0)),
    rivalTension: nextRivalry ? nextRivalry.tension : state.relations.rivalTension,
  };

  const article: PressArticle = {
    id: `art-fo-${Date.now()}`,
    round: conf.round,
    season: state.season,
    outlet: conf.outlet,
    tag: 'UNE',
    headline: `CLASH EN CONFÉRENCE FIA : ${state.managerName.toUpperCase()} RÉPLIQUE À ${conf.rivalName.toUpperCase()} !`,
    lead: `Ambiance électrique avant le ${conf.gpName} ! Après la pique du pilote ${conf.rivalTeam}, la tension est montée d'un cran devant les caméras.`,
    quote: opt.headlineQuote,
  };

  return {
    ...state,
    drivers,
    rivalry: nextRivalry,
    relations,
    rivalPressConference: null,
    pressArticles: [article, ...state.pressArticles].slice(0, 45),
  };
}
