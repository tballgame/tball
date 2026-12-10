const { createTournament, fixtureResult, standings } = require('./model.js');

function stagesOf(tournament) {
  return tournament.stages ?? [{ id: 's1', name: '預賽', groups: [tournament.teams.map(team => team.id)] }];
}

function stageFixtures(tournament, stage) {
  return tournament.fixtures.filter(fixture => (fixture.stageId ?? 's1') === stage.id);
}

function stageMode(stage) {
  return stage.mode ?? (/淘汰|^(?:四強|4強|準決)(?:賽)?$/u.test(stage.name) ? 'knockout' : 'regular');
}

function limitsTeamToOneMatch(stage) {
  const mode = stageMode(stage);
  return mode === 'knockout' || (mode === 'manual' && stage.singleMatch !== false);
}

function canRemoveFixture(fixture) {
  return !fixture.forfeit && !Object.keys(fixture.lineups ?? {}).length &&
    fixture.points.every(point => !point.result && !point.appointment);
}

function canChangeFirstStage(tournament) {
  if (!tournament) return false;
  const stages = stagesOf(tournament);
  if (stages.length !== 1 || stages[0].id !== 's1') return false;
  return stageFixtures(tournament, stages[0]).length === 0;
}

function assignMatchNumbers(tournament, fixtures) {
  if (!Number.isInteger(tournament?.nextMatchNumber)) return fixtures;
  for (const fixture of fixtures) {
    if (!Number.isInteger(fixture.matchNumber)) {
      fixture.matchNumber = tournament.nextMatchNumber++;
    }
    fixture.points.forEach((point, index) => {
      point.id = fixture.matchNumber + '-' + (index + 1);
    });
  }
  return fixtures;
}

function stageScoringMode(tournament, stage) {
  return stage?.scoringMode ?? tournament?.scoringMode ?? 'points';
}

function validateGroups(teamIds, groups) {
  if (!Array.isArray(groups) || !groups.length || groups.some(group => !Array.isArray(group) || group.length < 2)) {
    throw Error('每組至少要有兩隊。');
  }
  const assigned = groups.flat();
  if (assigned.length !== teamIds.length || new Set(assigned).size !== assigned.length ||
      assigned.some(id => !teamIds.includes(id))) {
    throw Error('請為每支參賽隊伍指定一個組別。');
  }
  return groups;
}

function roundRobinFixtures(title, deadline, teams, formats, groups, stageId) {
  const byId = new Map(teams.map(team => [team.id, team]));
  return groups.flatMap(group => createTournament(title, deadline, group.map(id => byId.get(id)), formats)
    .fixtures.map(fixture => stageId === 's1' ? fixture :
      { ...fixture, id: stageId + '-' + fixture.id, stageId }));
}

function stageRankings(tournament, stage) {
  const fixtures = stageFixtures(tournament, stage).filter(fixture => !['final', 'third'].includes(fixture.kind));
  const scoringMode = stageScoringMode(tournament, stage);
  const groupNames = index => String.fromCharCode(65 + index) + ' 組';
  const scopes = stage.groups.map((teamIds, index) => ({
    name: stage.groups.length > 1 ? groupNames(index) : '', teamIds
  }));
  if (stage.groups.length > 1 &&
      fixtures.some(fixture => !stage.groups.some(group => fixture.teams.every(id => group.includes(id))))) {
    scopes.push({ name: '全階段', teamIds: stage.groups.flat() });
  }
  return scopes.map(({ name, teamIds }) => {
    const matches = fixtures.filter(fixture => fixture.teams.every(id => teamIds.includes(id)));
    return {
      name, teamIds, scoringMode,
      rows: standings({ teams: tournament.teams.filter(team => teamIds.includes(team.id)), fixtures: matches }, { scoringMode }),
      total: matches.length, finished: matches.filter(match => fixtureResult(match).complete).length
    };
  });
}

