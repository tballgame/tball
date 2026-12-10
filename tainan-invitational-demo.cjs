const { changeCatalog } = require('./catalog.cjs');
const { registerPlayer, designateCaptain, addTeamPlayer, completeTeamRoster } = require('./registration.js');
const { submitLineup } = require('./model.js');
const { stageRankings, stageFixtures } = require('./stages.cjs');

const scenario = 'tainan-fucheng-2026-invitational';
const title = '2026年臺南市府城桌協邀請賽（團體組模擬）';

const pointLabels = [
  '雙打不限年齡性別',
  '雙打 115 歲組',
  '雙打女子 90 歲組',
  '單打 65 歲',
  '雙打 124 歲組'
];

// Each team's first 9 players are ordered to match the 5 points' age/gender rules:
// P1 (0,1): 不限年齡性別雙打, P2 (2,3): 115歲雙打, P3 (4,5): 女子90歲雙打, P4 (6): 65歲單打, P5 (7,8): 124歲雙打
const teamRosters = [
  // A 組（5 隊）
  { name: '南瀛桌球協會', group: 0, captain: '黃明達', players: ['李佳陞', '曾浩恩', '馮潤賓', '陳源順', '王芝嫻', '留媚詩', '黃明達', '周建華', '崔秀里', '許福勝', '盧盈志'] },
  { name: '麻豆桌球協會', group: 0, captain: '韋忠成', players: ['侯伯憲', '宋一斌', '黃山益', '楊瑞和', '陶麗燕', '葉家瑄', '韋忠成', '張瑞益', '陳義三'] },
  { name: '光武桌球協會', group: 0, captain: '黃禎慶', players: ['陳柏煌', '呂亮緯', '林明俊', '吳文欽', '陳佳惠', '蘇美玲', '王聯華', '黃禎慶', '陳彥甫', '蘇嘉祥'] },
  { name: '捨我其誰', group: 0, captain: '江富志', players: ['陳恩樂', '王彥博', '張棨洺', '吳清松', '高滿足', '宋月雯', '黃聖崴', '江富志', '黃俊傑'] },
  { name: '府城桌球協會(紅隊)', group: 0, captain: '吳隆誠', players: ['彭靖宥', '趙柏宥', '李敬超', '王承堯', '沈志君', '萬庭瑋', '吳隆誠', '鄭良錫', '尤仁義', '周玠儒'] },
  // B 組（4 隊）
  { name: '州北桌球聯誼會', group: 1, captain: '林修賢', players: ['周彣軒', '程楠宏', '甘恆全', '金正田', '鄭惠文', '陳惠娥', '陳登瑞', '林修賢', '陳山江', '張福祥', '劉廷忠', '林榮振'] },
  { name: '嘉義民生桌球協會', group: 1, captain: '林敏榮', players: ['黃祐柏', '張晉將', '陳金木', '王世民', '藍雪菁', '呂瑞玉', '林敏榮', '古金龍', '羅世欣', '陳以杰'] },
  { name: '新化桌球委員會', group: 1, captain: '盧俊榮', players: ['郭男極', '陳建寧', '盧俊榮', '徐錦龍', '劉怡玉', '趙乃儀', '王錦善', '鄭世良', '梁文一'] },
  { name: '府城桌球協會(白隊)', group: 1, captain: '黃福斌', players: ['王冠儒', '張善輔', '黃福斌', '高宗德', '林佩萱', '程麗君', '林嵩山', '楊春興', '黃育崧', '蒲碧恕'] },
  // C 組（4 隊）
  { name: '台南醫師公會', group: 2, captain: '葉士豪', players: ['翁寧駿', '黃崇祐', '葉士豪', '李宗龍', '李雅惠', '劉燕華', '曾萬鳳', '吳澤生', '黃亦廷'] },
  { name: '大旺桌球協會', group: 2, captain: '周晴', players: ['陳昱頎', '呂維霖', '莊知翔', '何勝文', '周晴', '林南君', '徐信益', '許裕翔', '郭凱弘', '陳宗泰'] },
  { name: '自強桌球協會', group: 2, captain: '黃榮基', players: ['李益成', '蔡宜勳', '呂江峯', '黃聖評', '陳佳琪', '翁千婷', '黃榮基', '施振典', '侯廷松', '陳東源', '吳思翰'] },
  { name: '復華桌球協會', group: 2, captain: '李士傑', players: ['林溶徐', '陳偉誠', '蔡承志', '徐賓鴻', '林乃云', '王碧如', '李士傑', '林武達', '王德山', '李錦玫'] }
];

