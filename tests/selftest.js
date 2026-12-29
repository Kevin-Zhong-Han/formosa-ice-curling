// Automated verification suite for physics, rules, AI matches, offline compliance, and assets.

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');

const rootDir = path.resolve(__dirname, '..');
const gameDir = path.join(rootDir, 'game');

function loadHeadlessGameContext() {
  const ctx = vm.createContext({ Math, console, Infinity, NaN });
  for (const file of ['config.js', 'physics.js', 'rules.js', 'ai.js']) {
    const code = fs.readFileSync(path.join(gameDir, 'js', file), 'utf8');
    vm.runInContext(code, ctx, { filename: file });
  }
  const exported = vm.runInContext(
    '({ HOUSE_X, HOUSE_Y, STONE_RADIUS, STONES_PER_TEAM, ICE_CONDITIONS })',
    ctx
  );
  Object.assign(ctx, exported);
  return ctx;
}

function testPhysics(ctx) {
  const r0 = ctx.simulateShot([], { team: 'red', angle: 0, power: 60, spin: 0 });
  assert(Math.abs(r0.thrownEnd.x - ctx.HOUSE_X) <= 20, `power 60 spin 0 x=${r0.thrownEnd.x} not near button`);
  assert(Math.abs(r0.thrownEnd.y - ctx.HOUSE_Y) <= 20, `power 60 spin 0 y=${r0.thrownEnd.y} not near button`);

  const rIn = ctx.simulateShot([], { team: 'red', angle: 0, power: 60, spin: 1 });
  const rOut = ctx.simulateShot([], { team: 'red', angle: 0, power: 60, spin: -1 });
  const dyIn = rIn.thrownEnd.y - ctx.HOUSE_Y;
  const dyOut = rOut.thrownEnd.y - ctx.HOUSE_Y;
  assert(Math.abs(dyIn) >= 60 && Math.abs(dyIn) <= 130, `spin +1 deflection ${dyIn} out of [60, 130]`);
  assert(Math.abs(dyOut) >= 60 && Math.abs(dyOut) <= 130, `spin -1 deflection ${dyOut} out of [60, 130]`);
  assert(dyIn * dyOut < 0, 'spin +1 and -1 must curl in opposite directions');
  console.log('[PASS] Physics curl & distance checks');
}

function testRules(ctx) {
  const board2Pts = [
    { id: 'r1', team: 'red', x: 1005, y: 415, alive: true },
    { id: 'r2', team: 'red', x: 1030, y: 415, alive: true },
    { id: 'g1', team: 'gold', x: 1070, y: 415, alive: true },
    { id: 'r_out', team: 'red', x: 750, y: 415, alive: true },
  ];
  const sc = ctx.scoreBoard(board2Pts);
  assert.equal(sc.winner, 'red');
  assert.equal(sc.points, 2, 'Expected 2 points for red, outside house not counted');

  assert.equal(ctx.nextHammerAfterEnd('red', null, 0), 'red', 'Blank end must keep hammer');
  assert.equal(ctx.nextHammerAfterEnd('red', 'red', 1), 'gold', 'Scoring team loses hammer');

  const guard = { id: 'g_guard', team: 'gold', x: 600, y: 415, alive: true, isProtectedGuard: true };
  const afterTakeout = [];
  const fgzRes = ctx.applyPostThrowRules([guard], afterTakeout, 2, 'red');
  assert.equal(fgzRes.fgzRestored, true, 'Knocking out protected guard on throw 3 must trigger FGZ restore');
  assert.equal(fgzRes.stones.length, 1, 'Snapshot must be restored');
  assert.equal(fgzRes.stones[0].id, 'g_guard');
  console.log('[PASS] Scoring, hammer, and FGZ rules checks');
}

function testEasyAiMatches(ctx) {
  let seed = 42;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let m = 0; m < 20; m++) {
    const match = ctx.createMatchState(m % 2 === 0 ? 'red' : 'gold');
    let guard = 0;
    while (match.phase !== 'MATCH_COMPLETE' && guard < 200) {
      guard++;
      const team = ctx.getThrowOrderTeam(match.hammer, match.throwIndex);
      const plan = ctx.chooseBestShot(match.stones, team, match, ctx.ICE_CONDITIONS.NORMAL, 'easy', rng);
      const sim = ctx.simulateShot(match.stones, plan.shot, ctx.ICE_CONDITIONS.NORMAL);

      for (const s of sim.stones) {
        assert(!Number.isNaN(s.x) && !Number.isNaN(s.y), 'NaN detected in stone position');
      }
      for (let i = 0; i < sim.stones.length; i++) {
        for (let j = i + 1; j < sim.stones.length; j++) {
          const d = Math.hypot(sim.stones[i].x - sim.stones[j].x, sim.stones[i].y - sim.stones[j].y);
          assert(d >= ctx.STONE_RADIUS * 2 - 0.5, `Overlapping stones after stop: dist=${d}`);
        }
      }

      const post = ctx.applyPostThrowRules(match.stones, sim.stones, match.throwIndex, team);
      match.stones = post.stones;
      match.throwIndex += 1;
      if (match.throwIndex >= ctx.STONES_PER_TEAM * 2) {
        ctx.advanceMatchAfterEnd(match);
      }
    }
    assert.equal(match.phase, 'MATCH_COMPLETE', `Match ${m + 1} did not complete`);
    assert(match.winner === 'red' || match.winner === 'gold', 'Match must have a winner');
  }
  console.log('[PASS] 20 Easy AI matches completed without NaN or overlap');
}

function testOfflineCompliance() {
  const forbidden = ['http://', 'https://', 'import ', 'type="module"', 'fetch('];
  function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (/\.(html|js|css)$/i.test(ent.name)) {
        const text = fs.readFileSync(full, 'utf8');
        for (const pat of forbidden) {
          assert(!text.includes(pat), `Forbidden pattern ${pat} found in ${full}`);
        }
      }
    }
  }
  walk(gameDir);
  console.log('[PASS] Offline compliance (no network/module patterns in game/)');
}

function verifyVendorAndMain() {
  const vendorBytes = fs.readFileSync(path.join(rootDir, 'vendor', 'makefun-game.ts'));
  const sha = crypto.createHash('sha256').update(vendorBytes).digest('hex');
  console.log(`[INFO] vendor/makefun-game.ts SHA-256: ${sha}`);

  const shotsDir = path.join(rootDir, 'screenshots');
  if (fs.existsSync(shotsDir)) {
    const files = fs.readdirSync(shotsDir).filter((f) => /\.jpe?g$/i.test(f));
    for (const f of files) {
      const sz = fs.statSync(path.join(shotsDir, f)).size;
      assert(sz <= 262144, `Screenshot ${f} is ${sz} bytes (> 262144)`);
    }
    console.log(`[PASS] Screenshots size check (${files.length} files <= 262144 bytes)`);
  }

  const tmpOut = path.join(rootDir, '.tmp_out');
  fs.mkdirSync(tmpOut, { recursive: true });
  try {
    execFileSync('node', ['main.ts'], {
      cwd: rootDir,
      env: { ...process.env, MAKEFUN_OUTPUT_DIR: tmpOut },
      stdio: 'pipe',
    });
    console.log('[PASS] node main.ts executed cleanly');
  } finally {
    fs.rmSync(tmpOut, { recursive: true, force: true });
  }
}

const ctx = loadHeadlessGameContext();
testPhysics(ctx);
testRules(ctx);
testEasyAiMatches(ctx);
testOfflineCompliance();
verifyVendorAndMain();
console.log('ALL SELFTESTS PASSED');
