// Fixed deterministic scenes for ?shot=cover|aim|takeout|final screenshot mode.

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
      const idx = out.length;
      out.push({ team: 'red', x: 52 + ((idx * 44) % 230), y: 24 + (idx % 3) * 16 });
    }
    for (let g = 0; g < endScores[e].gold; g++) {
      const idx = out.length;
      out.push({ team: 'gold', x: 52 + ((idx * 44) % 230), y: 24 + (idx % 3) * 16 });
    }
  }
  return out;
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

  if (shotName === 'cover') {
    state.phase = 'SLIDING';
    state.end = 4;
    state.endLabelOverride = 'END 4/4';
    state.hammer = 'gold';
    state.currentTeam = 'red';
    state.throwIndex = 5;
    state.redScore = 3;
    state.goldScore = 2;
    state.endScores = [
      { red: 2, gold: 0 },
      { red: 0, gold: 2 },
      { red: 1, gold: 0 },
    ];
    state.endHammers = ['red', 'gold', 'red', 'gold'];
    state.redRemaining = 2;
    state.goldRemaining = 2;
    state.fgzActive = false;
    state.isLastStone = false;
    state.skyLanterns = makeLanternsFromScores(state.endScores);
    state.stones = [
      makeSceneStone('c1', 'red', 990, 412, 0.4),
      makeSceneStone('c2', 'gold', 1045, 360, -0.3),
      makeSceneStone('c3', 'red', 1068, 468, 0.9),
      makeSceneStone('c4', 'gold', 922, 342, 0.2),
      makeSceneStone('c5', 'gold', 1112, 418, -0.8),
      makeSceneStone('g1', 'red', 620, 385, 0.1),
      makeSceneStone('g2', 'gold', 685, 455, -0.2),
      makeSceneStone('active', 'red', 540, 428, 1.4),
    ];
    state.activeStoneId = 'active';
    state.isSweeping = true;
    state.sweepEnergy = 64;
    for (let i = 0; i < 8; i++) {
      state.sweepMarks.push({
        x: 390 + i * 24,
        y: 424 + (i % 2 === 0 ? -5 : 5),
        life: 0.7,
        maxLife: 0.9,
        sparkle: i % 2 === 1,
      });
    }
    state.aiBubble = { text: 'SWEEP! 掃！', x: 540, y: 428 };
    state.holdingText = 'HOLDING +1 RED';
  } else if (shotName === 'aim') {
    state.phase = 'AIMING';
    state.end = 2;
    state.hammer = 'red';
    state.currentTeam = 'red';
    state.throwIndex = 4;
    state.redScore = 2;
    state.goldScore = 0;
    state.endScores = [{ red: 2, gold: 0 }];
    state.endHammers = ['gold', 'red'];
    state.redRemaining = 3;
    state.goldRemaining = 2;
    state.fgzActive = false;
    state.skyLanterns = makeLanternsFromScores(state.endScores);
    state.stones = [
      makeSceneStone('a1', 'gold', 992, 416, 0.3),
      makeSceneStone('a2', 'gold', 1055, 365, -0.5),
      makeSceneStone('a3', 'red', 930, 480, 0.7),
      makeSceneStone('ag1', 'gold', 630, 428, 0.1),
    ];
    state.spin = 1;
    state.callType = 'TAKEOUT';
    state.aimAngle = -0.115;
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
    state.holdingText = 'HOLDING +2 GOLD';
  } else if (shotName === 'takeout') {
    state.phase = 'SLIDING';
    state.end = 3;
    state.hammer = 'gold';
    state.currentTeam = 'red';
    state.throwIndex = 6;
    state.redScore = 2;
    state.goldScore = 2;
    state.endScores = [
      { red: 2, gold: 0 },
      { red: 0, gold: 2 },
    ];
    state.endHammers = ['red', 'gold', 'gold'];
    state.redRemaining = 2;
    state.goldRemaining = 1;
    state.fgzActive = false;
    state.skyLanterns = makeLanternsFromScores(state.endScores);
    state.stones = [
      makeSceneStone('t1', 'red', 965, 392, 0.6),
      makeSceneStone('t2', 'gold', 1042, 442, -0.9),
      makeSceneStone('t3', 'red', 918, 492, 0.2),
      makeSceneStone('t4', 'gold', 1090, 340, 0.4),
    ];
    state.sweepEnergy = 55;
    state.effects = [
      { type: 'ghost', x: 922, y: 404, color: '#E03131', life: 0.35, maxLife: 0.5 },
      { type: 'ghost', x: 1005, y: 422, color: '#F2B705', life: 0.35, maxLife: 0.5 },
      { type: 'ring', x: 992, y: 415, radius: 34, color: '#2563C9', life: 0.32, maxLife: 0.42 },
    ];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = 36 + (i % 3) * 18;
      state.effects.push({
        type: 'particle',
        x: 992 + Math.cos(a) * r,
        y: 415 + Math.sin(a) * r,
        size: 8,
        rot: a,
        color: i % 2 === 0 ? '#E8402A' : '#FFC857',
        life: 0.5,
        maxLife: 0.6,
      });
    }
    state.stamps = [
      { text: 'TAKEOUT!', x: 660, y: 315, size: 84, tilt: -0.07, life: 1.0 },
    ];
    state.holdingText = 'HOLDING +1 RED';
  } else if (shotName === 'final') {
    state.phase = 'MATCH_COMPLETE';
    state.end = 5;
    state.endLabelOverride = 'FINAL 4/4';
    state.hammer = 'gold';
    state.currentTeam = 'red';
    state.throwIndex = 10;
    state.redScore = 5;
    state.goldScore = 2;
    state.endScores = [
      { red: 2, gold: 0 },
      { red: 0, gold: 2 },
      { red: 1, gold: 0 },
      { red: 2, gold: 0 },
    ];
    state.endHammers = ['red', 'gold', 'red', 'gold'];
    state.redRemaining = 0;
    state.goldRemaining = 0;
    state.fgzActive = false;
    state.skyLanterns = makeLanternsFromScores(state.endScores);
    state.stones = [
      makeSceneStone('f1', 'red', 990, 405, 0.2),
      makeSceneStone('f2', 'red', 1038, 452, 0.8),
      makeSceneStone('f3', 'gold', 1110, 345, -0.4),
      makeSceneStone('f4', 'red', 915, 360, 0.5),
    ];
    state.measurementResult = scoreBoard(state.stones);
    state.holdingText = 'FINAL 5–2';
  }
}
