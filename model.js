function createTournament(title, deadline, teams, formats) {
  if (!title.trim() || teams.length < 2 || formats.length % 2 === 0) {
    throw Error('請輸入賽名、至少兩隊與奇數個比賽項目。');
  }
  const fixtures = teams.flatMap((home, index) =>
    teams.slice(index + 1).map(away => ({
      id: home.id + '-' + away.id,
      teams: [home.id, away.id],
      lineups: {},
      points: formats.map(format => ({ format }))
    }))
  );
  return { title, deadline, teams, fixtures };
}

function submitLineup(tournament, fixture, teamId, selections) {
  if (!teamId || !fixture.teams.includes(teamId) || fixture.teams.some(id => !id) || fixture.teams.every(id => fixture.lineups[id])) {
    throw Error('此場排陣已鎖定或你無權操作。');
  }
  const team = tournament.teams.find(team => team.id === teamId);
  if (selections.length !== fixture.points.length || selections.some((players, index) =>
    players.length !== fixture.points[index].format ||
    new Set(players).size !== players.length ||
    players.some(id => !team.players.some(player => player.id === id))
  )) throw Error('請為每一點選擇完整且不重複的出賽選手。');
  fixture.lineups[teamId] = selections;
}

function pointSides(fixture, index) {
  return fixture.teams.map(teamId => fixture.lineups[teamId]?.[index] || []);
}

function propose(tournament, point, players, player, date, place) {
  if (!players.includes(player) || point.result || !place.trim() ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(date) || (tournament.deadline && date.slice(0, 10) > tournament.deadline)) {
    throw Error('請輸入賽期截止前的時間與地點。');
  }
  point.appointment = { date, place, replies: { [player]: 'yes' } };
}

function reply(point, players, player, answer) {
  if (!players.includes(player) || !point.appointment || point.result || !['yes', 'no'].includes(answer)) {
    throw Error('目前無法回覆。');
  }
  point.appointment.replies[player] = answer;
}

function validateScore(score) {
  if (score.length !== 2 ||
      !score.every(n => Number.isInteger(n) && n >= 0 && n <= 3) ||
      Math.max(...score) !== 3 || score[0] === score[1]) throw Error('請輸入有效的五局三勝局數。');
}

function submitScore(point, sides, player, score, requireAppointment = true) {
  const side = sides.findIndex(players => players.includes(player));
  if (side < 0 || point.result ||
      (requireAppointment && !sides.flat().every(id => point.appointment?.replies[id] === 'yes'))) {
    throw Error('目前無法由此帳號送出比分。');
  }
  validateScore(score);
  point.result = { score, side, player, status: 'pending' };
}

function confirmScore(point, sides, player, accepted) {
  if (point.result?.status !== 'pending' || !sides[1 - point.result.side].includes(player)) {
    throw Error('待對方選手確認。');
  }
  point.result.status = accepted ? 'confirmed' : 'disputed';
}

function fixtureResult(fixture) {
  if (fixture.teams.some(id => !id)) {
    return { wins: [0, 0], complete: false };
  }
  if (fixture.forfeit && fixture.teams.includes(fixture.forfeit)) {
    const forfeitSide = fixture.teams.indexOf(fixture.forfeit);
    const wins = [0, 0];
    wins[1 - forfeitSide] = fixture.stopOnMajority ? Math.ceil(fixture.points.length / 2) : fixture.points.length;
    return { wins, complete: true, forfeit: fixture.forfeit };
  }
  const wins = [0, 0];
  let disputed = false;
  for (const point of fixture.points) {
    if (point.result?.status === 'disputed') disputed = true;
    if (point.result?.status === 'confirmed') wins[point.result.score[0] > point.result.score[1] ? 0 : 1]++;
  }
  const target = Math.ceil(fixture.points.length / 2);
  const complete = !disputed && (fixture.stopOnMajority
    ? (wins[0] >= target || wins[1] >= target)
    : wins[0] + wins[1] === fixture.points.length);
  return { wins, complete };
}

