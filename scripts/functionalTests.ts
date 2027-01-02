import assert from 'node:assert/strict';
import { ENGINE_SUPPLIER_OPTIONS } from '../src/data/careerDeepData';
import { getCarOverall, getDriverOverall } from '../src/data/constants';
import { CIRCUITS } from '../src/data/circuits';
import { MY_TEAM_ENGINE_SUPPLIERS } from '../src/data/feederSeries';
import { createInitialDrivers, createInitialTeams } from '../src/data/teamsAndDrivers';
import { simulateQualifyingSession } from '../src/engine/practiceQualiEngine';
import {
  autoPrepareWeeklyAgenda,
  createNewDriverCareer,
  createNewManagerCareer,
  grantFactoryMoraleBonus,
  investDriverSkillPoint,
  launchUpgradeProject,
  performWeeklyAgendaAction,
  renewTeamDriverContract,
  runRookieFp1Session,
  rushUpgradeProject,
  setDriverHobby,
  setDriverPet,
  setDriverRelationship,
  setDriverResidence,
  setDriverStyle,
  setDriverTrainingFocus,
  setTeamPriorityPolicy,
  simulateQuickWeekend,
  startNextSeason,
  switchEngineSupplier,
  takeEmergencyInvestorInjection,
  triggerPersonalPerkAction,
} from '../src/engine/careerEngine';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  ✓ ${name}`);
}

console.log('=== APEX F1 SIMULATOR — SUITE DE TESTS FONCTIONNELS ===');

test('1. Calibrage officiel F1 2026 : 11 écuries & 22 pilotes titulaires ordonnés', () => {
  const teams = createInitialTeams();
  const drivers = createInitialDrivers();
  assert.equal(teams.length, 11, '11 écuries F1 attendues');
  assert.equal(teams[0].id, 'mercedes', 'Mercedes doit être #1 (Champions 2026)');
  assert.equal(teams[1].id, 'ferrari', 'Ferrari doit être #2');
  assert.equal(teams[10].id, 'cadillac', 'Cadillac doit être #11');
  assert.ok(getCarOverall(teams[0].car) > getCarOverall(teams[10].car), 'Mercedes > Cadillac');

  const activeDrivers = drivers.filter((d) => d.teamId !== null);
  assert.equal(activeDrivers.length, 22, '22 pilotes titulaires attendus');
  const antonelli = drivers.find((d) => d.id === 'antonelli')!;
  assert.equal(antonelli.teamId, 'mercedes');
  assert.equal(antonelli.seat, 1);
  assert.ok(getDriverOverall(antonelli.stats) >= 93, 'Antonelli champion 2026 >= 93 OVR');
});

test('2. Calibrage officiel des 5 motoristes 2026 cohérent (My Team + Contrats)', () => {
  assert.equal(MY_TEAM_ENGINE_SUPPLIERS.length, 5);
  assert.equal(ENGINE_SUPPLIER_OPTIONS.length, 5);
  assert.equal(MY_TEAM_ENGINE_SUPPLIERS[0].id, 'Mercedes');
  assert.equal(MY_TEAM_ENGINE_SUPPLIERS[0].powerUnit, 96);
  assert.equal(MY_TEAM_ENGINE_SUPPLIERS[4].id, 'Honda');
  assert.equal(MY_TEAM_ENGINE_SUPPLIERS[4].powerUnit, 83);
  const rbpt = ENGINE_SUPPLIER_OPTIONS.find((e) => e.id === 'RBPT Ford');
  assert.ok(rbpt && rbpt.powerUnit === 91, 'ID unifié RBPT Ford présent à 91 PU');
});

test('3. Fondation My Team : déduction réelle Moteur + Salaires Pilotes #1 & #2 + Journal', () => {
  const state = createNewManagerCareer({
    managerName: 'Alex Principal',
    teamId: 'myteam-custom',
    seasonLength: 10,
    myTeam: {
      name: 'Apex Test F1',
      shortName: 'Apex Test',
      color: '#E10600',
      secondaryColor: '#0F172A',
      country: 'France',
      flag: '🇫🇷',
      engineSupplierId: 'Ferrari', // $12.2M -> 65% = $7.93M
      driver1Id: 'tsunoda', // $6.5M -> 65% = $4.23M
      driver2Id: 'dunne', // $1.5M -> 65% = $0.98M
    },
  });

  const myTeam = state.teams.find((t) => t.id === 'myteam-custom')!;
  assert.equal(state.teams.length, 12, 'Grille étendue à 12 écuries (24 voitures)');
  // Expected: 55 - 7.93 - 4.23 - 0.98 - 5.0 = 36.86
  assert.ok(Math.abs(myTeam.budget - 36.86) < 0.05, `Budget net attendu ~36.86M, reçu ${myTeam.budget}M`);
  assert.equal(state.transactions.length, 5, '5 lignes comptables de fondation attendues');
  assert.ok(state.transactions.some((tx) => tx.label.includes('Tsunoda') && tx.amount < 0));
  assert.ok(state.transactions.some((tx) => tx.label.includes('Dunne') && tx.amount < 0));
});

test('4. Carrière Pilote (F2 → F1) : création, énergie agenda & points de compétence', () => {
  let state = createNewDriverCareer({
    firstName: 'Léo',
    lastName: 'Martin',
    code: 'MAR',
    number: 21,
    nationality: 'France',
    flag: '🇫🇷',
    archetype: 'BALANCED',
    category: 'F2',
    teamId: 'f2-art',
  });
  const drv = state.drivers.find((d) => d.id === state.playerDriverId)!;
  assert.ok(drv && drv.stats.qualiPace >= 70);
  // Give skill points and upgrade
  drv.skillPoints = 4;
  const before = drv.stats.pace;
  state = investDriverSkillPoint(state, 'pace');
  const after = state.drivers.find((d) => d.id === state.playerDriverId)!.stats.pace;
  assert.equal(after, before + 1, 'Point de compétence investi avec succès');

  const actionsBefore = state.weeklyActionsRemaining;
  state = performWeeklyAgendaAction(state, 'SIMULATOR');
  assert.equal(state.weeklyActionsRemaining, actionsBefore - 1, 'Action agenda consommée');
});

test('5. Manager R&D + Heures Sup. (-1 GP) + Changement Motoriste', () => {
  let state = createNewManagerCareer({ managerName: 'Boss', teamId: 'ferrari', seasonLength: 10 });
  const initBudget = state.teams.find((t) => t.id === 'ferrari')!.budget;
  state = launchUpgradeProject(state, 'aeroHigh', 'BALANCED');
  const teamAfterLaunch = state.teams.find((t) => t.id === 'ferrari')!;
  assert.equal(teamAfterLaunch.activeUpgrades.length, 1);
  assert.ok(teamAfterLaunch.budget < initBudget);

  const upgId = teamAfterLaunch.activeUpgrades[0].id;
  const weeksBefore = teamAfterLaunch.activeUpgrades[0].weeksRemaining;
  state = rushUpgradeProject(state, upgId);
  const teamAfterRush = state.teams.find((t) => t.id === 'ferrari')!;
  const rem = teamAfterRush.activeUpgrades[0]?.weeksRemaining ?? 0;
  assert.equal(rem, Math.max(0, weeksBefore - 1), 'Heures sup. ont bien réduit le délai de 1 GP');

  state = switchEngineSupplier(state, 'Mercedes');
  assert.equal(state.teams.find((t) => t.id === 'ferrari')!.engineSupplier, 'Mercedes');
});

test('6. Manager RH : Prolongation contrat, Politique équipe, Focus Train., Prime Usine & Investisseurs', () => {
  let state = createNewManagerCareer({ managerName: 'Boss', teamId: 'mercedes', seasonLength: 10 });
  const ant = state.drivers.find((d) => d.id === 'antonelli')!;
  const yearsBefore = ant.contractYears;
  state = renewTeamDriverContract(state, 'antonelli', 2);
  assert.ok(state.drivers.find((d) => d.id === 'antonelli')!.contractYears > yearsBefore);

  state = setTeamPriorityPolicy(state, 'SEAT1');
  assert.equal(state.teamPriorityPolicy, 'SEAT1');
  assert.equal(state.spareParts.priorityDriverId, 'antonelli');

  state = setDriverTrainingFocus(state, 'antonelli', 'tireManagement');
  assert.equal(state.driverTrainingFocus?.['antonelli'], 'tireManagement');

  const pitBefore = state.teams.find((t) => t.id === 'mercedes')!.staff.pitCrewRating;
  state = grantFactoryMoraleBonus(state);
  assert.equal(state.teams.find((t) => t.id === 'mercedes')!.staff.pitCrewRating, Math.min(99, pitBefore + 1));

  const cashBefore = state.teams.find((t) => t.id === 'mercedes')!.budget;
  state = takeEmergencyInvestorInjection(state);
  assert.ok(Math.abs(state.teams.find((t) => t.id === 'mercedes')!.budget - (cashBefore + 10)) < 0.05);
});

test('7. Règle FIA Test Jeune Pilote EL1 (Quota 2/2 + Prime Conformité +$2.5M)', () => {
  let state = createNewManagerCareer({ managerName: 'Boss', teamId: 'alpine', seasonLength: 10 });
  const cash0 = state.teams.find((t) => t.id === 'alpine')!.budget;
  state = runRookieFp1Session(state, 'dunne');
  assert.equal(state.rookieFp1DoneThisSeason, 1);
  assert.ok(Math.abs(state.teams.find((t) => t.id === 'alpine')!.budget - (cash0 + 0.8)) < 0.05);

  // Advance round to run 2nd session
  state = { ...state, currentRound: 2 };
  const cash1 = state.teams.find((t) => t.id === 'alpine')!.budget;
  state = runRookieFp1Session(state, 'fornaroli');
  assert.equal(state.rookieFp1DoneThisSeason, 2);
  assert.ok(Math.abs(state.teams.find((t) => t.id === 'alpine')!.budget - (cash1 + 3.3)) < 0.05, 'Bonus $0.8M + $2.5M = $3.3M');
});

test('8. Simulation Rapide Complète d’un GP (Qualifs + Physique Course 2D + Post-Race sans NaN)', () => {
  const initial = createNewManagerCareer({
    managerName: 'Boss',
    teamId: 'mercedes',
    seasonLength: 10,
  });
  const afterGp = simulateQuickWeekend(initial);
  assert.equal(afterGp.weekendPhase, 'POST_RACE');
  assert.equal(afterGp.completedRaces.length, 1);
  const summary = afterGp.lastCompletedRace!;
  assert.equal(summary.results.length, 22, '22 voitures classées sur le GP');
  assert.ok(
    summary.results.every(
      (r) => Number.isFinite(r.points) && Number.isFinite(r.avgLapTime) && (r.bestLapTime === null || Number.isFinite(r.bestLapTime))
    )
  );
  const totalPts = summary.results.reduce((acc, r) => acc + r.points, 0);
  assert.ok(totalPts >= 101 && totalPts <= 102, `Total points FIA valide (${totalPts})`);
});

test('9. Transition Multi-Saison complète (10 GP simulés → startNextSeason 2027)', () => {
  let state = createNewManagerCareer({ managerName: 'Boss', teamId: 'mclaren', seasonLength: 10 });
  for (let i = 0; i < 10; i++) {
    state = simulateQuickWeekend(state);
    state = { ...state, weekendPhase: 'HUB' };
  }
  assert.equal(state.seasonFinished, true, 'Saison de 10 GP terminée');
  assert.equal(state.completedRaces.length, 10);

  const s2027 = startNextSeason(state);
  assert.equal(s2027.season, 2027, 'Passage propre en saison 2027');
  assert.equal(s2027.currentRound, 1);
  assert.equal(s2027.rookieFp1DoneThisSeason, 0, 'Quota EL1 Rookie remis à zéro');
  assert.equal(s2027.seasonHistory.length, 1, 'Saison 2026 archivée au Panthéon');
});

test('10. Vie Perso Pilote enrichie (Couple, Résidence Monaco, Hobby, Docu +$450k & Simu)', () => {
  let drvState = createNewDriverCareer({
    firstName: 'Léo',
    lastName: 'Valen',
    code: 'VAL',
    number: 27,
    nationality: 'France',
    flag: '🇫🇷',
    archetype: 'BALANCED',
    category: 'F1',
    teamId: 'ferrari',
    seasonLength: 10,
  });
  const cashStart = drvState.personalFinances.cash;
  const engBefore = drvState.relations.engineerRelation;
  drvState = setDriverRelationship(drvState, 'ENGINEER_PARTNER', 'Clara');
  assert.equal(drvState.personalFinances.personalLife?.relationship, 'ENGINEER_PARTNER');
  assert.ok(drvState.relations.engineerRelation >= engBefore);

  drvState = setDriverResidence(drvState, 'MONACO');
  assert.equal(drvState.personalFinances.personalLife?.residence, 'MONACO');
  assert.ok(Math.abs(drvState.personalFinances.cash - (cashStart - 1.5)) < 0.05);

  drvState = setDriverHobby(drvState, 'PADEL');
  assert.equal(drvState.personalFinances.personalLife?.hobby, 'PADEL');

  const hypeBefore = drvState.relations.fanHype;
  const cashPreDocu = drvState.personalFinances.cash;
  drvState = triggerPersonalPerkAction(drvState, 'perk-docu-series');
  assert.ok(Math.abs(drvState.personalFinances.cash - (cashPreDocu + 0.45)) < 0.05);
  assert.ok(drvState.relations.fanHype >= Math.min(100, hypeBefore + 1));

  const afterRace = simulateQuickWeekend(drvState);
  assert.equal(afterRace.weekendPhase, 'POST_RACE');
  assert.ok(Number.isFinite(afterRace.personalFinances.cash) && Number.isFinite(afterRace.energy));
});

test('11. Lifestyle v2 Pilote (Compagnon Animal, Style Signature, Fashion Week & Prestige)', () => {
  let drvState = createNewDriverCareer({
    firstName: 'Léo',
    lastName: 'Valen',
    code: 'VAL',
    number: 27,
    nationality: 'France',
    flag: '🇫🇷',
    archetype: 'BALANCED',
    category: 'F1',
    teamId: 'ferrari',
    seasonLength: 10,
  });
  const pStart = drvState.personalFinances.prestige;
  drvState = setDriverPet(drvState, 'BULLDOG', 'Enzo');
  assert.equal(drvState.personalFinances.personalLife?.pet, 'BULLDOG');
  assert.equal(drvState.personalFinances.personalLife?.petName, 'Enzo');
  assert.ok(drvState.personalFinances.prestige > pStart);

  const pAfterPet = drvState.personalFinances.prestige;
  drvState = setDriverStyle(drvState, 'LUXURY_WATCH');
  assert.equal(drvState.personalFinances.personalLife?.style, 'LUXURY_WATCH');
  assert.ok(drvState.personalFinances.prestige > pAfterPet);

  const cashPre = drvState.personalFinances.cash;
  drvState = triggerPersonalPerkAction(drvState, 'perk-fashion-week');
  assert.ok(Math.abs(drvState.personalFinances.cash - (cashPre + 0.22)) < 0.05);

  const afterRace = simulateQuickWeekend(drvState);
  assert.equal(afterRace.weekendPhase, 'POST_RACE');
  assert.ok(Number.isFinite(afterRace.personalFinances.cash) && Number.isFinite(afterRace.personalFinances.prestige));
});

test('12. IA Qualifs (Légende > Standard) & Interviews Manager à 4 réponses', () => {
  let mgr = createNewManagerCareer({ managerName: 'Boss', teamId: 'ferrari', seasonLength: 10 });
  mgr = simulateQuickWeekend(mgr);
  assert.ok(mgr.pendingInterview, 'Interview Manager générée après le GP');
  assert.ok(mgr.pendingInterview!.options.length >= 4, 'Q1 Manager possède au moins 4 réponses distinctes');
  if (mgr.pendingInterview!.followUp) {
    assert.ok(mgr.pendingInterview!.followUp.options.length >= 3, 'Q2 possède ≥ 3 réponses');
  }

  // Average pole lap over 5 runs on LEGEND vs STANDARD
  const teams = createInitialTeams();
  const drivers = createInitialDrivers();
  const circuit = CIRCUITS[0];
  let sumStd = 0;
  let sumLeg = 0;
  for (let i = 0; i < 5; i++) {
    const qStd = simulateQualifyingSession(circuit, teams, drivers, 'ferrari', 85, false, false, null, 0, 'STANDARD');
    const qLeg = simulateQualifyingSession(circuit, teams, drivers, 'ferrari', 85, false, false, null, 0, 'LEGEND');
    sumStd += qStd[0].bestTime;
    sumLeg += qLeg[0].bestTime;
  }
  assert.ok(sumLeg / 5 < sumStd / 5, `IA Légende (${(sumLeg / 5).toFixed(2)}s) doit être plus rapide que Standard (${(sumStd / 5).toFixed(2)}s)`);
});

test('13. Choix du Coéquipier au départ (Baquet #2, Transfert grille & Agent libre)', () => {
  const assertGridBalanced = (state: ReturnType<typeof createNewDriverCareer>, label: string) => {
    const active = state.drivers.filter((d) => d.teamId !== null);
    assert.equal(active.length, 22, `${label} : 22 pilotes actifs`);
    for (const t of state.teams) {
      const members = active.filter((d) => d.teamId === t.id);
      assert.equal(members.length, 2, `${label} : ${t.id} doit avoir exactement 2 pilotes`);
    }
  };

  // Case A: Keep Seat #2 teammate (Leclerc) at Ferrari -> Hamilton displaced
  const baseInitDrivers = createInitialDrivers();
  const ferrariSeat1 = baseInitDrivers.find((d) => d.teamId === 'ferrari' && d.seat === 1)!;
  const ferrariSeat2 = baseInitDrivers.find((d) => d.teamId === 'ferrari' && d.seat === 2)!;
  const sSeat2 = createNewDriverCareer({
    firstName: 'Léo',
    lastName: 'Valen',
    code: 'VAL',
    number: 27,
    nationality: 'France',
    flag: '🇫🇷',
    archetype: 'BALANCED',
    category: 'F1',
    teamId: 'ferrari',
    teammateDriverId: ferrariSeat2.id,
    seasonLength: 10,
  });
  assertGridBalanced(sSeat2, 'Seat #2');
  const s2Pick = sSeat2.drivers.find((d) => d.id === ferrariSeat2.id)!;
  const s2Displaced = sSeat2.drivers.find((d) => d.id === ferrariSeat1.id)!;
  const s2Player = sSeat2.drivers.find((d) => d.id === 'player-driver')!;
  assert.equal(s2Pick.teamId, 'ferrari');
  assert.equal(s2Pick.seat, 1);
  assert.equal(s2Player.teamId, 'ferrari');
  assert.equal(s2Player.seat, 2);
  assert.equal(s2Displaced.teamId, null);

  // Case B: Pick driver from another team (Verstappen from Red Bull) -> swap keeps Red Bull at 2 drivers
  const otherDrv = baseInitDrivers.find((d) => d.id === 'verstappen') ?? baseInitDrivers.find((d) => d.teamId !== 'ferrari' && d.teamId !== null)!;
  const otherTeamId = otherDrv.teamId!;
  const sSwap = createNewDriverCareer({
    firstName: 'Léo',
    lastName: 'Valen',
    code: 'VAL',
    number: 27,
    nationality: 'France',
    flag: '🇫🇷',
    archetype: 'BALANCED',
    category: 'F1',
    teamId: 'ferrari',
    teammateDriverId: otherDrv.id,
    seasonLength: 10,
  });
  assertGridBalanced(sSwap, 'Swap');
  const swPick = sSwap.drivers.find((d) => d.id === otherDrv.id)!;
  assert.equal(swPick.teamId, 'ferrari');
  assert.equal(swPick.seat, 1);
  assert.equal(sSwap.drivers.filter((d) => d.teamId === otherTeamId).length, 2);

  // Case C: Pick a free agent
  const freeAgent = baseInitDrivers.find((d) => d.teamId === null)!;
  const sFree = createNewDriverCareer({
    firstName: 'Léo',
    lastName: 'Valen',
    code: 'VAL',
    number: 27,
    nationality: 'France',
    flag: '🇫🇷',
    archetype: 'BALANCED',
    category: 'F1',
    teamId: 'ferrari',
    teammateDriverId: freeAgent.id,
    seasonLength: 10,
  });
  assertGridBalanced(sFree, 'Free Agent');
  const faPick = sFree.drivers.find((d) => d.id === freeAgent.id)!;
  assert.equal(faPick.teamId, 'ferrari');
  assert.equal(faPick.seat, 1);
});

test('14. Préparation Auto Semaine (autoPrepareWeeklyAgenda) : repos si fatigué, 2 créneaux consommés', () => {
  const sLow = createNewDriverCareer({
    firstName: 'Léo',
    lastName: 'Valen',
    code: 'VAL',
    number: 27,
    nationality: 'France',
    flag: '🇫🇷',
    archetype: 'BALANCED',
    category: 'F1',
    teamId: 'ferrari',
    seasonLength: 10,
  });
  const tired = { ...sLow, energy: 40, weeklyActionsRemaining: 2, weeklyActionsDone: [] };
  const res1 = autoPrepareWeeklyAgenda(tired);
  assert.equal(res1.state.weeklyActionsRemaining, 0);
  assert.equal(res1.actions.length, 2);
  assert.equal(res1.actions[0], 'REST_LUXURY');
  assert.ok(res1.state.energy >= 0 && res1.state.energy <= 100);

  const fresh = { ...sLow, energy: 92, weeklyActionsRemaining: 2, weeklyActionsDone: [] };
  const res2 = autoPrepareWeeklyAgenda(fresh);
  assert.equal(res2.state.weeklyActionsRemaining, 0);
  assert.equal(res2.actions[0], 'SIMULATOR');
  assert.ok(res2.actions.includes('FITNESS'));
  assert.ok(res2.state.energy >= 0 && res2.state.energy <= 100);
});

console.log(`\n✅ TOUS LES TESTS FONCTIONNELS RÉUSSIS (${passed}/${passed}) !`);