function qualifiers(tournament, source, count) {
  const rankings = stageRankings(tournament, source);
  const groups = rankings.slice(0, source.groups.length);
  if (groups.some(group => !group.total || group.finished !== group.total || group.rows.length < count)) {
    throw Error('請先完成來源階段的各組對戰，並檢查晉級名額。');
  }
  return groups.flatMap(group => {
    const last = group.rows[count - 1];
    const next = group.rows[count];
    if (next && (last.rank != null ? last.rank === next.rank : last.won === next.won && last.points === next.points)) {
      throw Error('晉級線上有並列，請依大會的同分規則手動選隊。');
    }
    return group.rows.slice(0, count).map(team => team.id);
  });
}

function medalPlan(tournament) {
  const source = stagesOf(tournament).at(-1);
  if (!/^(?:四強|4強|準決)(?:賽)?$/u.test(source.name) ||
      tournament.fixtures.some(fixture => ['final', 'third'].includes(fixture.kind))) return null;
  const matches = stageFixtures(tournament, source);
  if (matches.length !== 2 || new Set(matches.flatMap(fixture => fixture.teams)).size !== 4 ||
      !matches.every(fixture => fixtureResult(fixture).complete)) return null;
  const results = matches.map(fixture => {
    const { wins } = fixtureResult(fixture);
    return wins[0] > wins[1] ? fixture.teams : fixture.teams.slice().reverse();
  });
  return { source: source.id, pairs: [
    { kind: 'final', teams: results.map(pair => pair[0]) },
    { kind: 'third', teams: results.map(pair => pair[1]) }
  ] };
}