function standings(tournament, options = {}) {
  const scoringMode = options.scoringMode ?? tournament.scoringMode ?? 'points';
  const rows = tournament.teams.map(team => ({
    id: team.id, name: team.name, won: 0, lost: 0, points: 0,
    ...(scoringMode === 'matchPoints' ? { forfeits: 0, matchPoints: 0 } : {})
  }));
  const headToHead = new Map();
  for (const fixture of tournament.fixtures) {
    const { wins: [home, away], complete, forfeit } = fixtureResult(fixture);
    if (!complete) continue;
    const sides = fixture.teams.map(id => rows.find(row => row.id === id));
    if (!sides[0] || !sides[1]) continue;
    sides[0].points += home;
    sides[1].points += away;
    const winnerIndex = home > away ? 0 : 1;
    const loserIndex = 1 - winnerIndex;
    sides[winnerIndex].won++;
    sides[loserIndex].lost++;
    const winnerId = sides[winnerIndex].id;
    const loserId = sides[loserIndex].id;
    const pairKey = [winnerId, loserId].sort().join('\0');
    if (!headToHead.has(pairKey)) headToHead.set(pairKey, { [winnerId]: 0, [loserId]: 0 });
    headToHead.get(pairKey)[winnerId] = (headToHead.get(pairKey)[winnerId] ?? 0) + 1;
    if (scoringMode === 'matchPoints') {
      sides[winnerIndex].matchPoints += 2;
      if (forfeit === loserId) {
        sides[loserIndex].forfeits++;
      } else {
        sides[loserIndex].matchPoints += 1;
      }
    }
  }
  if (scoringMode !== 'matchPoints') {
    rows.sort((a, b) => b.won - a.won || b.points - a.points);
    let rank = 0;
    rows.forEach((row, index) => {
      const prev = rows[index - 1];
      if (!prev || row.won !== prev.won || row.points !== prev.points) rank = index + 1;
      row.rank = rank;
    });
    return rows;
  }

  // Group by matchPoints descending, then resolve ties within each group:
  // 1) Direct head-to-head winner (for 2-team tie, or mini-table head-to-head wins for 3+ teams)
  // 2) More team match wins (won)
  // 3) More individual rubber points (points)
  const byMatchPoints = new Map();
  for (const row of rows) {
    if (!byMatchPoints.has(row.matchPoints)) byMatchPoints.set(row.matchPoints, []);
    byMatchPoints.get(row.matchPoints).push(row);
  }
  const sorted = [];
  const pointValues = Array.from(byMatchPoints.keys()).sort((a, b) => b - a);
  let nextRank = 1;
  for (const mp of pointValues) {
    const group = byMatchPoints.get(mp);
    if (group.length === 1) {
      group[0].rank = nextRank++;
      sorted.push(group[0]);
      continue;
    }
    // Compute head-to-head wins strictly within this tied group
    const h2hWins = new Map(group.map(row => [row.id, 0]));
    let anyDirect = false;
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i].id;
        const b = group[j].id;
        const record = headToHead.get([a, b].sort().join('\0'));
        if (!record) continue;
        anyDirect = true;
        if ((record[a] ?? 0) > (record[b] ?? 0)) h2hWins.set(a, h2hWins.get(a) + 1);
        else if ((record[b] ?? 0) > (record[a] ?? 0)) h2hWins.set(b, h2hWins.get(b) + 1);
      }
    }
    const directDiffers = anyDirect && new Set(h2hWins.values()).size > 1;
    group.sort((a, b) => {
      if (directDiffers) {
        const diff = h2hWins.get(b.id) - h2hWins.get(a.id);
        if (diff !== 0) return diff;
      }
      return b.won - a.won || b.points - a.points;
    });
    // Assign ranks within the tied group
    for (let i = 0; i < group.length; i++) {
      const curr = group[i];
      const prev = group[i - 1];
      const sameAsPrev = prev &&
        (!directDiffers || h2hWins.get(curr.id) === h2hWins.get(prev.id)) &&
        curr.won === prev.won && curr.points === prev.points;
      curr.rank = sameAsPrev ? prev.rank : nextRank + i;
    }
    nextRank += group.length;
    sorted.push(...group);
  }
  return sorted;
}

if (typeof module !== 'undefined') {
  module.exports = { createTournament, submitLineup, pointSides, submitScore, confirmScore, validateScore, fixtureResult, standings };
}
