// Canvas renderer for the top scoreboard HUD, sky lanterns, bottom control bar, and corner start panel.

function drawGoldMallet(ctx, x, y, scale) {
  const s = scale || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(-0.45);
  ctx.fillStyle = '#B47B38';
  ctx.fillRect(-1.5, 0, 3, 12);
  ctx.fillStyle = '#F2C14E';
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-8, -5, 16, 7, 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawScoreboard(ctx, state) {
  const bx = 320;
  const by = 10;
  const bw = 555;
  const bh = 100;

  ctx.fillStyle = 'rgba(16, 22, 51, 0.9)';
  ctx.strokeStyle = '#3C4B7A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 8);
  ctx.fill();
  ctx.stroke();

  const cols = [
    { label: '1', x: bx + 168, w: 46 },
    { label: '2', x: bx + 214, w: 46 },
    { label: '3', x: bx + 260, w: 46 },
    { label: '4', x: bx + 306, w: 46 },
  ];

  ctx.fillStyle = COLORS.textMuted;
  ctx.font = `bold 20px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let c = 0; c < cols.length; c++) {
    ctx.fillText(cols[c].label, cols[c].x + cols[c].w * 0.5, by + 16);
  }
  ctx.fillText('TOT', bx + 455, by + 16);

  const redRowY = by + 46;
  const goldRowY = by + 80;

  ctx.textAlign = 'left';
  ctx.font = `bold 20px ${FONT_STACK}`;
  ctx.fillStyle = COLORS.redTeam;
  ctx.fillText('RED · YOU', bx + 14, redRowY);
  ctx.fillStyle = COLORS.goldTeam;
  ctx.fillText('GOLD · 阿公 AI', bx + 14, goldRowY);

  ctx.textAlign = 'center';
  const ends = state.endScores || [];
  const hammers = state.endHammers || [];
  for (let e = 0; e < TOTAL_ENDS; e++) {
    const cx = cols[e].x + cols[e].w * 0.5;
    const sc = ends[e];
    const hTeam = hammers[e];
    ctx.font = `bold 24px ${FONT_STACK}`;
    ctx.fillStyle = COLORS.textLight;
    ctx.fillText(sc ? String(sc.red) : '-', cx, redRowY);
    ctx.fillText(sc ? String(sc.gold) : '-', cx, goldRowY);

    if (hTeam === 'red') {
      drawGoldMallet(ctx, cx + 16, redRowY - 8, 0.72);
    } else if (hTeam === 'gold') {
      drawGoldMallet(ctx, cx + 16, goldRowY - 8, 0.72);
    }
  }

  ctx.font = `900 64px ${FONT_STACK}`;
  ctx.fillStyle = COLORS.redTeam;
  ctx.fillText(String(state.redScore || 0), bx + 412, by + 64);
  ctx.fillStyle = COLORS.textMuted;
  ctx.font = `bold 36px ${FONT_STACK}`;
  ctx.fillText(':', bx + 452, by + 62);
  ctx.font = `900 64px ${FONT_STACK}`;
  ctx.fillStyle = COLORS.goldTeam;
  ctx.fillText(String(state.goldScore || 0), bx + 494, by + 64);
}

function drawSkyLanterns(ctx, lanterns) {
  for (let i = 0; i < lanterns.length; i++) {
    const ln = lanterns[i];
    const lx = 38 + i * 32;
    const ly = 96;
    ctx.save();
    ctx.translate(lx, ly);

    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 16);
    const isRed = ln.team === 'red';
    glow.addColorStop(0, isRed ? 'rgba(232, 64, 42, 0.45)' : 'rgba(242, 183, 5, 0.45)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isRed ? '#E8402A' : '#F2B705';
    ctx.beginPath();
    ctx.moveTo(-7, -8);
    ctx.lineTo(7, -8);
    ctx.lineTo(5, 6);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFE8B3';
    ctx.beginPath();
    ctx.arc(0, 4, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FFC857';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(0, 13);
    ctx.stroke();
    ctx.restore();
  }
}

function drawTopHud(ctx, state) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = COLORS.textWarm;
  ctx.font = `900 32px ${FONT_STACK}`;
  ctx.fillText('FORMOSA ICE', 28, 12);

  ctx.fillStyle = COLORS.lanternGold;
  ctx.font = `bold 24px ${FONT_STACK}`;
  ctx.fillText('夜市冰壺', 30, 50);

  drawSkyLanterns(ctx, state.skyLanterns || []);
  drawScoreboard(ctx, state);

  const rx = 890;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = COLORS.textLight;
  ctx.font = `900 30px ${FONT_STACK}`;
  const endNum = Math.min(state.end || 1, TOTAL_ENDS);
  let endText = state.end > TOTAL_ENDS ? 'EXTRA END' : (state.end === TOTAL_ENDS ? 'FINAL END' : `END ${endNum}/${TOTAL_ENDS}`);
  if (state.isLastStone) endText = 'LAST STONE';
  if (state.phase === 'MATCH_COMPLETE') endText = 'MATCH END';
  else if (state.endLabelOverride) endText = state.endLabelOverride;
  ctx.fillText(endText, rx, 14);

  if (state.phase !== 'MATCH_COMPLETE') {
    drawGoldMallet(ctx, rx + 195, 29, 1.15);
    ctx.font = `bold 22px ${FONT_STACK}`;
    ctx.fillStyle = state.hammer === 'red' ? COLORS.redTeam : COLORS.goldTeam;
    ctx.fillText(state.hammer === 'red' ? 'RED' : 'GOLD', rx + 214, 18);
  }

  const redRem = state.redRemaining !== undefined ? state.redRemaining : 5;
  const goldRem = state.goldRemaining !== undefined ? state.goldRemaining : 5;
  drawRemainingStones(ctx, rx, 56, 'red', redRem);
  drawRemainingStones(ctx, rx, 86, 'gold', goldRem);

  const cond = state.iceCondition || ICE_CONDITIONS.NORMAL;
  ctx.fillStyle = '#B91C1C';
  ctx.fillRect(rx + 178, 52, 206, 28);
  ctx.strokeStyle = '#FFE8B3';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(rx + 178, 52, 206, 28);
  ctx.fillStyle = '#FFFBEB';
  ctx.font = `bold 19px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`ICE: ${cond.id} ${cond.zh}`, rx + 281, 66);

  if (state.holdingText) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FBBF24';
    ctx.font = `bold 20px ${FONT_STACK}`;
    ctx.fillText(state.holdingText, rx + 178, 86);
  }
}