function updateStage(tournament, data, formats) {
  const stages = stagesOf(tournament);
  if (data.action === 'createMedalStage') {
    const plan = medalPlan(tournament);
    if (!plan || plan.source !== data.source || JSON.stringify(plan.pairs) !== JSON.stringify(data.pairs)) {
      throw Error('四強賽或階段已更新，請重新整理後核對對戰。');
    }
    const draft = { ...tournament, fixtures: tournament.fixtures.slice() };
    updateStage(draft, { action: 'createStage', name: data.name, mode: 'manual', teams: plan.pairs.flatMap(pair => pair.teams) }, formats);
    const stage = draft.stages.at(-1).id;
    for (const { kind, teams: [home, away] } of plan.pairs) {
      updateStage(draft, { action: 'addStageMatch', stage, kind, home, away }, formats);
    }
    tournament.stages = draft.stages;
    tournament.fixtures = draft.fixtures;
    if (Number.isInteger(draft.nextMatchNumber)) tournament.nextMatchNumber = draft.nextMatchNumber;
    return;
  }
  if (data.action === 'switchFirstStageMode') {
    if (!canChangeFirstStage(tournament)) {
      throw Error('首輪已有對戰或後續階段，無法更換首輪賽制。');
    }
    const nextMode = data.mode;
    if (!['roundRobin', 'manual'].includes(nextMode)) throw Error('請選擇有效的排賽方式。');
    const scoringMode = ['points', 'matchPoints'].includes(data.scoringMode) ? data.scoringMode : undefined;
    tournament.stages = [{
      id: 's1',
      name: nextMode === 'manual' ? '首輪' : '預賽',
      mode: nextMode,
      groups: [tournament.teams.map(team => team.id)],
      ...(nextMode === 'manual' ? { singleMatch: data.singleMatch !== false } : {}),
      ...(data.stopOnMajority ? { stopOnMajority: true } : {}),
      ...(nextMode === 'roundRobin' && scoringMode ? { scoringMode } : {})
    }];
    return;
  }
  if (data.action === 'createStage') {
    const name = typeof data.name === 'string' ? data.name.trim() : '';
    if (!name || name.length > 30 || stages.some(stage => stage.name === name)) throw Error('請輸入尚未使用的階段名稱。');
    let teamIds = data.teams;
    if (data.selection === 'rank') {
      const source = stages.find(stage => stage.id === data.source);
      const count = Number(data.top);
      if (!source || !Number.isInteger(count) || count < 1 || count > tournament.teams.length) {
        throw Error('請選擇排名來源與有效的晉級名額。');
      }
      teamIds = qualifiers(tournament, source, count);
    }
    validateGroups(tournament.teams.filter(team => Array.isArray(teamIds) && teamIds.includes(team.id)).map(team => team.id), [teamIds]);
    const next = Math.max(...stages.map(stage => Number(stage.id.slice(1)))) + 1;
    const mode = data.mode;
    if (!['roundRobin', 'manual'].includes(mode)) throw Error('請選擇有效的排賽方式。');
    const scoringMode = mode === 'roundRobin' && ['points', 'matchPoints'].includes(data.scoringMode) ? data.scoringMode : undefined;
    tournament.stages = [...stages, { id: 's' + next, name, mode, groups: [teamIds],
      ...(mode === 'manual' ? { singleMatch: data.singleMatch !== false } : {}),
      ...(data.stopOnMajority ? { stopOnMajority: true } : {}),
      ...(scoringMode ? { scoringMode } : {}) }];
    return;
  }
  const stage = stages.find(item => item.id === data.stage);
  if (!stage) throw Error('找不到這個比賽階段。');
  if ((data.action === 'addStageMatch' || data.action === 'generateStage') && stage !== stages.at(-1)) {
    throw Error('已有下一輪，只能在最新階段新增對戰或產生循環賽程。');
  }
  const matches = stageFixtures(tournament, stage);
  const mode = stageMode(stage);
  if (data.action === 'removeStageMatch') {
    if (mode === 'roundRobin') throw Error('循環賽由系統配對，不能單獨移除場次。');
    const fixture = matches.find(item => item.id === data.fixture);
    if (!fixture) throw Error('找不到此階段的對戰。');
    if (!canRemoveFixture(fixture)) throw Error('已有排點、約賽或比分的場次不能移除。');
    tournament.fixtures.splice(tournament.fixtures.indexOf(fixture), 1);
  } else if (data.action === 'deleteStage') {
    if (stage.id === 's1' || matches.length) throw Error('只能移除尚未安排對戰的加賽階段。');
    tournament.stages = stages.filter(item => item !== stage);
  } else if (data.action === 'generateStage') {
    if (['manual', 'knockout'].includes(mode)) throw Error('大會排定請逐場配對。');
    if (matches.length) throw Error('此階段已有對戰。');
    const groups = validateGroups(stage.groups.flat(), data.groups);
    const fixtures = assignMatchNumbers(tournament,
      roundRobinFixtures(tournament.title, tournament.deadline, tournament.teams, formats, groups, stage.id));
    if (stage.stopOnMajority) fixtures.forEach(fixture => { fixture.stopOnMajority = true; });
    stage.groups = groups;
    tournament.fixtures.push(...fixtures);
  } else if (data.action === 'assignStageMatch') {
    if (mode === 'roundRobin') throw Error('循環賽由系統配對，不能手動更改隊伍。');
    const fixture = matches.find(item => item.id === data.fixture);
    if (!fixture) throw Error('找不到此階段的對戰。');
    if (!canRemoveFixture(fixture)) throw Error('已有排點、約賽、棄權或比分的場次不能更換隊伍。');
    const selected = stage.groups.flat();
    const home = data.home ? String(data.home) : null;
    const away = data.away ? String(data.away) : null;
    const assigned = [home, away].filter(Boolean);
    if (assigned.some(id => !selected.includes(id)) || (home && away && home === away)) {
      throw Error('請選擇此階段內兩支不同隊伍，或留空作為待定。');
    }
    const others = matches.filter(item => item !== fixture);
    if (limitsTeamToOneMatch(stage) && assigned.some(id => others.some(match => match.teams.includes(id)))) {
      throw Error('其中一隊本輪已排定對戰。本輪每隊最多一場。');
    }
    if (home && away && others.some(match => match.teams.includes(home) && match.teams.includes(away))) {
      throw Error('此階段已有這兩隊的對戰。');
    }
    if (['final', 'third'].includes(fixture.kind) && assigned.some(id => tournament.fixtures.some(match =>
      match !== fixture && ['final', 'third'].includes(match.kind) && match.teams.includes(id)))) {
      throw Error('請確認冠軍戰、季軍戰的隊伍與場次。');
    }
    fixture.teams = [home, away];
    const homeSlot = typeof data.homeSlot === 'string' ? data.homeSlot.trim().slice(0, 30) : (fixture.slots?.[0] ?? '');
    const awaySlot = typeof data.awaySlot === 'string' ? data.awaySlot.trim().slice(0, 30) : (fixture.slots?.[1] ?? '');
    if (homeSlot || awaySlot) fixture.slots = [homeSlot, awaySlot];
    else delete fixture.slots;
  } else {
    if (mode === 'roundRobin') throw Error('循環賽由系統配對，不能手動加入場次。');
    const home = data.home ? String(data.home) : null;
    const away = data.away ? String(data.away) : null;
    const selected = stage.groups.flat();
    const assigned = [home, away].filter(Boolean);
    if (assigned.some(id => !selected.includes(id)) || (home && away && home === away)) {
      throw Error('請選擇此階段內兩支不同隊伍，或留空作為待定場次。');
    }
    if (limitsTeamToOneMatch(stage) && assigned.some(id => matches.some(match => match.teams.includes(id)))) {
      throw Error('其中一隊本輪已排定對戰。本輪每隊最多一場。');
    }
    if (home && away && matches.some(match => match.teams.includes(home) && match.teams.includes(away))) {
      throw Error('此階段已有這兩隊的對戰。');
    }
    const kind = data.kind ?? 'regular';
    if (!['regular', 'final', 'third'].includes(kind) || (kind !== 'regular' && tournament.fixtures.some(match =>
      match.kind === kind || (['final', 'third'].includes(match.kind) && assigned.some(id => match.teams.includes(id)))))) {
      throw Error('請確認冠軍戰、季軍戰的隊伍與場次。');
    }
    const homeSlot = typeof data.homeSlot === 'string' ? data.homeSlot.trim().slice(0, 30) : '';
    const awaySlot = typeof data.awaySlot === 'string' ? data.awaySlot.trim().slice(0, 30) : '';
    const sourceMatches = Array.isArray(data.sourceMatches)
      ? data.sourceMatches.slice(0, 2).map(n => (Number.isInteger(Number(n)) && Number(n) > 0 ? Number(n) : null))
      : null;
    let fixture;
    if (home && away) {
      fixture = assignMatchNumbers(tournament,
        roundRobinFixtures(tournament.title, tournament.deadline, tournament.teams, formats, [[home, away]], stage.id))[0];
    } else {
      fixture = {
        id: stage.id + '-tbd-' + (tournament.nextMatchNumber ?? (tournament.fixtures.length + 1)),
        ...(stage.id === 's1' ? {} : { stageId: stage.id }),
        teams: [home, away],
        lineups: {},
        points: formats.map(format => ({ format }))
      };
      assignMatchNumbers(tournament, [fixture]);
    }
    if (homeSlot || awaySlot) fixture.slots = [homeSlot || '待定', awaySlot || '待定'];
    if (sourceMatches && sourceMatches.some(Boolean)) fixture.sourceMatches = sourceMatches;
    if (stage.stopOnMajority) fixture.stopOnMajority = true;
    if (kind !== 'regular') fixture.kind = kind;
    tournament.fixtures.push(fixture);
  }
}

function placements(tournament, fixtures = tournament.fixtures, includePending = false) {
  return fixtures.flatMap(fixture => {
    const { wins, complete } = fixtureResult(fixture);
    if (!['final', 'third'].includes(fixture.kind) || (!complete && !includePending)) return [];
    const winner = wins[0] > wins[1] ? 0 : 1;
    const first = fixture.kind === 'final' ? 1 : 3;
    return [winner, 1 - winner].map((side, index) => ({
      rank: first + index, name: complete ? tournament.teams.find(team => team.id === fixture.teams[side]).name : null
    }));
  }).sort((a, b) => a.rank - b.rank);
}

module.exports = { stagesOf, stageFixtures, stageMode, stageScoringMode, limitsTeamToOneMatch, canRemoveFixture, canChangeFirstStage, assignMatchNumbers, validateGroups, roundRobinFixtures, stageRankings, medalPlan, updateStage, placements };
