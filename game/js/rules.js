// Pure curling rules: scoring, hammer rotation, out-of-bounds, Free Guard Zone, and match state machine.

function distanceToButton(stone) {
  return Math.hypot(stone.x - HOUSE_X, stone.y - HOUSE_Y);
}

function isInHouse(stone) {
  if (!stone || !stone.alive) return false;
  return distanceToButton(stone) <= HOUSE_RADII[0] + STONE_RADIUS;
}

function isInFreeGuardZone(stone) {
  if (!stone || !stone.alive) return false;
  return stone.x >= HOG_X && !isInHouse(stone);
}

function scoreBoard(stones) {
  const redIn = [];
  const goldIn = [];
  for (let i = 0; i < stones.length; i++) {
    const s = stones[i];
    if (!isInHouse(s)) continue;
    const d = distanceToButton(s);
    if (s.team === 'red') redIn.push({ stone: s, dist: d });
    else if (s.team === 'gold') goldIn.push({ stone: s, dist: d });
  }
  redIn.sort((a, b) => a.dist - b.dist);
  goldIn.sort((a, b) => a.dist - b.dist);

  if (redIn.length === 0 && goldIn.length === 0) {
    return { winner: null, points: 0, scoringStones: [] };
  }
  if (goldIn.length === 0 || (redIn.length > 0 && redIn[0].dist < goldIn[0].dist)) {
    const cutoff = goldIn.length > 0 ? goldIn[0].dist : Infinity;
    const scoring = redIn.filter((item) => item.dist < cutoff);
    return { winner: 'red', points: scoring.length, scoringStones: scoring };
  }
  if (redIn.length === 0 || goldIn[0].dist < redIn[0].dist) {
    const cutoff = redIn.length > 0 ? redIn[0].dist : Infinity;
    const scoring = goldIn.filter((item) => item.dist < cutoff);
    return { winner: 'gold', points: scoring.length, scoringStones: scoring };
  }
  return { winner: null, points: 0, scoringStones: [] };
}

function nextHammerAfterEnd(currentHammer, scoringTeam, points) {
  if (points === 0 || !scoringTeam) return currentHammer;
  return scoringTeam === 'red' ? 'gold' : 'red';
}

function getThrowOrderTeam(hammerTeam, throwIndexInEnd) {
  const firstTeam = hammerTeam === 'red' ? 'gold' : 'red';
  return throwIndexInEnd % 2 === 0 ? firstTeam : hammerTeam;
}

function isFgzActive(throwIndexInEnd) {
  return throwIndexInEnd < 4;
}

function applyPostThrowRules(prevStones, nextStones, throwIndexInEnd, throwingTeam) {
  let fgzRestored = false;
  let finalStones = cloneStones(nextStones);

  if (throwIndexInEnd === 2 || throwIndexInEnd === 3) {
    const prevProtectedOpponent = prevStones.filter(
      (s) => s.alive && s.isProtectedGuard && s.team !== throwingTeam
    );
    const allStillInPlay = prevProtectedOpponent.every((ps) =>
      finalStones.some((ns) => ns.id === ps.id && ns.alive)
    );
    if (!allStillInPlay) {
      finalStones = cloneStones(prevStones);
      fgzRestored = true;
    }
  }

  if (throwIndexInEnd === 0 || throwIndexInEnd === 1) {
    for (let i = 0; i < finalStones.length; i++) {
      const s = finalStones[i];
      if (isInFreeGuardZone(s)) {
        s.isProtectedGuard = true;
      }
    }
  }

  if (throwIndexInEnd >= 3) {
    for (let i = 0; i < finalStones.length; i++) {
      finalStones[i].isProtectedGuard = false;
    }
  }

  return { stones: finalStones, fgzRestored };
}

function computeEndHammers(end1Hammer, endScores) {
  const hammers = [end1Hammer || 'red'];
  for (let i = 0; i < endScores.length; i++) {
    const sc = endScores[i];
    const pts = sc.red > 0 ? sc.red : sc.gold;
    const winner = sc.red > 0 ? 'red' : sc.gold > 0 ? 'gold' : null;
    hammers.push(nextHammerAfterEnd(hammers[i], winner, pts));
  }
  return hammers;
}

function computeThrownCounts(hammer, throwIndex) {
  const firstTeam = hammer === 'red' ? 'gold' : 'red';
  const firstThrown = Math.ceil(throwIndex / 2);
  const secondThrown = Math.floor(throwIndex / 2);
  const redThrown = firstTeam === 'red' ? firstThrown : secondThrown;
  const goldThrown = firstTeam === 'gold' ? firstThrown : secondThrown;
  return {
    redThrown,
    goldThrown,
    redRemaining: Math.max(0, STONES_PER_TEAM - redThrown),
    goldRemaining: Math.max(0, STONES_PER_TEAM - goldThrown),
  };
}

function formatHoldingText(stones) {
  const board = scoreBoard(stones);
  if (board.winner && board.points > 0) {
    return `${board.winner.toUpperCase()} LIES ${board.points}`;
  }
  return '';
}

function createMatchState(startingHammer) {
  const hammer = startingHammer || 'red';
  return {
    phase: 'AIMING',
    end: 1,
    throwIndex: 0,
    hammer,
    currentTeam: getThrowOrderTeam(hammer, 0),
    redScore: 0,
    goldScore: 0,
    endScores: [],
    endHammers: [hammer],
    stones: [],
    winner: null,
  };
}

function isMatchOver(match) {
  return match.end > TOTAL_ENDS && match.redScore !== match.goldScore;
}

function advanceMatchAfterEnd(match) {
  const res = scoreBoard(match.stones);
  const redPts = res.winner === 'red' ? res.points : 0;
  const goldPts = res.winner === 'gold' ? res.points : 0;
  match.redScore += redPts;
  match.goldScore += goldPts;
  match.endScores.push({ red: redPts, gold: goldPts });

  const nextHammer = nextHammerAfterEnd(match.hammer, res.winner, res.points);
  match.end += 1;
  if (isMatchOver(match)) {
    match.phase = 'MATCH_COMPLETE';
    match.winner = match.redScore > match.goldScore ? 'red' : 'gold';
    return res;
  }

  match.hammer = nextHammer;
  match.endHammers.push(nextHammer);
  match.throwIndex = 0;
  match.currentTeam = getThrowOrderTeam(nextHammer, 0);
  match.stones = [];
  match.phase = 'NEXT_END';
  return res;
}