// Deterministic group-stage outcomes: [winnerName, winnerPoints]
// Designed to demonstrate 2/1/0 team points and head-to-head tiebreaker in Group A.
const groupOutcomes = {
  '南瀛桌球協會|麻豆桌球協會': ['麻豆桌球協會', 3],
  '南瀛桌球協會|光武桌球協會': ['南瀛桌球協會', 4],
  '南瀛桌球協會|捨我其誰': ['南瀛桌球協會', 4],
  '南瀛桌球協會|府城桌球協會(紅隊)': ['南瀛桌球協會', 3],
  '麻豆桌球協會|光武桌球協會': ['光武桌球協會', 4],
  '麻豆桌球協會|捨我其誰': ['麻豆桌球協會', 3],
  '麻豆桌球協會|府城桌球協會(紅隊)': ['府城桌球協會(紅隊)', 4],
  '光武桌球協會|捨我其誰': ['光武桌球協會', 3],
  '光武桌球協會|府城桌球協會(紅隊)': ['府城桌球協會(紅隊)', 3],
  '捨我其誰|府城桌球協會(紅隊)': ['府城桌球協會(紅隊)', 4],
  '州北桌球聯誼會|嘉義民生桌球協會': ['州北桌球聯誼會', 3],
  '州北桌球聯誼會|新化桌球委員會': ['州北桌球聯誼會', 4],
  '州北桌球聯誼會|府城桌球協會(白隊)': ['府城桌球協會(白隊)', 3],
  '嘉義民生桌球協會|新化桌球委員會': ['嘉義民生桌球協會', 3],
  '嘉義民生桌球協會|府城桌球協會(白隊)': ['府城桌球協會(白隊)', 4],
  '新化桌球委員會|府城桌球協會(白隊)': ['府城桌球協會(白隊)', 4],
  '台南醫師公會|大旺桌球協會': ['大旺桌球協會', 4],
  '台南醫師公會|自強桌球協會': ['自強桌球協會', 3],
  '台南醫師公會|復華桌球協會': ['復華桌球協會', 4],
  '大旺桌球協會|自強桌球協會': ['大旺桌球協會', 3],
  '大旺桌球協會|復華桌球協會': ['復華桌球協會', 3],
  '自強桌球協會|復華桌球協會': ['復華桌球協會', 4]
};

// 9 distinct players per match for matchFormat '22212' (ordered by the 5 point rules; no repeat players)
function buildNinePlayerLineup(team) {
  const spec = teamRosters.find(item => item.name === team.name);
  const byName = new Map(team.players.map(player => [player.name, player.id]));
  const ids = spec
    ? spec.players.slice(0, 9).map(name => byName.get(name)).filter(Boolean)
    : team.players.slice(0, 9).map(player => player.id);
  return [
    [ids[0], ids[1]],
    [ids[2], ids[3]],
    [ids[4], ids[5]],
    [ids[6]],
    [ids[7], ids[8]]
  ];
}

function playFixture(entry, act, fixture, winnerId, winningPoints, seed) {
  for (const teamId of fixture.teams) {
    const team = entry.tournament.teams.find(item => item.id === teamId);
    submitLineup(entry.tournament, fixture, teamId, buildNinePlayerLineup(team));
  }
  const winnerSide = fixture.teams.indexOf(winnerId);
  for (let point = 0; point < 5; point++) {
    const pointWinner = point < winningPoints ? winnerSide : 1 - winnerSide;
    const score = [0, 0];
    score[pointWinner] = 3;
    score[1 - pointWinner] = (point + seed) % 3;
    const pointId = fixture.points[point].id;
    act('score', pointId
      ? { pointId, home: String(score[0]), away: String(score[1]) }
      : { fixture: fixture.id, point: String(point), home: String(score[0]), away: String(score[1]) });
  }
}