function drawRemainingStones(ctx, x, y, team, count) {
  ctx.fillStyle = team === 'red' ? COLORS.redTeam : COLORS.goldTeam;
  ctx.font = `bold 20px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(team === 'red' ? 'RED' : 'GOLD', x, y + 10);

  for (let i = 0; i < STONES_PER_TEAM; i++) {
    const sx = x + 70 + i * 22;
    const sy = y + 10;
    ctx.beginPath();
    ctx.arc(sx, sy, 8, 0, Math.PI * 2);
    if (i < count) {
      ctx.fillStyle = team === 'red' ? COLORS.redTeam : COLORS.goldTeam;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }
}

function getControlLayout() {
  return {
    inBtn: { x: 24, y: 692, w: 96, h: 46 },
    outBtn: { x: 128, y: 692, w: 96, h: 46 },
    guardBtn: { x: 244, y: 692, w: 108, h: 46 },
    drawBtn: { x: 360, y: 692, w: 108, h: 46 },
    takeoutBtn: { x: 476, y: 692, w: 124, h: 46 },
    powerBar: { x: 626, y: 702, w: 320, h: 28 },
    sweepBar: { x: 974, y: 702, w: 282, h: 28 },
    playBtn: { x: 48, y: 558, w: 268, h: 72 },
    diffEasyBtn: { x: 48, y: 424, w: 268, h: 38 },
    diffNormalBtn: { x: 48, y: 468, w: 268, h: 38 },
    diffHardBtn: { x: 48, y: 512, w: 268, h: 38 },
    playAgainBtn: { x: 140, y: 465, w: 260, h: 66 },
    jiaobeiBtn: { x: 140, y: 465, w: 260, h: 66 },
  };
}

function drawButton(ctx, rect, label, active, accentColor) {
  ctx.fillStyle = active ? (accentColor || '#D97706') : '#382214';
  ctx.strokeStyle = active ? '#FFE8B3' : '#7E5132';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = active ? '#FFFFFF' : '#CBD5E1';
  ctx.font = `bold 21px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w * 0.5, rect.y + rect.h * 0.5);
}

