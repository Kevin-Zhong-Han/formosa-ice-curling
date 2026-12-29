// Main game loop, match state machine, AI Skip orchestration, and visual effects.

const state = {
  phase: 'AIMING',
  showStartPanel: true,
  difficulty: 'normal',
  end: 1,
  throwIndex: 0,
  hammer: 'red',
  currentTeam: 'red',
  redScore: 0,
  goldScore: 0,
  endScores: [],
  endHammers: ['red'],
  redRemaining: STONES_PER_TEAM,
  goldRemaining: STONES_PER_TEAM,
  fgzActive: true,
  isLastStone: false,
  holdingText: '',
  hintText: '',
  iceCondition: ICE_CONDITIONS.NORMAL,
  stones: [],
  preThrowSnapshot: [],
  sweepMarks: [],
  effects: [],
  stamps: [],
  skyLanterns: [],
  spin: 1,
  callType: 'DRAW',
  aimAngle: 0,
  power: 60,
  sweepEnergy: SWEEP_MAX_ENERGY,
  isSweeping: false,
  sweepKeyHeld: false,
  activeStoneId: null,
  prediction: null,
  skipCall: null,
  aiPlan: null,
  aiTimer: 0,
  aiFastForward: false,
  aiBubble: null,
  jiaobeiResult: null,
  jiaobeiTimer: 0,
  endBanner: null,
  endScoringTimer: 0,
  measurementResult: null,
  nextStoneSeq: 1,
  timeSec: 0,
  accumulator: 0,
  tutorialStep: 0,
  matchStarted: false,
};

function syncHudDerivedState() {
  const redThrowsDone = state.stones.filter((s) => s.team === 'red').length;
  const totalThrown = state.throwIndex;
  const firstTeam = state.hammer === 'red' ? 'gold' : 'red';
  const redThrownCount = Math.floor((totalThrown + (firstTeam === 'red' ? 1 : 0)) / 2);
  const goldThrownCount = totalThrown - redThrownCount;

  state.redRemaining = Math.max(0, STONES_PER_TEAM - redThrownCount);
  state.goldRemaining = Math.max(0, STONES_PER_TEAM - goldThrownCount);
  state.fgzActive = isFgzActive(state.throwIndex);
  state.isLastStone = state.throwIndex === STONES_PER_TEAM * 2 - 1;

  const board = scoreBoard(state.stones);
  if (board.winner && board.points > 0) {
    state.holdingText = `HOLDING +${board.points} ${board.winner.toUpperCase()}`;
  } else {
    state.holdingText = '';
  }

  if (state.tutorialStep === 0 && state.matchStarted && state.end === 1 && state.throwIndex < 2) {
    state.hintText = 'Step 1: Aim with mouse & Q/E spin · Step 2: Click to throw · Step 3: Hold Space to sweep!';
  } else {
    state.hintText = 'Aim cursor · Click/Enter throw · Space/Wiggle sweep · Q/E spin · F fast AI · R restart · M mute';
  }
  void redThrowsDone;
}

function addSkyLanterns(team, count) {
  for (let i = 0; i < count; i++) {
    const idx = state.skyLanterns.length;
    state.skyLanterns.push({
      team,
      x: 50 + ((idx * 47) % 240),
      y: 26 + (idx % 3) * 16,
    });
  }
}

function pushStamp(text, x, y, size) {
  state.stamps.push({
    text,
    x: x !== undefined ? x : 640,
    y: y !== undefined ? y : 340,
    size: size || 56,
    tilt: -0.07,
    life: 1.4,
  });
}

function spawnHitEffects(ev) {
  state.effects.push({
    type: 'ring',
    x: ev.x,
    y: ev.y,
    radius: 12,
    color: '#2563C9',
    life: 0.42,
    maxLife: 0.42,
  });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.random() * 0.35;
    const spd = 75 + Math.random() * 155;
    state.effects.push({
      type: 'particle',
      x: ev.x,
      y: ev.y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      size: 6 + Math.random() * 5,
      rot: Math.random() * Math.PI,
      color: i % 2 === 0 ? '#E8402A' : '#FFC857',
      life: 0.6,
      maxLife: 0.6,
    });
  }
}

