// Canvas renderer for curling stones, sweep marks, aim prediction, impacts, and red seal popups.

function drawStone(ctx, stone, alpha) {
  if (!stone.alive) return;
  ctx.save();
  if (alpha !== undefined) ctx.globalAlpha = alpha;
  ctx.translate(stone.x, stone.y);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.arc(3, 5, STONE_RADIUS, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = COLORS.granite;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, STONE_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = COLORS.graniteBand;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, STONE_RADIUS - 4.5, 0, Math.PI * 2);
  ctx.stroke();

  const isRed = stone.team === 'red';
  ctx.fillStyle = isRed ? COLORS.redTeam : COLORS.goldTeam;
  ctx.beginPath();
  ctx.arc(0, 0, STONE_RADIUS - 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.rotate(stone.angle || 0);
  ctx.strokeStyle = isRed ? COLORS.redDark : COLORS.goldDark;
  ctx.lineWidth = 1.6;
  if (isRed) {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      const hx = Math.cos(a) * 11;
      const hy = Math.sin(a) * 11;
      if (k === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeRect(-4, -4, 8, 8);
  }

  ctx.fillStyle = isRed ? COLORS.redHandle : COLORS.goldHandle;
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-10, -3.5, 20, 7, 3.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(5, 0, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.beginPath();
  ctx.ellipse(-7, -9, 7, 4, -0.5, 0, Math.PI * 2);
  ctx.fill();

  if (stone.isProtectedGuard) {
    ctx.strokeStyle = '#1F7A8C';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, STONE_RADIUS + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

function drawSweepMarks(ctx, sweepMarks) {
  for (let i = 0; i < sweepMarks.length; i++) {
    const m = sweepMarks[i];
    const lifeRatio = Math.max(0, m.life / m.maxLife);
    ctx.save();
    ctx.globalAlpha = 0.78 * lifeRatio;
    ctx.strokeStyle = COLORS.sweepBlue;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(m.x - 14, m.y - 22);
    ctx.lineTo(m.x + 10, m.y - 8);
    ctx.lineTo(m.x - 12, m.y + 8);
    ctx.lineTo(m.x + 14, m.y + 22);
    ctx.stroke();

    if (m.sparkle) {
      ctx.fillStyle = '#1D4ED8';
      ctx.beginPath();
      ctx.arc(m.x + 16, m.y - 14, 3.2, 0, Math.PI * 2);
      ctx.arc(m.x - 10, m.y + 16, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawPredictionLine(ctx, simResult, team) {
  if (!simResult || !simResult.path || simResult.path.length < 2) return;
  const path = simResult.path;

  ctx.save();
  ctx.strokeStyle = team === 'red' ? 'rgba(224, 49, 49, 0.82)' : 'rgba(217, 164, 65, 0.85)';
  ctx.lineWidth = 5;
  ctx.setLineDash([12, 9]);
  ctx.beginPath();
  ctx.moveTo(path[0].x, path[0].y);
  for (let i = 1; i < path.length; i++) {
    ctx.lineTo(path[i].x, path[i].y);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  const endPt = simResult.thrownEnd;
  if (endPt && endPt.x >= RINK_LEFT && endPt.x <= RINK_RIGHT) {
    ctx.strokeStyle = team === 'red' ? 'rgba(224, 49, 49, 0.72)' : 'rgba(242, 183, 5, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(endPt.x, endPt.y, STONE_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = team === 'red' ? 'rgba(224, 49, 49, 0.14)' : 'rgba(242, 183, 5, 0.16)';
    ctx.fill();
  }

  if (simResult.firstContact) {
    const fc = simResult.firstContact;
    ctx.strokeStyle = '#C92A2A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(fc.x, fc.y, STONE_RADIUS * 0.65, 0, Math.PI * 2);
    ctx.stroke();
    drawBounceArrow(ctx, fc.x, fc.y, fc.targetVx, fc.targetVy, '#D97706');
    drawBounceArrow(ctx, fc.x, fc.y, fc.shooterVx, fc.shooterVy, '#2563C9');
  }
  ctx.restore();
}

function drawBounceArrow(ctx, x, y, vx, vy, color) {
  const spd = Math.hypot(vx, vy);
  if (spd < 5) return;
  const len = Math.min(55, Math.max(24, spd * 0.1));
  const ux = vx / spd;
  const uy = vy / spd;
  const ex = x + ux * len;
  const ey = y + uy * len;

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  const angle = Math.atan2(uy, ux);
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(ex - Math.cos(angle - 0.5) * 9, ey - Math.sin(angle - 0.5) * 9);
  ctx.lineTo(ex - Math.cos(angle + 0.5) * 9, ey - Math.sin(angle + 0.5) * 9);
  ctx.closePath();
  ctx.fill();
}

function drawEffects(ctx, effects) {
  for (let i = 0; i < effects.length; i++) {
    const ef = effects[i];
    const t = Math.max(0, ef.life / ef.maxLife);
    ctx.save();
    if (ef.type === 'ring') {
      ctx.globalAlpha = t * 0.85;
      ctx.strokeStyle = ef.color || '#2563C9';
      ctx.lineWidth = 4 * t + 1;
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, ef.radius + (1 - t) * 52, 0, Math.PI * 2);
      ctx.stroke();
    } else if (ef.type === 'particle') {
      ctx.globalAlpha = t;
      ctx.fillStyle = ef.color;
      ctx.translate(ef.x, ef.y);
      ctx.rotate(ef.rot || 0);
      ctx.fillRect(-ef.size * 0.5, -ef.size * 0.5, ef.size, ef.size * 0.7);
    } else if (ef.type === 'ghost') {
      ctx.globalAlpha = ef.alpha !== undefined ? ef.alpha : t * 0.45;
      ctx.fillStyle = ef.color;
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, STONE_RADIUS * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (ef.type === 'speedLine') {
      ctx.globalAlpha = ef.alpha !== undefined ? ef.alpha : 0.85;
      ctx.strokeStyle = ef.color || '#FFFFFF';
      ctx.lineWidth = ef.width || 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ef.x1, ef.y1);
      ctx.lineTo(ef.x2, ef.y2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawStampPopups(ctx, stamps) {
  for (let i = 0; i < stamps.length; i++) {
    const st = stamps[i];
    const alpha = Math.min(1, st.life / 0.25);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(st.x, st.y);
    ctx.rotate(st.tilt || -0.06);

    const fontSize = st.size || 48;
    ctx.font = `900 ${fontSize}px ${FONT_STACK}`;
    const textW = ctx.measureText(st.text).width;
    const padX = 22;
    const padY = 12;
    const boxW = textW + padX * 2;
    const boxH = fontSize + padY * 2;

    ctx.fillStyle = 'rgba(255, 248, 240, 0.92)';
    ctx.strokeStyle = COLORS.stampRed;
    ctx.lineWidth = 5;
    ctx.fillRect(-boxW * 0.5, -boxH * 0.5, boxW, boxH);
    ctx.strokeRect(-boxW * 0.5, -boxH * 0.5, boxW, boxH);

    ctx.fillStyle = COLORS.stampRed;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.text, 0, 2);
    ctx.restore();
  }
}

function drawSkipCallTarget(ctx, skipCall, timeSec) {
  if (!skipCall) return;
  const tx = Math.max(RINK_LEFT + 35, Math.min(RINK_RIGHT - 35, skipCall.targetX));
  const ty = Math.max(RINK_TOP + 35, Math.min(RINK_BOTTOM - 35, skipCall.targetY));
  const pulse = 1 + 0.12 * Math.sin(timeSec * 5);

  ctx.save();
  ctx.strokeStyle = 'rgba(217, 164, 65, 0.85)';
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.arc(tx, ty, (STONE_RADIUS + 8) * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const badgeText = `CALL: ${skipCall.callType}`;
  ctx.font = `bold 20px ${FONT_STACK}`;
  const bw = ctx.measureText(badgeText).width + 20;
  const bx = Math.max(RINK_LEFT + 10, Math.min(RINK_RIGHT - bw - 10, tx - bw * 0.5));
  const by = Math.max(RINK_TOP + 8, ty - STONE_RADIUS - 42);

  ctx.fillStyle = 'rgba(23, 31, 69, 0.88)';
  ctx.strokeStyle = '#FFC857';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, 28, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFE8B3';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, bx + bw * 0.5, by + 14);
  ctx.restore();
}

function drawSpeechBubble(ctx, bubble) {
  if (!bubble || !bubble.text) return;
  ctx.save();
  ctx.font = `bold 22px ${FONT_STACK}`;
  const w = ctx.measureText(bubble.text).width + 32;
  const h = 44;
  const x = Math.max(RINK_LEFT + 16, Math.min(RINK_RIGHT - w - 16, bubble.x - w * 0.5));
  const y = Math.max(RINK_TOP + 12, bubble.y - 72);

  ctx.fillStyle = '#FFFBEB';
  ctx.strokeStyle = '#3A2314';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1E293B';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(bubble.text, x + w * 0.5, y + h * 0.5);
  ctx.restore();
}

function drawBambooBrush(ctx, stone, timeSec) {
  if (!stone || !stone.alive) return;
  const wiggle = Math.sin(timeSec * 28) * 10;
  const bx = stone.x + 38;
  const by = stone.y + wiggle;

  ctx.save();
  ctx.translate(bx, by);

  ctx.fillStyle = '#E09F3E';
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -24);
  ctx.lineTo(10, -28);
  ctx.lineTo(14, 28);
  ctx.lineTo(-6, 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 1.5;
  for (let b = -18; b <= 18; b += 7) {
    ctx.beginPath();
    ctx.moveTo(-4, b);
    ctx.lineTo(11, b * 1.15);
    ctx.stroke();
  }

  ctx.strokeStyle = '#8B5A2B';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.lineTo(48, -58);
  ctx.stroke();

  ctx.strokeStyle = '#D9A441';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(22, -24);
  ctx.lineTo(27, -31);
  ctx.stroke();
  ctx.restore();
}

function drawMeasurementLines(ctx, scoringResult) {
  if (!scoringResult || !scoringResult.scoringStones || scoringResult.scoringStones.length === 0) return;
  const list = scoringResult.scoringStones;
  ctx.save();
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    const s = item.stone;
    ctx.strokeStyle = s.team === 'red' ? '#C92A2A' : '#D97706';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(HOUSE_X, HOUSE_Y);
    ctx.lineTo(s.x, s.y);
    ctx.stroke();
    ctx.setLineDash([]);

    const mx = (HOUSE_X + s.x) * 0.5;
    const my = (HOUSE_Y + s.y) * 0.5;
    ctx.fillStyle = '#171F45';
    ctx.strokeStyle = '#FFE8B3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mx, my, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold 20px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), mx, my + 1);
  }
  ctx.restore();
}

function renderStonesLayer(ctx, state) {
  drawSweepMarks(ctx, state.sweepMarks || []);
  if (state.prediction && (state.phase === 'AIMING' || state.phase === 'AI_AIMING')) {
    drawPredictionLine(ctx, state.prediction, state.currentTeam);
  }
  const stones = state.stones || [];
  for (let i = 0; i < stones.length; i++) {
    drawStone(ctx, stones[i]);
  }
  if (state.skipCall && state.phase === 'AIMING' && state.currentTeam === 'red') {
    drawSkipCallTarget(ctx, state.skipCall, state.timeSec || 0);
  }
  if (state.isSweeping && state.activeStoneId) {
    const active = stones.find((s) => s.id === state.activeStoneId);
    if (active) drawBambooBrush(ctx, active, state.timeSec || 0);
  }
  if (state.measurementResult) {
    drawMeasurementLines(ctx, state.measurementResult);
  }
  drawEffects(ctx, state.effects || []);
  if (state.aiBubble) {
    drawSpeechBubble(ctx, state.aiBubble);
  }
  drawStampPopups(ctx, state.stamps || []);
}
