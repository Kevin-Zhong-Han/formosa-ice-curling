// Main game loop and M1 interactive curling harness.

const state = {
  phase: 'AIMING',
  showStartPanel: true,
  end: 1,
  hammer: 'red',
  currentTeam: 'red',
  redScore: 0,
  goldScore: 0,
  endScores: [],
  endHammers: ['red'],
  redRemaining: STONES_PER_TEAM,
  goldRemaining: STONES_PER_TEAM,
  fgzActive: true,
  holdingText: '',
  iceCondition: ICE_CONDITIONS.NORMAL,
  stones: [],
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
  nextStoneSeq: 1,
  timeSec: 0,
  accumulator: 0,
};

function updatePrediction() {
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

function spawnHitEffects(ev) {
  state.effects.push({
    type: 'ring',
    x: ev.x,
    y: ev.y,
    radius: 10,
    color: '#2563C9',
    life: 0.4,
    maxLife: 0.4,
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.random() * 0.4;
    const spd = 60 + Math.random() * 140;
    state.effects.push({
      type: 'particle',
      x: ev.x,
      y: ev.y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      size: 6 + Math.random() * 4,
      rot: Math.random() * Math.PI,
      color: i % 2 === 0 ? '#E8402A' : '#FFC857',
      life: 0.55,
      maxLife: 0.55,
    });
  }
}

function throwCurrentStone() {
  if (state.phase !== 'AIMING') return;
  const id = `s_${state.nextStoneSeq++}`;
  const stone = createThrownStone(
    {
      team: state.currentTeam,
      angle: state.aimAngle,
      power: state.power,
      spin: state.spin,
    },
    id
  );
  state.stones.push(stone);
  state.activeStoneId = id;
  state.phase = 'SLIDING';
  state.prediction = null;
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
  updatePrediction();

  const input = setupInput(canvas, {
    onAim: (angle, power) => {
      if (state.phase !== 'AIMING') return;
      state.aimAngle = angle;
      state.power = power;
      updatePrediction();
    },
    onSpin: (s) => {
      state.spin = s;
      if (state.phase === 'AIMING') updatePrediction();
    },
    onPowerDelta: (d) => {
      if (state.phase !== 'AIMING') return;
      state.power = Math.max(0, Math.min(100, state.power + d));
      updatePrediction();
    },
    onAngleDelta: (d) => {
      if (state.phase !== 'AIMING') return;
      state.aimAngle = Math.max(-0.42, Math.min(0.42, state.aimAngle + d));
      updatePrediction();
    },
    onSweepKey: (held) => {
      state.sweepKeyHeld = held;
    },
    onWiggleSweep: () => {
      if (state.phase === 'SLIDING' && state.sweepEnergy > 0) {
        state.sweepEnergy = Math.min(SWEEP_MAX_ENERGY, state.sweepEnergy + SWEEP_WIGGLE_BONUS * 0.25);
      }
    },
    onThrow: () => {
      if (state.showStartPanel) {
        state.showStartPanel = false;
        return;
      }
      throwCurrentStone();
    },
    onRestart: () => {
      state.stones = [];
      state.sweepMarks = [];
      state.effects = [];
      state.stamps = [];
      state.phase = 'AIMING';
      state.currentTeam = 'red';
      state.sweepEnergy = SWEEP_MAX_ENERGY;
      updatePrediction();
    },
    onPointerDown: (pt) => {
      const lay = getControlLayout();
      if (state.showStartPanel && hitRect(pt, lay.playBtn)) {
        state.showStartPanel = false;
        return;
      }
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
      if (pt.y >= RINK_TOP && pt.y <= RINK_BOTTOM && state.phase === 'AIMING') {
        if (state.showStartPanel) state.showStartPanel = false;
        throwCurrentStone();
      }
    },
  });

  let lastTs = performance.now();
  function frame(now) {
    const rawDt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;
    state.timeSec += rawDt;

    if (state.phase === 'SLIDING') {
      const wantSweep = state.sweepKeyHeld || input.isPointerDown() || input.hasWiggleSweep(rawDt);
      if (wantSweep && state.sweepEnergy > 0) {
        state.isSweeping = true;
        state.sweepEnergy = Math.max(0, state.sweepEnergy - SWEEP_DRAIN_RATE * rawDt);
        const active = state.stones.find((s) => s.id === state.activeStoneId);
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

      state.accumulator += rawDt;
      let steps = 0;
      const events = [];
      while (state.accumulator >= PHYS_DT && steps < PHYS_MAX_STEPS_PER_FRAME) {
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
      if (steps >= PHYS_MAX_STEPS_PER_FRAME) state.accumulator = 0;

      for (let i = 0; i < events.length; i++) {
        if (events[i].type === 'hit') spawnHitEffects(events[i]);
      }

      if (!anyStoneMoving(state.stones)) {
        const res = removeShortAndOutStones(state.stones);
        state.stones = res.kept;
        state.isSweeping = false;
        state.phase = 'AIMING';
        state.currentTeam = state.currentTeam === 'red' ? 'gold' : 'red';
        updatePrediction();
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