function updatePrediction() {
  if (state.phase !== 'AIMING' || state.currentTeam !== 'red') {
    state.prediction = null;
    return;
  }
  state.prediction = simulateShot(
    state.stones,
    {
      team: state.currentTeam,
      angle: state.aimAngle,
      power: state.power,
      spin: state.spin,
      sweep: false,
    },
    state.iceCondition
  );
}

function prepareTurn() {
  state.currentTeam = getThrowOrderTeam(state.hammer, state.throwIndex);
  state.aiBubble = null;
  state.aiPlan = null;
  syncHudDerivedState();

  if (state.currentTeam === 'red') {
    state.phase = 'AIMING';
    state.skipCall = getSkipCall(state.stones, 'red', state, state.iceCondition);
    updatePrediction();
  } else {
    state.phase = 'AI_THINKING';
    state.skipCall = null;
    state.prediction = null;
    setTimeout(() => {
      if (state.phase !== 'AI_THINKING') return;
      const plan = chooseBestShot(state.stones, 'gold', state, state.iceCondition, state.difficulty);
      state.aiPlan = plan;
      state.aimAngle = plan.shot.angle;
      state.power = plan.shot.power;
      state.spin = plan.shot.spin;
      state.aiBubble = {
        text: plan.callText,
        x: 340,
        y: 350,
      };
      state.prediction = simulateShot(state.stones, plan.shot, state.iceCondition);
      state.phase = 'AI_AIMING';
      state.aiTimer = state.aiFastForward ? 0.12 : 0.85;
    }, 10);
  }
}

function startNewMatch() {
  state.end = 1;
  state.throwIndex = 0;
  state.redScore = 0;
  state.goldScore = 0;
  state.endScores = [];
  state.stones = [];
  state.sweepMarks = [];
  state.effects = [];
  state.stamps = [];
  state.skyLanterns = [];
  state.measurementResult = null;
  state.endBanner = null;
  state.sweepEnergy = SWEEP_MAX_ENERGY;
  state.iceCondition = drawIceCondition(1);
  state.matchStarted = true;
  state.showStartPanel = false;
  state.tutorialStep = 0;
  runJiaobeiToss();
}

function runJiaobeiToss() {
  const jr = tossJiaobei();
  playJiaobeiSound();
  state.jiaobeiResult = jr;
  state.phase = 'JIAOBEI';
  if (jr.hammer) {
    state.hammer = jr.hammer;
    state.endHammers = [jr.hammer];
    state.jiaobeiTimer = 1.1;
  } else {
    state.jiaobeiTimer = 0;
  }
  syncHudDerivedState();
}

function throwShot(shot) {
  state.preThrowSnapshot = cloneStones(state.stones);
  const id = `s_${state.nextStoneSeq++}`;
  const stone = createThrownStone(shot, id);
  state.stones.push(stone);
  state.activeStoneId = id;
  state.phase = 'SLIDING';
  state.prediction = null;
  state.skipCall = null;
  playThrowSound();
  if (state.currentTeam === 'red') state.tutorialStep = 1;
}

function evaluateShotFeedback(prevStones, nextStones, throwingTeam, thrownStone) {
  const opp = throwingTeam === 'red' ? 'gold' : 'red';
  const prevOpp = prevStones.filter((s) => s.alive && s.team === opp).length;
  const nextOpp = nextStones.filter((s) => s.alive && s.team === opp).length;
  const removedOpp = prevOpp - nextOpp;

  if (removedOpp >= 2) {
    pushStamp('DOUBLE!', 760, 310, 68);
  } else if (removedOpp === 1) {
    pushStamp('TAKEOUT!', 760, 310, 68);
  } else if (thrownStone && thrownStone.alive) {
    if (distanceToButton(thrownStone) < 32) {
      pushStamp('BUTTON!', thrownStone.x, thrownStone.y - 60, 52);
    } else if (isInFreeGuardZone(thrownStone)) {
      pushStamp('GUARD!', thrownStone.x, thrownStone.y - 60, 48);
    }
  }
}