function playKnockoutFixture(entry, act, fixture, winnerId, loserPoints, seed) {
  for (const teamId of fixture.teams) {
    const team = entry.tournament.teams.find(item => item.id === teamId);
    submitLineup(entry.tournament, fixture, teamId, buildNinePlayerLineup(team));
  }
  const winnerSide = fixture.teams.indexOf(winnerId);
  // Winner clinches 3 points on the last played point (total played = 3 + loserPoints; score is 3:0, 3:1, or 3:2)
  const totalPlayed = 3 + loserPoints;
  for (let point = 0; point < totalPlayed; point++) {
    const isLast = point === totalPlayed - 1;
    const pointWinner = isLast || point >= loserPoints ? winnerSide : 1 - winnerSide;
    const score = [0, 0];
    score[pointWinner] = 3;
    score[1 - pointWinner] = (point + seed) % 3;
    const pointId = fixture.points[point].id;
    act('score', pointId
      ? { pointId, home: String(score[0]), away: String(score[1]) }
      : { fixture: fixture.id, point: String(point), home: String(score[0]), away: String(score[1]) });
  }
}

function playTainanStages(entry, act, teamIdByName) {
  const nameById = new Map(entry.tournament.teams.map(team => [team.id, team.name]));
  for (const [index, fixture] of stageFixtures(entry.tournament, entry.tournament.stages[0]).entries()) {
    const [homeName, awayName] = fixture.teams.map(id => nameById.get(id));
    const outcome = groupOutcomes[homeName + '|' + awayName] ?? groupOutcomes[awayName + '|' + homeName];
    const [winnerName, winningPoints] = outcome;
    playFixture(entry, act, fixture, teamIdByName.get(winnerName), winningPoints, index + 1);
  }

  // Extract group rankings (A: 5 teams, B: 4 teams, C: 4 teams)
  const [groupA, groupB, groupC] = stageRankings(entry.tournament, entry.tournament.stages[0]);
  const [A1, A2, A3, A4, A5] = groupA.rows.map(row => row.id);
  const [B1, B2, B3, B4] = groupB.rows.map(row => row.id);
  const [C1, C2, C3, C4] = groupC.rows.map(row => row.id);

  // Stage 2: 決賽資格賽（B殿 vs C殿，五點三勝制先贏 3 點結束）
  act('createStage', { name: '決賽資格賽', mode: 'manual', teams: [B4, C4], singleMatch: true, stopOnMajority: true });
  const qualStage = entry.tournament.stages.at(-1);
  act('addStageMatch', { stage: qualStage.id, home: B4, away: C4 });
  const qualWinner = B4; // 新化桌球委員會 3:2 台南醫師公會
  playKnockoutFixture(entry, act, stageFixtures(entry.tournament, qualStage)[0], qualWinner, 2, 23);

  // Stage 3: 決賽首輪（12 強，A冠/B冠/A亞/C冠 輪空晉級八強）
  const r1Teams = [A1, C3, B3, B1, C2, A4, A2, B2, A5, C1, A3, qualWinner];
  act('createStage', { name: '決賽首輪', mode: 'manual', teams: r1Teams, singleMatch: true, stopOnMajority: true });
  const r1Stage = entry.tournament.stages.at(-1);
  r1Stage.byeTeams = [A1, B1, A2, C1];
  const r1Plan = [
    [C3, B3, B3, 2], // 嘉義民生桌球協會 3:2 自強桌球協會
    [C2, A4, C2, 2], // 大旺桌球協會 3:2 麻豆桌球協會
    [B2, A5, B2, 1], // 州北桌球聯誼會 3:1 捨我其誰
    [A3, qualWinner, A3, 1] // 光武桌球協會 3:1 新化桌球委員會
  ];
  for (const [idx, [home, away, winnerId, loserPts]] of r1Plan.entries()) {
    act('addStageMatch', { stage: r1Stage.id, home, away });
    playKnockoutFixture(entry, act, stageFixtures(entry.tournament, r1Stage).at(-1), winnerId, loserPts, 24 + idx);
  }
  const [W24, W25, W26, W27] = r1Plan.map(item => item[2]);

  // Stage 4: 八強賽
  const qfTeams = [A1, W24, B1, W25, A2, W26, C1, W27];
  act('createStage', { name: '八強賽', mode: 'manual', teams: qfTeams, singleMatch: true, stopOnMajority: true });
  const qfStage = entry.tournament.stages.at(-1);
  const qfPlan = [
    [A1, W24, A1, 1], // 南瀛桌球協會 3:1 嘉義民生桌球協會
    [B1, W25, B1, 2], // 府城桌球協會(白隊) 3:2 大旺桌球協會
    [A2, W26, A2, 2], // 府城桌球協會(紅隊) 3:2 州北桌球聯誼會
    [C1, W27, C1, 2]  // 復華桌球協會 3:2 光武桌球協會
  ];
  for (const [idx, [home, away, winnerId, loserPts]] of qfPlan.entries()) {
    act('addStageMatch', { stage: qfStage.id, home, away });
    playKnockoutFixture(entry, act, stageFixtures(entry.tournament, qfStage).at(-1), winnerId, loserPts, 28 + idx);
  }
  const [W28, W29, W30, W31] = qfPlan.map(item => item[2]);

  // Stage 5: 四強賽
  act('createStage', { name: '四強賽', mode: 'manual', teams: [W28, W29, W30, W31], singleMatch: true, stopOnMajority: true });
  const sfStage = entry.tournament.stages.at(-1);
  const sfPlan = [
    [W28, W29, W28, 2], // 南瀛桌球協會 3:2 府城桌球協會(白隊)
    [W30, W31, W31, 2]  // 復華桌球協會 3:2 府城桌球協會(紅隊)
  ];
  for (const [idx, [home, away, winnerId, loserPts]] of sfPlan.entries()) {
    act('addStageMatch', { stage: sfStage.id, home, away });
    playKnockoutFixture(entry, act, stageFixtures(entry.tournament, sfStage).at(-1), winnerId, loserPts, 32 + idx);
  }
  const [W32, W33] = sfPlan.map(item => item[2]);

  // Stage 6: 總冠軍賽（依簡章季軍兩隊並列，不另打季軍戰）
  act('createStage', { name: '總冠軍賽', mode: 'manual', teams: [W32, W33], singleMatch: true, stopOnMajority: true });
  const finalStage = entry.tournament.stages.at(-1);
  act('addStageMatch', { stage: finalStage.id, kind: 'final', home: W32, away: W33 });
  playKnockoutFixture(entry, act, stageFixtures(entry.tournament, finalStage)[0], W32, 2, 34); // 南瀛桌球協會 3:2 復華桌球協會
}

