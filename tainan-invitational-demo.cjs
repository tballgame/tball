const { changeCatalog } = require('./catalog.cjs');
const { registerPlayer, designateCaptain, addTeamPlayer, completeTeamRoster } = require('./registration.js');
const { submitLineup } = require('./model.js');
const { stageRankings, stageFixtures } = require('./stages.cjs');

const scenario = 'tainan-fucheng-2026-invitational';
const title = '2026年臺南市府城桌協邀請賽（團體組模擬）';

const teamRosters = [
  // A 組（5 隊）
  { name: '南瀛桌球協會', group: 0, players: ['黃明達', '馮潤賓', '許福勝', '盧盈志', '周建華', '陳源順', '崔秀里', '王芝嫻', '留媚詩', '李佳陞', '曾浩恩'] },
  { name: '麻豆桌球協會', group: 0, players: ['韋忠成', '宋一斌', '黃山益', '楊瑞和', '張瑞益', '陳義三', '侯伯憲', '陶麗燕', '葉家瑄'] },
  { name: '光武桌球協會', group: 0, players: ['黃禎慶', '王聯華', '林明俊', '陳柏煌', '陳彥甫', '吳文欽', '蘇嘉祥', '呂亮緯', '陳佳惠', '蘇美玲'] },
  { name: '捨我其誰', group: 0, players: ['江富志', '高滿足', '宋月雯', '黃俊傑', '張棨洺', '吳清松', '黃聖崴', '陳恩樂', '王彥博'] },
  { name: '府城桌球協會(紅隊)', group: 0, players: ['吳隆誠', '萬庭瑋', '沈志君', '鄭良錫', '尤仁義', '李敬超', '王承堯', '彭靖宥', '趙柏宥', '周玠儒'] },
  // B 組（4 隊）
  { name: '州北桌球聯誼會', group: 1, players: ['林修賢', '甘恆全', '陳山江', '金正田', '陳登瑞', '張福祥', '劉廷忠', '林榮振', '周彣軒', '鄭惠文', '陳惠娥', '程楠宏'] },
  { name: '嘉義民生桌球協會', group: 1, players: ['林敏榮', '陳以杰', '陳金木', '王世民', '古金龍', '羅世欣', '藍雪菁', '呂瑞玉', '黃祐柏', '張晉將'] },
  { name: '新化桌球委員會', group: 1, players: ['盧俊榮', '王錦善', '鄭世良', '劉怡玉', '徐錦龍', '梁文一', '郭男極', '趙乃儀', '陳建寧'] },
  { name: '府城桌球協會(白隊)', group: 1, players: ['黃福斌', '高宗德', '林嵩山', '楊春興', '黃育崧', '蒲碧恕', '林佩萱', '程麗君', '王冠儒', '張善輔'] },
  // C 組（4 隊）
  { name: '台南醫師公會', group: 2, players: ['葉士豪', '李宗龍', '黃亦廷', '翁寧駿', '黃崇祐', '曾萬鳳', '吳澤生', '李雅惠', '劉燕華'] },
  { name: '大旺桌球協會', group: 2, players: ['周晴', '陳昱頎', '陳宗泰', '莊知翔', '林南君', '何勝文', '郭凱弘', '徐信益', '許裕翔', '呂維霖'] },
  { name: '自強桌球協會', group: 2, players: ['黃榮基', '李益成', '施振典', '侯廷松', '呂江峯', '黃聖評', '陳佳琪', '陳東源', '吳思翰', '蔡宜勳', '翁千婷'] },
  { name: '復華桌球協會', group: 2, players: ['李士傑', '林武達', '王德山', '蔡承志', '林乃云', '王碧如', '李錦玫', '徐賓鴻', '林溶徐', '陳偉誠'] }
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

// 9 distinct players per match for matchFormat '22212' (no repeat players in a match)
function buildNinePlayerLineup(team) {
  const ids = team.players.slice(0, 9).map(player => player.id);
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

function exists(state) {
  return state.events.some(entry => entry.simulation === scenario);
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
    const captainId = players[0].id;
    designateCaptain(entry.event, captainId, spec.name);
    const team = entry.event.teams.at(-1);
    for (const player of players.slice(1)) addTeamPlayer(entry.event, captainId, player.id);
    completeTeamRoster(entry.event, captainId);
    groupIds[spec.group].push(team.id);
    teamIdByName.set(spec.name, team.id);
  }

  act('close');
  act('saveGroups', { groups: groupIds });
  act('lock', { schedule: 'roundRobin', scoringMode: 'matchPoints' });
  entry.tournament.stages[0].name = '預賽（A、B、C 三組循環）';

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

  // Stage 2: 決賽資格賽（B殿 vs C殿）
  act('createStage', { name: '決賽資格賽', mode: 'manual', teams: [B4, C4], singleMatch: true });
  const qualStage = entry.tournament.stages.at(-1);
  act('addStageMatch', { stage: qualStage.id, home: B4, away: C4 });
  const qualWinner = B4; // 新化桌協 3:2 醫師公會
  playFixture(entry, act, stageFixtures(entry.tournament, qualStage)[0], qualWinner, 3, 23);

  // Stage 3: 決賽首輪（12 強，A冠/B冠/A亞/C冠 輪空晉級八強）
  const r1Teams = [A1, C3, B3, B1, C2, A4, A2, B2, A5, C1, A3, qualWinner];
  act('createStage', { name: '決賽首輪', mode: 'manual', teams: r1Teams, singleMatch: true });
  const r1Stage = entry.tournament.stages.at(-1);
  r1Stage.byeTeams = [A1, B1, A2, C1];
  const r1Plan = [
    [C3, B3, B3, 3], // 嘉義民生 3:2 自強桌協
    [C2, A4, C2, 3], // 大旺桌協 3:2 麻豆桌協
    [B2, A5, B2, 4], // 州北桌協 4:1 捨我其誰
    [A3, qualWinner, A3, 4] // 光武桌協 4:1 新化桌協
  ];
  for (const [idx, [home, away, winnerId, pts]] of r1Plan.entries()) {
    act('addStageMatch', { stage: r1Stage.id, home, away });
    playFixture(entry, act, stageFixtures(entry.tournament, r1Stage).at(-1), winnerId, pts, 24 + idx);
  }
  const [W24, W25, W26, W27] = r1Plan.map(item => item[2]);

  // Stage 4: 八強賽
  const qfTeams = [A1, W24, B1, W25, A2, W26, C1, W27];
  act('createStage', { name: '八強賽', mode: 'manual', teams: qfTeams, singleMatch: true });
  const qfStage = entry.tournament.stages.at(-1);
  const qfPlan = [
    [A1, W24, A1, 4], // 南瀛 4:1 嘉義民生
    [B1, W25, B1, 3], // 府城桌協白 3:2 大旺桌協
    [A2, W26, A2, 3], // 府城桌協紅 3:2 州北桌協
    [C1, W27, C1, 3]  // 復華桌協 3:2 光武桌協
  ];
  for (const [idx, [home, away, winnerId, pts]] of qfPlan.entries()) {
    act('addStageMatch', { stage: qfStage.id, home, away });
    playFixture(entry, act, stageFixtures(entry.tournament, qfStage).at(-1), winnerId, pts, 28 + idx);
  }
  const [W28, W29, W30, W31] = qfPlan.map(item => item[2]);

  // Stage 5: 四強賽
  act('createStage', { name: '四強賽', mode: 'manual', teams: [W28, W29, W30, W31], singleMatch: true });
  const sfStage = entry.tournament.stages.at(-1);
  const sfPlan = [
    [W28, W29, W28, 3], // 南瀛 3:2 府城桌協白
    [W30, W31, W31, 3]  // 復華桌協 3:2 府城桌協紅
  ];
  for (const [idx, [home, away, winnerId, pts]] of sfPlan.entries()) {
    act('addStageMatch', { stage: sfStage.id, home, away });
    playFixture(entry, act, stageFixtures(entry.tournament, sfStage).at(-1), winnerId, pts, 32 + idx);
  }
  const [W32, W33] = sfPlan.map(item => item[2]);

  // Stage 6: 總冠軍賽（依簡章季軍兩隊並列，不另打季軍戰）
  act('createStage', { name: '總冠軍賽', mode: 'manual', teams: [W32, W33], singleMatch: true });
  const finalStage = entry.tournament.stages.at(-1);
  act('addStageMatch', { stage: finalStage.id, kind: 'final', home: W32, away: W33 });
  playFixture(entry, act, stageFixtures(entry.tournament, finalStage)[0], W32, 3, 34); // 南瀛 3:2 復華桌協

  entry.simulation = scenario;
  entry.simulationNotes = [
    '依據《2026年臺南市府城桌協邀請賽秩序冊》完整模擬：13 隊、130 位選手，共 34 場（編號 1–34，逐點編號 1-1 至 34-5）。',
    '賽制：9 人 5 點制（雙、雙、女雙、單、雙，不重複出賽），每點五局三勝。',
    '預賽分 A 組（5 隊，10 場）、B 組（4 隊，6 場）、C 組（4 隊，6 場），採團體積分新制（勝 2 分、敗 1 分、棄權 0 分；同分先比直接對戰勝者，再比勝場數）。',
    'A 組示範同分對戰判定：南瀛桌球協會與府城桌球協會(紅隊)同為 7 分（3 勝 1 敗），南瀛桌球協會直接對戰 3：2 勝出列 A 冠；光武桌球協會與麻豆桌球協會同為 6 分（2 勝 2 敗），光武桌球協會 4：1 勝出列 A 季。',
    '決賽 13 隊全部進入單敗淘汰（資格賽 → 決賽首輪 → 八強 → 四強 → 總冠軍賽），依簡章季軍 2 隊並列（府城桌球協會(白隊)、府城桌球協會(紅隊)），總冠軍為南瀛桌球協會、亞軍為復華桌球協會。'
  ];
  state.events = draft.events;
  state.nextEventNumber = draft.nextEventNumber;
  return eventId;
}

module.exports = { createTainanInvitationalDemo, exists, teamRosters, scenario, title };