function finishSlideTurn() {
  state.isSweeping = false;
  state.aiBubble = null;
  const cleaned = removeShortAndOutStones(state.stones);
  const activeAfter = cleaned.kept.find((s) => s.id === state.activeStoneId);
  const post = applyPostThrowRules(
    state.preThrowSnapshot,
    cleaned.kept,
    state.throwIndex,
    state.currentTeam
  );
  state.stones = post.stones;

  if (post.fgzRestored) {
    pushStamp('FGZ! RESTORED', 640, 330, 54);
    playFgzWoodblock();
  } else {
    evaluateShotFeedback(state.preThrowSnapshot, state.stones, state.currentTeam, activeAfter);
  }

  state.throwIndex += 1;
  if (state.throwIndex >= STONES_PER_TEAM * 2) {
    const res = scoreBoard(state.stones);
    state.measurementResult = res;
    if (res.winner && res.points > 0) {
      addSkyLanterns(res.winner, res.points);
      playScoreGong(res.points);
      const isSteal = res.winner !== state.hammer;
      if (isSteal) pushStamp('STEAL!', 840, 290, 56);
      state.endBanner = {
        title: `${res.winner.toUpperCase()} SCORES +${res.points}`,
        sub: `End ${state.end} Complete`,
      };
    } else {
      state.endBanner = {
        title: 'BLANK END (0–0)',
        sub: 'Hammer Remains Unchanged',
      };
    }
    state.phase = 'END_SCORING';
    state.endScoringTimer = 2.4;
    syncHudDerivedState();
    return;
  }

  prepareTurn();
}

function stepVisuals(dt) {
  for (let i = state.sweepMarks.length - 1; i >= 0; i--) {
    state.sweepMarks[i].life -= dt;
    if (state.sweepMarks[i].life <= 0) state.sweepMarks.splice(i, 1);
  }
  for (let i = state.effects.length - 1; i >= 0; i--) {
    const ef = state.effects[i];
    ef.life -= dt;
    if (ef.vx !== undefined) {
      ef.x += ef.vx * dt;
      ef.y += ef.vy * dt;
      ef.vx *= 0.94;
      ef.vy *= 0.94;
    }
    if (ef.life <= 0) state.effects.splice(i, 1);
  }
  for (let i = state.stamps.length - 1; i >= 0; i--) {
    state.stamps[i].life -= dt;
    if (state.stamps[i].life <= 0) state.stamps.splice(i, 1);
  }
}

