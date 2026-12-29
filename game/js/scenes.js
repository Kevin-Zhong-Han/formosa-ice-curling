// Fixed deterministic scenes for ?shot=cover|aim|takeout|final, with derived rules state.

function makeSceneStone(id, team, x, y, angle, isProtectedGuard) {
  return {
    id,
    team,
    x,
    y,
    vx: 0,
    vy: 0,
    spin: 0,
    angle: angle || 0,
    slideTime: 0,
    isProtectedGuard: Boolean(isProtectedGuard),
    alive: true,
    swept: false,
  };
}

function makeLanternsFromScores(endScores) {
  const out = [];
  for (let e = 0; e < endScores.length; e++) {
    for (let r = 0; r < endScores[e].red; r++) {
      out.push({ team: 'red' });
    }
    for (let g = 0; g < endScores[e].gold; g++) {
      out.push({ team: 'gold' });
    }
  }
  return out;
}

function applyDerivedRulesToScene(state, end1Hammer, endScores, throwIndex, isMatchComplete) {
  const allHammers = computeEndHammers(end1Hammer, endScores);
  state.endScores = endScores;
  state.endHammers = allHammers;
  state.hammer = isMatchComplete ? null : allHammers[allHammers.length - 1];
  state.end = isMatchComplete ? endScores.length + 1 : endScores.length + 1;

  let redTot = 0;
  let goldTot = 0;
  for (let i = 0; i < endScores.length; i++) {
    redTot += endScores[i].red;
    goldTot += endScores[i].gold;
  }
  state.redScore = redTot;
  state.goldScore = goldTot;
  state.skyLanterns = makeLanternsFromScores(endScores);

  if (isMatchComplete) {
    state.throwIndex = STONES_PER_TEAM * 2;
    state.redRemaining = 0;
    state.goldRemaining = 0;
    state.currentTeam = 'red';
    state.fgzActive = false;
    state.holdingText = `FINAL ${redTot}–${goldTot}`;
    state.measurementResult = scoreBoard(state.stones);
  } else {
    state.throwIndex = throwIndex;
    const counts = computeThrownCounts(state.hammer, throwIndex);
    state.redRemaining = counts.redRemaining;
    state.goldRemaining = counts.goldRemaining;
    state.currentTeam = getThrowOrderTeam(state.hammer, throwIndex);
    state.fgzActive = isFgzActive(throwIndex);
    state.isLastStone = throwIndex === STONES_PER_TEAM * 2 - 1;
    state.holdingText = formatHoldingText(state.stones);
  }
}

