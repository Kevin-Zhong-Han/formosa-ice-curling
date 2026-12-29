// Pure AI Skip: candidate generation, board evaluation, Monte Carlo noise selection, and Skip Call advice.

function evaluateBoardForTeam(stones, team, matchState, throwIndex) {
  const res = scoreBoard(stones);
  let score = 0;
  if (res.winner === team) {
    score += res.points * 12;
  } else if (res.winner !== null) {
    score -= res.points * 12;
  }

  const opp = team === 'red' ? 'gold' : 'red';
  let ownHouse = 0;
  let oppHouse = 0;
  for (let i = 0; i < stones.length; i++) {
    const s = stones[i];
    if (!s.alive) continue;
    if (isInHouse(s)) {
      const d = distanceToButton(s);
      const prox = Math.max(0, 1 - d / (HOUSE_RADII[0] + STONE_RADIUS));
      if (s.team === team) {
        ownHouse += 1;
        score += 2.2 * prox;
      } else {
        oppHouse += 1;
        score -= 2.4 * prox;
      }
    } else if (isInFreeGuardZone(s)) {
      const nearCenter = Math.max(0, 1 - Math.abs(s.y - HOUSE_Y) / 140);
      if (s.team === team && res.winner === team) {
        score += 1.6 * nearCenter;
      } else if (s.team === opp && res.winner === opp) {
        score -= 1.0 * nearCenter;
      }
    }
  }

  if (ownHouse === 0 && oppHouse > 0) score -= 2.5;

  const isLastStoneWithHammer =
    matchState &&
    matchState.hammer === team &&
    throwIndex === STONES_PER_TEAM * 2 - 1;
  if (isLastStoneWithHammer && res.winner === team && res.points === 1) {
    const myTotal = team === 'red' ? matchState.redScore : matchState.goldScore;
    const oppTotal = team === 'red' ? matchState.goldScore : matchState.redScore;
    const isFinal = matchState.end >= TOTAL_ENDS;
    if (!isFinal || myTotal > oppTotal) {
      score -= 4.0;
    }
  }
  if (isLastStoneWithHammer && res.points === 0) {
    const myTotal = team === 'red' ? matchState.redScore : matchState.goldScore;
    const oppTotal = team === 'red' ? matchState.goldScore : matchState.redScore;
    const isFinal = matchState.end >= TOTAL_ENDS;
    if (!isFinal) {
      score += 3.5;
    } else if (myTotal > oppTotal) {
      score += 5.0;
    }
  }

  return score;
}

function buildCandidateShots(stones, team) {
  const candidates = [];
  const angles = [-0.14, -0.07, 0, 0.07, 0.14];
  const powers = [28, 52, 60, 72];
  const spins = [1, -1];

  for (let a = 0; a < angles.length; a++) {
    for (let p = 0; p < powers.length; p++) {
      const spin = angles[a] > 0 ? -1 : angles[a] < 0 ? 1 : spins[(a + p) % 2];
      candidates.push({
        team,
        angle: angles[a],
        power: powers[p],
        spin,
        kind: powers[p] < 40 ? 'GUARD' : 'DRAW',
      });
    }
  }

  const opp = team === 'red' ? 'gold' : 'red';
  for (let i = 0; i < stones.length; i++) {
    const target = stones[i];
    if (!target.alive || target.team !== opp) continue;
    const dx = target.x - HACK_X;
    const dy = target.y - HACK_Y;
    const baseAngle = Math.atan2(dy, dx);
    for (let s = 0; s < 2; s++) {
      const spin = s === 0 ? 1 : -1;
      const compAngle = baseAngle - spin * 0.045;
      candidates.push({
        team,
        angle: Math.max(-0.4, Math.min(0.4, compAngle)),
        power: 88,
        spin,
        kind: 'TAKEOUT',
        targetStone: target,
      });
    }
  }

  return candidates;
}

function getNoiseParams(difficultyId, matchState, aiTeam) {
  const diff = DIFFICULTIES[difficultyId] || DIFFICULTIES.normal;
  let angleDeg = diff.angleNoiseDeg;
  let powerNoise = diff.powerNoise;

  if (difficultyId === 'normal' && matchState && matchState.end >= 3) {
    const aiScore = aiTeam === 'red' ? matchState.redScore : matchState.goldScore;
    const oppScore = aiTeam === 'red' ? matchState.goldScore : matchState.redScore;
    if (oppScore - aiScore >= 2) {
      angleDeg *= 0.85;
      powerNoise *= 0.85;
    }
  }
  return { angleRad: (angleDeg * Math.PI) / 180, powerNoise };
}

function chooseBestShot(stones, team, matchState, iceCondition, difficultyId, rng) {
  const rand = rng || Math.random;
  const throwIdx = matchState ? matchState.throwIndex : 0;
  const candidates = buildCandidateShots(stones, team);
  const scored = [];

  for (let i = 0; i < candidates.length; i++) {
    const cand = candidates[i];
    const sim = simulateShot(stones, cand, iceCondition);
    const rulesOut = applyPostThrowRules(stones, sim.stones, throwIdx, team);
    if (rulesOut.fgzRestored) {
      scored.push({ cand, sim, value: -999 });
    } else {
      const val = evaluateBoardForTeam(rulesOut.stones, team, matchState, throwIdx);
      scored.push({ cand, sim, value: val });
    }
  }

  scored.sort((a, b) => b.value - a.value);
  const top = scored.slice(0, 6);
  const noise = getNoiseParams(difficultyId || 'normal', matchState, team);

  let bestEntry = top[0];
  let bestExpected = -Infinity;

  for (let i = 0; i < top.length; i++) {
    const base = top[i].cand;
    let sum = 0;
    const samples = 5;
    for (let k = 0; k < samples; k++) {
      const noisyShot = {
        team: base.team,
        angle: base.angle + (rand() * 2 - 1) * noise.angleRad,
        power: Math.max(5, Math.min(100, base.power + (rand() * 2 - 1) * noise.powerNoise)),
        spin: base.spin,
      };
      const sim = simulateShot(stones, noisyShot, iceCondition);
      const rulesOut = applyPostThrowRules(stones, sim.stones, throwIdx, team);
      sum += rulesOut.fgzRestored
        ? -999
        : evaluateBoardForTeam(rulesOut.stones, team, matchState, throwIdx);
    }
    const avg = sum / samples;
    if (avg > bestExpected) {
      bestExpected = avg;
      bestEntry = top[i];
    }
  }

  const chosen = bestEntry.cand;
  let callText = 'Draw to the button!';
  if (chosen.kind === 'GUARD') callText = 'Put up a guard!';
  else if (chosen.kind === 'TAKEOUT') callText = 'Take that stone out!';

  return {
    shot: chosen,
    sim: bestEntry.sim,
    callType: chosen.kind,
    callText,
    targetX: bestEntry.sim.thrownEnd.x,
    targetY: bestEntry.sim.thrownEnd.y,
  };
}

function getSkipCall(stones, team, matchState, iceCondition) {
  return chooseBestShot(stones, team, matchState, iceCondition, 'hard', () => 0.5);
}