function initGame() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  const params = new URLSearchParams(window.location.search);
  const shotParam = params.get('shot');
  if (shotParam && typeof loadShotScene === 'function') {
    loadShotScene(shotParam, state);
    renderRink(ctx, state.timeSec);
    renderStonesLayer(ctx, state);
    renderHud(ctx, state);
    window.__SHOT_READY__ = true;
    return;
  }

  syncHudDerivedState();
  updatePrediction();

  const input = setupInput(canvas, {
    onAim: (angle, power) => {
      if (state.phase !== 'AIMING' || state.currentTeam !== 'red') return;
      state.aimAngle = angle;
      state.power = power;
      updatePrediction();
    },
    onSpin: (s) => {
      if (state.phase !== 'AIMING' || state.currentTeam !== 'red') return;
      state.spin = s;
      updatePrediction();
    },
    onPowerDelta: (d) => {
      if (state.phase !== 'AIMING' || state.currentTeam !== 'red') return;
      state.power = Math.max(0, Math.min(100, state.power + d));
      updatePrediction();
    },
    onAngleDelta: (d) => {
      if (state.phase !== 'AIMING' || state.currentTeam !== 'red') return;
      state.aimAngle = Math.max(-0.42, Math.min(0.42, state.aimAngle + d));
      updatePrediction();
    },
    onSweepKey: (held) => {
      unlockAudio();
      state.sweepKeyHeld = held;
    },
    onWiggleSweep: () => {
      if (state.phase === 'SLIDING' && state.currentTeam === 'red' && state.sweepEnergy > 0) {
        state.sweepEnergy = Math.min(SWEEP_MAX_ENERGY, state.sweepEnergy + SWEEP_WIGGLE_BONUS * 0.25);
        playSweepSound();
      }
    },
    onThrow: () => {
      unlockAudio();
      if (state.showStartPanel) {
        startNewMatch();
        return;
      }
      if (state.phase === 'AIMING' && state.currentTeam === 'red') {
        throwShot({
          team: 'red',
          angle: state.aimAngle,
          power: state.power,
          spin: state.spin,
        });
      }
    },
    onRestart: () => {
      unlockAudio();
      startNewMatch();
    },
    onToggleMute: () => {
      setMuted(!audioState.muted);
    },
    onFastForward: () => {
      state.aiFastForward = !state.aiFastForward;
    },
    onPointerDown: (pt) => {
      unlockAudio();
      const lay = getControlLayout();
      if (state.showStartPanel) {
        if (hitRect(pt, lay.diffEasyBtn)) {
          state.difficulty = 'easy';
          return;
        }
        if (hitRect(pt, lay.diffNormalBtn)) {
          state.difficulty = 'normal';
          return;
        }
        if (hitRect(pt, lay.diffHardBtn)) {
          state.difficulty = 'hard';
          return;
        }
        if (hitRect(pt, lay.playBtn)) {
          startNewMatch();
          return;
        }
      }
      if (state.phase === 'JIAOBEI' && state.jiaobeiResult && state.jiaobeiResult.result === 'xiao') {
        if (hitRect(pt, lay.jiaobeiBtn)) runJiaobeiToss();
        return;
      }
      if (state.phase === 'MATCH_COMPLETE' && hitRect(pt, lay.playAgainBtn)) {
        startNewMatch();
        return;
      }
      if (state.phase === 'AIMING' && state.currentTeam === 'red') {
        if (hitRect(pt, lay.inBtn)) {
          state.spin = 1;
          updatePrediction();
          return;
        }
        if (hitRect(pt, lay.outBtn)) {
          state.spin = -1;
          updatePrediction();
          return;
        }
        if (hitRect(pt, lay.guardBtn)) {
          state.callType = 'GUARD';
          state.power = 25;
          updatePrediction();
          return;
        }
        if (hitRect(pt, lay.drawBtn)) {
          state.callType = 'DRAW';
          state.power = 60;
          updatePrediction();
          return;
        }
        if (hitRect(pt, lay.takeoutBtn)) {
          state.callType = 'TAKEOUT';
          state.power = 88;
          updatePrediction();
          return;
        }
        if (pt.y >= RINK_TOP && pt.y <= RINK_BOTTOM) {
          if (state.showStartPanel) {
            startNewMatch();
            return;
          }
          throwShot({
            team: 'red',
            angle: state.aimAngle,
            power: state.power,
            spin: state.spin,
          });
        }
      }
    },
  });

  let lastTs = performance.now();
  function frame(now) {
    const rawDt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;
    state.timeSec += rawDt;

    if (state.phase === 'JIAOBEI' && state.jiaobeiResult && state.jiaobeiResult.hammer) {
      state.jiaobeiTimer -= rawDt;
      if (state.jiaobeiTimer <= 0) {
        state.jiaobeiResult = null;
        prepareTurn();
      }
    } else if (state.phase === 'AI_AIMING') {
      state.aiTimer -= rawDt;
      if (state.aiTimer <= 0 && state.aiPlan) {
        const noise = getNoiseParams(state.difficulty, state, 'gold');
        const noisyShot = {
          team: 'gold',
          angle: state.aiPlan.shot.angle + (Math.random() * 2 - 1) * noise.angleRad,
          power: Math.max(5, Math.min(100, state.aiPlan.shot.power + (Math.random() * 2 - 1) * noise.powerNoise)),
          spin: state.aiPlan.shot.spin,
        };
        throwShot(noisyShot);
      }
    } else if (state.phase === 'SLIDING') {
      const active = state.stones.find((s) => s.id === state.activeStoneId);
      const activeSpeed = active ? Math.hypot(active.vx, active.vy) : 0;

      let wantSweep = false;
      if (state.currentTeam === 'red') {
        wantSweep = state.sweepKeyHeld || input.isPointerDown() || input.hasWiggleSweep(rawDt);
      } else if (state.aiPlan && state.aiPlan.callType !== 'TAKEOUT' && active && active.x > HOG_X && active.x < HOUSE_X - 40 && activeSpeed < 220) {
        wantSweep = true;
        state.aiBubble = { text: 'SWEEP! 掃！', x: active.x, y: active.y };
      }

      if (wantSweep && state.sweepEnergy > 0) {
        state.isSweeping = true;
        state.sweepEnergy = Math.max(0, state.sweepEnergy - SWEEP_DRAIN_RATE * rawDt);
        if (active && active.alive && Math.random() < 0.45) {
          state.sweepMarks.push({
            x: active.x + 28,
            y: active.y + (Math.random() - 0.5) * 14,
            life: 0.9,
            maxLife: 0.9,
            sparkle: Math.random() < 0.4,
          });
        }
      } else {
        state.isSweeping = false;
        state.sweepEnergy = Math.min(SWEEP_MAX_ENERGY, state.sweepEnergy + SWEEP_RECHARGE_RATE * rawDt);
      }

      updateSlideAudio(activeSpeed, state.isSweeping);

      const simDtMult = state.currentTeam === 'gold' && state.aiFastForward ? 2.5 : 1.0;
      state.accumulator += rawDt * simDtMult;
      let steps = 0;
      const events = [];
      const maxSteps = state.aiFastForward ? PHYS_MAX_STEPS_PER_FRAME * 2 : PHYS_MAX_STEPS_PER_FRAME;
      while (state.accumulator >= PHYS_DT && steps < maxSteps) {
        stepPhysics(state.stones, PHYS_DT, {
          frictionMult: state.iceCondition.frictionMult,
          curlMult: state.iceCondition.curlMult,
          sweepingId: state.activeStoneId,
          isSweeping: state.isSweeping,
          events,
        });
        state.accumulator -= PHYS_DT;
        steps++;
      }
      if (steps >= maxSteps) state.accumulator = 0;

      for (let i = 0; i < events.length; i++) {
        if (events[i].type === 'hit') {
          spawnHitEffects(events[i]);
          playStoneHitSound(events[i].impactSpeed);
        }
      }

      if (!anyStoneMoving(state.stones)) {
        updateSlideAudio(0, false);
        finishSlideTurn();
      }
    } else if (state.phase === 'END_SCORING') {
      state.endScoringTimer -= rawDt;
      if (state.endScoringTimer <= 0) {
        state.measurementResult = null;
        state.endBanner = null;
        advanceMatchAfterEnd(state);
        if (state.phase === 'NEXT_END') {
          state.iceCondition = drawIceCondition(state.end);
          if (state.iceCondition.id !== 'NORMAL') {
            pushStamp(`${state.iceCondition.id}!`, 640, 290, 48);
          }
          prepareTurn();
        }
        syncHudDerivedState();
      }
    } else {
      state.isSweeping = false;
      state.sweepEnergy = Math.min(SWEEP_MAX_ENERGY, state.sweepEnergy + SWEEP_RECHARGE_RATE * rawDt);
    }

    stepVisuals(rawDt);

    renderRink(ctx, state.timeSec);
    renderStonesLayer(ctx, state);
    renderHud(ctx, state);

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

window.addEventListener('DOMContentLoaded', initGame);