function loadShotScene(shotName, state) {
  state.showStartPanel = false;
  state.timeSec = 1.25;
  state.effects = [];
  state.stamps = [];
  state.sweepMarks = [];
  state.aiBubble = null;
  state.skipCall = null;
  state.prediction = null;
  state.measurementResult = null;
  state.endBanner = null;
  state.jiaobeiResult = null;
  state.endLabelOverride = null;
  state.iceCondition = ICE_CONDITIONS.NORMAL;

  if (shotName === 'cover') {
    state.phase = 'SLIDING';
    state.stones = [
      makeSceneStone('c1', 'red', 990, 412, 0.4),
      makeSceneStone('c2', 'gold', 1045, 355, -0.3),
      makeSceneStone('c3', 'red', 1068, 472, 0.9),
      makeSceneStone('c4', 'gold', 922, 342, 0.2),
      makeSceneStone('g1', 'red', 615, 330, 0.1),
      makeSceneStone('g2', 'gold', 685, 505, -0.2),
      makeSceneStone('active', 'red', 700, 415, 1.4),
    ];
    applyDerivedRulesToScene(
      state,
      'red',
      [
        { red: 2, gold: 0 },
        { red: 0, gold: 2 },
        { red: 1, gold: 0 },
      ],
      7,
      false
    );
    state.currentTeam = 'red';
    state.activeStoneId = 'active';
    state.isSweeping = true;
    state.sweepEnergy = 64;
    for (let x = 310; x <= 665; x += 25) {
      state.sweepMarks.push({
        x,
        y: 415 + ((x % 50 === 0) ? -4 : 4),
        life: 0.78,
        maxLife: 0.9,
        sparkle: true,
      });
    }
    state.aiBubble = { text: 'SWEEP! 掃！', x: 700, y: 405 };
  } else if (shotName === 'aim') {
    state.phase = 'AIMING';
    state.iceCondition = ICE_CONDITIONS.FAST;
    state.stones = [
      makeSceneStone('a1', 'gold', 992, 416, 0.3),
      makeSceneStone('a2', 'gold', 1055, 365, -0.5),
      makeSceneStone('a3', 'red', 930, 485, 0.7),
      makeSceneStone('ag1', 'gold', 630, 428, 0.1),
    ];
    applyDerivedRulesToScene(
      state,
      'gold',
      [{ red: 2, gold: 0 }],
      6,
      false
    );
    state.spin = 1;
    state.callType = 'TAKEOUT';
    state.aimAngle = -0.095;
    state.power = 84;
    state.sweepEnergy = 92;
    state.prediction = simulateShot(
      state.stones,
      { team: 'red', angle: state.aimAngle, power: state.power, spin: state.spin },
      state.iceCondition
    );
    state.skipCall = {
      callType: 'TAKEOUT',
      targetX: 992,
      targetY: 416,
    };
    state.aiBubble = { text: "Try getting past my guard!", x: 350, y: 310 };
  } else if (shotName === 'takeout') {
    state.phase = 'SLIDING';
    state.stones = [
      makeSceneStone('t1', 'red', 975, 405, 0.6),
      makeSceneStone('t2', 'gold', 1038, 436, -0.9),
      makeSceneStone('t3', 'red', 918, 495, 0.2),
      makeSceneStone('t4', 'gold', 1090, 338, 0.4),
    ];
    applyDerivedRulesToScene(
      state,
      'red',
      [
        { red: 2, gold: 0 },
        { red: 0, gold: 2 },
      ],
      8,
      false
    );
    state.currentTeam = 'red';
    state.sweepEnergy = 55;
    state.effects = [
      { type: 'speedLine', x1: 840, y1: 392, x2: 950, y2: 403, color: '#E03131', width: 6, alpha: 0.85, life: 0.5, maxLife: 0.5 },
      { type: 'speedLine', x1: 865, y1: 414, x2: 948, y2: 416, color: '#FCA5A5', width: 4, alpha: 0.75, life: 0.5, maxLife: 0.5 },
      { type: 'ghost', x: 938, y: 401, color: '#E03131', alpha: 0.55, life: 0.5, maxLife: 0.5 },
      { type: 'ghost', x: 902, y: 397, color: '#E03131', alpha: 0.35, life: 0.5, maxLife: 0.5 },
      { type: 'ghost', x: 866, y: 393, color: '#E03131', alpha: 0.18, life: 0.5, maxLife: 0.5 },

      { type: 'speedLine', x1: 1058, y1: 446, x2: 1152, y2: 492, color: '#F2B705', width: 6, alpha: 0.85, life: 0.5, maxLife: 0.5 },
      { type: 'speedLine', x1: 1050, y1: 460, x2: 1126, y2: 498, color: '#FDE68A', width: 4, alpha: 0.75, life: 0.5, maxLife: 0.5 },
      { type: 'ghost', x: 1068, y: 451, color: '#F2B705', alpha: 0.55, life: 0.5, maxLife: 0.5 },
      { type: 'ghost', x: 1098, y: 466, color: '#F2B705', alpha: 0.35, life: 0.5, maxLife: 0.5 },
      { type: 'ghost', x: 1128, y: 481, color: '#F2B705', alpha: 0.18, life: 0.5, maxLife: 0.5 },

      { type: 'ring', x: 1006, y: 420, radius: 42, color: '#2563C9', life: 0.32, maxLife: 0.42 },
    ];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const r = 54 + (i % 3) * 24;
      state.effects.push({
        type: 'particle',
        x: 1006 + Math.cos(a) * r,
        y: 420 + Math.sin(a) * r,
        size: 11 + (i % 3) * 2,
        rot: a,
        color: i % 2 === 0 ? '#E8402A' : '#FFC857',
        life: 0.5,
        maxLife: 0.6,
      });
    }
    state.stamps = [
      { text: 'TAKEOUT!', x: 310, y: 365, size: 84, tilt: -0.07, life: 1.0 },
    ];
  } else if (shotName === 'final') {
    state.phase = 'MATCH_COMPLETE';
    state.stones = [
      makeSceneStone('f1', 'red', 990, 405, 0.2),
      makeSceneStone('f2', 'red', 1038, 452, 0.8),
      makeSceneStone('f3', 'gold', 1110, 345, -0.4),
      makeSceneStone('f4', 'red', 915, 360, 0.5),
    ];
    const end4 = scoreBoard(state.stones);
    const endScores = [
      { red: 2, gold: 0 },
      { red: 0, gold: 2 },
      { red: 1, gold: 0 },
      {
        red: end4.winner === 'red' ? end4.points : 0,
        gold: end4.winner === 'gold' ? end4.points : 0,
      },
    ];
    applyDerivedRulesToScene(state, 'red', endScores, 10, true);
  }
}