function exists(state) {
  return state.events.some(entry => entry.simulation === scenario);
}

function needsBestOfFiveFix(entry) {
  return entry?.simulation === scenario &&
    entry.tournament?.fixtures.some(f => f.stageId && f.stageId !== 's1' && !f.stopOnMajority);
}

function refreshTainanInvitationalDemo(state, actor, eventId, today) {
  if (!actor.organizer) throw Error('此操作僅限大會。');
  const previous = state.events.find(entry => entry.id === eventId && entry.simulation === scenario);
  if (!previous) throw Error('找不到 2026 府城桌協邀請賽模擬。');
  const draft = structuredClone(state);
  const entry = draft.events.find(item => item.id === eventId);
  const act = (action, fields = {}) => changeCatalog(draft, actor, { action, eventId, ...fields }, today);
  if (previous.archived) act('reopenEvent');
  entry.event.phase = 'grouping';
  entry.event.pointLabels = pointLabels;
  delete entry.tournament;
  act('lock', { schedule: 'roundRobin', scoringMode: 'matchPoints' });
  entry.tournament.stages[0].name = '預賽（A、B、C 三組循環）';
  const teamIdByName = new Map(entry.tournament.teams.map(team => [team.name, team.id]));
  playTainanStages(entry, act, teamIdByName);
  entry.simulationNotes = [
    '依據《2026年臺南市府城桌協邀請賽秩序冊》完整模擬：13 隊、130 位選手，共 34 場（編號 1–34，逐點編號 1-1 至 34-5）。',
    '賽制：9 人 5 點制（雙、雙、女雙、單、雙，不重複出賽），每點五局三勝。預賽 5 點皆打完；決賽單敗淘汰採先贏 3 點即勝出晉級（比分 3：0、3：1 或 3：2）。',
    '預賽分 A 組（5 隊，10 場）、B 組（4 隊，6 場）、C 組（4 隊，6 場），採團體積分新制（勝 2 分、敗 1 分、棄權 0 分；同分先比直接對戰勝者，再比勝場數）。',
    'A 組示範同分對戰判定：南瀛桌球協會與府城桌球協會(紅隊)同為 7 分（3 勝 1 敗），南瀛桌球協會直接對戰 3：2 勝出列 A 冠；光武桌球協會與麻豆桌球協會同為 6 分（2 勝 2 敗），光武桌球協會 4：1 勝出列 A 季。',
    '決賽 13 隊全部進入單敗淘汰（資格賽 → 決賽首輪 → 八強 → 四強 → 總冠軍賽），依簡章季軍 2 隊並列（府城桌球協會(白隊)、府城桌球協會(紅隊)），總冠軍為南瀛桌球協會、亞軍為復華桌球協會。'
  ];
  if (previous.archived) act('archive');
  state.events = draft.events;
  return eventId;
}

