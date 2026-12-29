// Pure fixed-timestep curling physics: sliding, curl, sweeping, collisions, and shot simulation.

function powerToStopX(power) {
  const p = Math.max(0, Math.min(100, power));
  if (p <= POWER_MID) {
    return POWER_STOP_MIN_X + (p / POWER_MID) * (POWER_STOP_MID_X - POWER_STOP_MIN_X);
  }
  return POWER_STOP_MID_X + ((p - POWER_MID) / (100 - POWER_MID)) * (POWER_STOP_MAX_X - POWER_STOP_MID_X);
}

function stopXToPower(stopX) {
  if (stopX <= POWER_STOP_MIN_X) return 0;
  if (stopX <= POWER_STOP_MID_X) {
    return ((stopX - POWER_STOP_MIN_X) / (POWER_STOP_MID_X - POWER_STOP_MIN_X)) * POWER_MID;
  }
  if (stopX >= POWER_STOP_MAX_X) return 100;
  return POWER_MID + ((stopX - POWER_STOP_MID_X) / (POWER_STOP_MAX_X - POWER_STOP_MID_X)) * (100 - POWER_MID);
}

function powerToSpeed(power) {
  const stopX = powerToStopX(power);
  const dist = Math.max(10, stopX - HACK_X);
  return Math.sqrt(2 * BASE_FRICTION * dist);
}

function cloneStones(stones) {
  return stones.map((s) => ({
    id: s.id,
    team: s.team,
    x: s.x,
    y: s.y,
    vx: s.vx || 0,
    vy: s.vy || 0,
    spin: s.spin || 0,
    angle: s.angle || 0,
    slideTime: s.slideTime || 0,
    isProtectedGuard: Boolean(s.isProtectedGuard),
    alive: s.alive !== false,
    swept: Boolean(s.swept),
  }));
}

function createThrownStone(shot, id) {
  const speed = powerToSpeed(shot.power);
  const rad = shot.angle;
  return {
    id: id !== undefined ? id : 'shot',
    team: shot.team || 'red',
    x: shot.x !== undefined ? shot.x : HACK_X,
    y: shot.y !== undefined ? shot.y : HACK_Y,
    vx: Math.cos(rad) * speed,
    vy: Math.sin(rad) * speed,
    spin: shot.spin || 0,
    angle: 0,
    slideTime: 0,
    isProtectedGuard: false,
    alive: true,
    swept: false,
  };
}

function isStoneOutOfBounds(stone) {
  if (!stone.alive) return true;
  if (stone.y - STONE_RADIUS <= RINK_TOP) return true;
  if (stone.y + STONE_RADIUS >= RINK_BOTTOM) return true;
  if (stone.x - STONE_RADIUS > BACK_X) return true;
  if (stone.x + STONE_RADIUS < RINK_LEFT) return true;
  return false;
}

function isStoppedBeforeHog(stone) {
  return stone.x < HOG_X;
}