function drawBottomPanel(ctx, state) {
  const lay = getControlLayout();
  ctx.fillStyle = COLORS.panelBg;
  ctx.fillRect(0, 676, CANVAS_W, 124);
  ctx.strokeStyle = COLORS.woodLight;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 676);
  ctx.lineTo(CANVAS_W, 676);
  ctx.stroke();

  drawButton(ctx, lay.inBtn, 'IN ↻', state.spin === 1, '#C93B3B');
  drawButton(ctx, lay.outBtn, 'OUT ↺', state.spin === -1, '#1F7A8C');

  drawButton(ctx, lay.guardBtn, 'GUARD', state.callType === 'GUARD', '#2563C9');
  drawButton(ctx, lay.drawBtn, 'DRAW', state.callType === 'DRAW', '#1F7A8C');
  drawButton(ctx, lay.takeoutBtn, 'TAKEOUT', state.callType === 'TAKEOUT', '#C92A2A');

  const pb = lay.powerBar;
  ctx.fillStyle = '#111827';
  ctx.fillRect(pb.x, pb.y, pb.w, pb.h);
  const pRatio = Math.max(0, Math.min(1, (state.power || 0) / 100));
  const pGrad = ctx.createLinearGradient(pb.x, 0, pb.x + pb.w, 0);
  pGrad.addColorStop(0, '#38BDF8');
  pGrad.addColorStop(0.6, '#34D399');
  pGrad.addColorStop(1, '#F87171');
  ctx.fillStyle = pGrad;
  ctx.fillRect(pb.x, pb.y, pb.w * pRatio, pb.h);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2;
  ctx.strokeRect(pb.x, pb.y, pb.w, pb.h);

  const ticks = [
    { pos: 0.25, label: 'GUARD' },
    { pos: 0.6, label: 'DRAW' },
    { pos: 0.88, label: 'TAKEOUT' },
  ];
  ctx.fillStyle = '#E2E8F0';
  ctx.font = `bold 20px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  for (let i = 0; i < ticks.length; i++) {
    const tx = pb.x + pb.w * ticks[i].pos;
    ctx.beginPath();
    ctx.moveTo(tx, pb.y);
    ctx.lineTo(tx, pb.y + pb.h);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.stroke();
    ctx.fillText(ticks[i].label, tx, pb.y - 2);
  }

  if (state.phase === 'AIMING') {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold 20px ${FONT_STACK}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`POWER ${Math.round(state.power || 0)}%`, pb.x + pb.w - 8, pb.y + pb.h * 0.5 + 1);
  }

  const sb = lay.sweepBar;
  ctx.fillStyle = '#111827';
  ctx.fillRect(sb.x, sb.y, sb.w, sb.h);
  const sRatio = Math.max(0, Math.min(1, (state.sweepEnergy !== undefined ? state.sweepEnergy : 100) / SWEEP_MAX_ENERGY));
  ctx.fillStyle = state.isSweeping ? '#60A5FA' : '#2563C9';
  ctx.fillRect(sb.x, sb.y, sb.w * sRatio, sb.h);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2;
  ctx.strokeRect(sb.x, sb.y, sb.w, sb.h);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = `bold 20px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('SWEEP ENERGY', sb.x + sb.w * 0.5, sb.y - 2);

  ctx.fillStyle = COLORS.textWarm;
  ctx.font = `20px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const hint = state.hintText || 'Move cursor to aim · Click/Enter throw · Hold Space/Mouse sweep · Q/E spin · W/S power';
  ctx.fillText(hint, 24, 772);
}

function drawCornerStartPanel(ctx, state) {
  const lay = getControlLayout();
  ctx.save();
  ctx.fillStyle = 'rgba(23, 31, 69, 0.93)';
  ctx.strokeStyle = '#FFC857';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(36, 384, 292, 260, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFE8B3';
  ctx.font = `bold 20px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CHOOSE OPPONENT', 182, 404);

  const diff = (state && state.difficulty) || 'normal';
  drawButton(ctx, lay.diffEasyBtn, 'Easy · A-Mei', diff === 'easy', '#1F7A8C');
  drawButton(ctx, lay.diffNormalBtn, 'Normal · Boss Lin', diff === 'normal', '#D97706');
  drawButton(ctx, lay.diffHardBtn, 'Hard · Grandpa', diff === 'hard', '#9E1C1C');

  const r = lay.playBtn;
  ctx.fillStyle = '#E8402A';
  ctx.strokeStyle = '#FFE8B3';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 32px ${FONT_STACK}`;
  ctx.fillText('PLAY 擲壺', r.x + r.w * 0.5, r.y + r.h * 0.5 + 1);
  ctx.restore();
}

function drawLeftIcePanel(ctx, title, subtitle, btnRect, btnLabel, hasWinSeal) {
  ctx.save();
  ctx.fillStyle = 'rgba(23, 31, 69, 0.94)';
  ctx.strokeStyle = '#FFC857';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(70, 240, 400, 310, 16);
  ctx.fill();
  ctx.stroke();

  if (hasWinSeal) {
    ctx.save();
    ctx.translate(418, 290);
    ctx.rotate(-0.14);
    ctx.fillStyle = 'rgba(255, 248, 240, 0.95)';
    ctx.strokeStyle = '#C92A2A';
    ctx.lineWidth = 4;
    ctx.fillRect(-26, -26, 52, 52);
    ctx.strokeRect(-26, -26, 52, 52);
    ctx.fillStyle = '#C92A2A';
    ctx.font = `900 34px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('勝', 0, 2);
    ctx.restore();
  }

  ctx.fillStyle = '#FFE8B3';
  ctx.font = `900 36px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 250, 305);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = `bold 24px ${FONT_STACK}`;
  ctx.fillText(subtitle, 270, 370);

  if (btnRect && btnLabel) {
    ctx.fillStyle = '#E8402A';
    ctx.strokeStyle = '#FFC857';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(btnRect.x, btnRect.y, btnRect.w, btnRect.h, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 26px ${FONT_STACK}`;
    ctx.fillText(btnLabel, btnRect.x + btnRect.w * 0.5, btnRect.y + btnRect.h * 0.5 + 1);
  }
  ctx.restore();
}

function renderHud(ctx, state) {
  drawTopHud(ctx, state);
  drawBottomPanel(ctx, state);
  if (state.showStartPanel) {
    drawCornerStartPanel(ctx, state);
  } else if (state.phase === 'JIAOBEI' && state.jiaobeiResult) {
    const lay = getControlLayout();
    const jr = state.jiaobeiResult;
    drawLeftIcePanel(
      ctx,
      'JIAOBEI 擲筊',
      jr.label,
      jr.result === 'xiao' ? lay.jiaobeiBtn : null,
      jr.result === 'xiao' ? 'TOSS AGAIN' : null
    );
  } else if (state.phase === 'END_SCORING' && state.endBanner) {
    drawLeftIcePanel(ctx, state.endBanner.title, state.endBanner.sub, null, null);
  } else if (state.phase === 'MATCH_COMPLETE') {
    const lay = getControlLayout();
    const winTitle = state.redScore > state.goldScore
      ? `RED WINS ${state.redScore}–${state.goldScore}`
      : `GOLD WINS ${state.goldScore}–${state.redScore}`;
    drawLeftIcePanel(ctx, winTitle, 'Night-Market Match Complete', lay.playAgainBtn, 'PLAY AGAIN', true);
  }
}