function createTainanInvitationalDemo(state, actor, today) {
  if (!actor.organizer) throw Error('此操作僅限大會。');
  const previous = state.events.find(entry => entry.simulation === scenario);
  if (previous) return previous.id;

  const draft = structuredClone(state);
  const eventId = changeCatalog(draft, actor, {
    action: 'publish',
    title,
    signupDeadline: today,
    teamSize: 9,
    matchFormat: '22212',
    preferredSchedule: 'roundRobin',
    scoringMode: 'matchPoints'
  }, today);
  const entry = draft.events.find(item => item.id === eventId);
  const act = (action, fields = {}) => changeCatalog(draft, actor, { action, eventId, ...fields }, today);

  const groupIds = [[], [], []];
  const teamIdByName = new Map();
  for (const spec of teamRosters) {
    const players = spec.players.map(name => registerPlayer(entry.event, name, today, { allowDuplicateName: true }));
    const captainId = players.find(player => player.name === spec.captain)?.id ?? players[0].id;
    designateCaptain(entry.event, captainId, spec.name);
    const team = entry.event.teams.at(-1);
    for (const player of players) {
      if (player.id !== captainId) addTeamPlayer(entry.event, captainId, player.id);
    }
    completeTeamRoster(entry.event, captainId);
    groupIds[spec.group].push(team.id);
    teamIdByName.set(spec.name, team.id);
  }
  entry.event.pointLabels = pointLabels;

  act('close');
  act('saveGroups', { groups: groupIds });
  act('lock', { schedule: 'roundRobin', scoringMode: 'matchPoints' });
  entry.tournament.stages[0].name = '預賽（A、B、C 三組循環）';

  playTainanStages(entry, act, teamIdByName);

  entry.simulation = scenario;
  entry.simulationNotes = [
    '依據《2026年臺南市府城桌協邀請賽秩序冊》完整模擬：13 隊、130 位選手，共 34 場（編號 1–34，逐點編號 1-1 至 34-5）。',
    '賽制：9 人 5 點制（雙、雙、女雙、單、雙，不重複出賽），每點五局三勝。預賽 5 點皆打完；決賽單敗淘汰採先贏 3 點即勝出晉級（比分 3：0、3：1 或 3：2）。',
    '預賽分 A 組（5 隊，10 場）、B 組（4 隊，6 場）、C 組（4 隊，6 場），採團體積分新制（勝 2 分、敗 1 分、棄權 0 分；同分先比直接對戰勝者，再比勝場數）。',
    'A 組示範同分對戰判定：南瀛桌球協會與府城桌球協會(紅隊)同為 7 分（3 勝 1 敗），南瀛桌球協會直接對戰 3：2 勝出列 A 冠；光武桌球協會與麻豆桌球協會同為 6 分（2 勝 2 敗），光武桌球協會 4：1 勝出列 A 季。',
    '決賽 13 隊全部進入單敗淘汰（資格賽 → 決賽首輪 → 八強 → 四強 → 總冠軍賽），依簡章季軍 2 隊並列（府城桌球協會(白隊)、府城桌球協會(紅隊)），總冠軍為南瀛桌球協會、亞軍為復華桌球協會。'
  ];
  state.events = draft.events;
  state.nextEventNumber = draft.nextEventNumber;
  return eventId;
}

module.exports = { createTainanInvitationalDemo, refreshTainanInvitationalDemo, needsBestOfFiveFix, exists, teamRosters, scenario, title };