function stepPhysics(stones, dt, options) {
  const opts = options || {};
  const frictionMult = opts.frictionMult !== undefined ? opts.frictionMult : 1.0;
  const curlMult = opts.curlMult !== undefined ? opts.curlMult : 1.0;
  const sweepingId = opts.sweepingId || null;
  const isSweeping = Boolean(opts.isSweeping);
  const events = opts.events || null;

  for (let i = 0; i < stones.length; i++) {
    const s = stones[i];
    if (!s.alive) continue;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed <= 0) continue;

    s.slideTime += dt;
    if (s.slideTime >= MAX_SLIDE_TIME || speed < STOP_SPEED) {
      s.vx = 0;
      s.vy = 0;
      s.spin = 0;
      continue;
    }

    const activeSweep = isSweeping && (sweepingId === null || sweepingId === s.id);
    const a = BASE_FRICTION * frictionMult * (activeSweep ? SWEEP_FRICTION_MULT : 1.0);
    const newSpeed = Math.max(0, speed - a * dt);

    if (newSpeed < STOP_SPEED) {
      s.vx = 0;
      s.vy = 0;
      s.spin = 0;
      continue;
    }

    const cMult = curlMult * (activeSweep ? SWEEP_CURL_MULT : 1.0);
    const dTheta = s.spin * CURL_RATE * cMult * dt / Math.max(speed, CURL_MIN_SPEED);
    const cosT = Math.cos(dTheta);
    const sinT = Math.sin(dTheta);
    const rx = s.vx * cosT - s.vy * sinT;
    const ry = s.vx * sinT + s.vy * cosT;
    const rLen = Math.hypot(rx, ry) || 1;

    s.vx = (rx / rLen) * newSpeed;
    s.vy = (ry / rLen) * newSpeed;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * 4.5 * dt * Math.min(1, newSpeed / 120);
    s.swept = activeSweep;

    if (isStoneOutOfBounds(s)) {
      s.alive = false;
      s.vx = 0;
      s.vy = 0;
      s.spin = 0;
      if (events) {
        events.push({ type: 'out', stoneId: s.id, team: s.team, x: s.x, y: s.y });
      }
    }
  }

  const minDist = STONE_RADIUS * 2;
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (!a.alive) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (!b.alive) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist >= minDist) continue;

      const nx = dist > 1e-6 ? dx / dist : 1;
      const ny = dist > 1e-6 ? dy / dist : 0;
      const overlap = minDist - dist;

      a.x -= nx * (overlap * 0.5 + 0.01);
      a.y -= ny * (overlap * 0.5 + 0.01);
      b.x += nx * (overlap * 0.5 + 0.01);
      b.y += ny * (overlap * 0.5 + 0.01);

      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const relNormal = rvx * nx + rvy * ny;

      if (relNormal < 0) {
        const impulse = -(1 + RESTITUTION) * relNormal * 0.5;
        a.vx -= impulse * nx;
        a.vy -= impulse * ny;
        b.vx += impulse * nx;
        b.vy += impulse * ny;
        a.spin = 0;
        b.spin = 0;

        if (events) {
          events.push({
            type: 'hit',
            x: (a.x + b.x) * 0.5,
            y: (a.y + b.y) * 0.5,
            nx,
            ny,
            impactSpeed: -relNormal,
            aId: a.id,
            bId: b.id,
            aTeam: a.team,
            bTeam: b.team,
          });
        }
      }
    }
  }
}

function anyStoneMoving(stones) {
  for (let i = 0; i < stones.length; i++) {
    const s = stones[i];
    if (s.alive && (Math.abs(s.vx) > 0 || Math.abs(s.vy) > 0)) return true;
  }
  return false;
}

function removeShortAndOutStones(stones) {
  const removed = [];
  const kept = [];
  for (let i = 0; i < stones.length; i++) {
    const s = stones[i];
    if (!s.alive || isStoneOutOfBounds(s) || isStoppedBeforeHog(s)) {
      removed.push(s);
    } else {
      kept.push(s);
    }
  }
  return { kept, removed };
}

function simulateShot(stones, shot, iceCondition) {
  const cond = iceCondition || ICE_CONDITIONS.NORMAL;
  const sim = cloneStones(stones);
  const thrown = createThrownStone(shot, '__sim_thrown__');
  sim.push(thrown);

  const path = [{ x: thrown.x, y: thrown.y }];
  const events = [];
  let firstContact = null;
  let stepCount = 0;
  const maxSteps = Math.ceil((MAX_SLIDE_TIME + 2) / PHYS_DT);

  while (anyStoneMoving(sim) && stepCount < maxSteps) {
    const prevHits = events.length;
    stepPhysics(sim, PHYS_DT, {
      frictionMult: cond.frictionMult,
      curlMult: cond.curlMult,
      sweepingId: thrown.id,
      isSweeping: Boolean(shot.sweep),
      events,
    });
    stepCount++;
    if (stepCount % 6 === 0 && thrown.alive) {
      path.push({ x: thrown.x, y: thrown.y });
    }
    if (!firstContact && events.length > prevHits) {
      for (let k = prevHits; k < events.length; k++) {
        if (events[k].type === 'hit') {
          const ev = events[k];
          const hitStone = sim.find((s) => s.id === (ev.aId === thrown.id ? ev.bId : ev.aId));
          firstContact = {
            x: ev.x,
            y: ev.y,
            shooterVx: thrown.vx,
            shooterVy: thrown.vy,
            targetVx: hitStone ? hitStone.vx : 0,
            targetVy: hitStone ? hitStone.vy : 0,
          };
          break;
        }
      }
    }
  }

  if (thrown.alive) {
    path.push({ x: thrown.x, y: thrown.y });
  }

  const { kept, removed } = removeShortAndOutStones(sim);
  return {
    stones: kept,
    removed,
    thrownEnd: { x: thrown.x, y: thrown.y, alive: thrown.alive && !isStoppedBeforeHog(thrown) },
    path,
    firstContact,
    events,
  };
}
