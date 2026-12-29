// Canvas renderer for the night sky, night-market stalls, lanterns, ice sheet, house, and wooden borders.

function drawNightSky(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, STALL_BOTTOM);
  grad.addColorStop(0, COLORS.nightDeep);
  grad.addColorStop(1, COLORS.nightBg);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, STALL_BOTTOM);

  ctx.fillStyle = 'rgba(255, 232, 179, 0.35)';
  const stars = [
    [95, 28], [210, 18], [340, 42], [490, 22], [650, 35],
    [780, 19], [920, 44], [1070, 25], [1195, 38], [1240, 16],
  ];
  for (let i = 0; i < stars.length; i++) {
    ctx.beginPath();
    ctx.arc(stars[i][0], stars[i][1], (i % 2) + 1, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawNightMarketStalls(ctx, timeSec) {
  const stalls = [
    { x: 40, w: 380, zh: '剉冰', en: 'SHAVED ICE', stripeA: '#E8402A', stripeB: '#FFF3E0' },
    { x: 450, w: 380, zh: '珍奶', en: 'BOBA TEA', stripeA: '#1F7A8C', stripeB: '#FFF3E0' },
    { x: 860, w: 380, zh: '雞排', en: 'FRIED CHICKEN', stripeA: '#D97706', stripeB: '#FFF3E0' },
  ];

  for (let i = 0; i < stalls.length; i++) {
    const st = stalls[i];
    ctx.fillStyle = '#2B1D16';
    ctx.fillRect(st.x, STALL_TOP, st.w, STALL_BOTTOM - STALL_TOP);

    const stripeW = 24;
    const count = Math.ceil(st.w / stripeW);
    for (let s = 0; s < count; s++) {
      const sx = st.x + s * stripeW;
      const sw = Math.min(stripeW, st.x + st.w - sx);
      ctx.fillStyle = s % 2 === 0 ? st.stripeA : st.stripeB;
      ctx.fillRect(sx, STALL_TOP, sw, 14);
      ctx.beginPath();
      ctx.arc(sx + sw * 0.5, STALL_TOP + 14, sw * 0.45, 0, Math.PI);
      ctx.fill();
    }

    ctx.fillStyle = '#3B1E0E';
    ctx.strokeStyle = '#FFC857';
    ctx.lineWidth = 2;
    const signX = st.x + st.w * 0.5 - 116;
    const signY = STALL_TOP + 22;
    ctx.fillRect(signX, signY, 232, 25);
    ctx.strokeRect(signX, signY, 232, 25);

    ctx.fillStyle = '#FFE8B3';
    ctx.font = `bold 20px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${st.zh} ${st.en}`, st.x + st.w * 0.5, signY + 13);
  }

  ctx.strokeStyle = '#2D1A10';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(RINK_LEFT, STALL_TOP + 3);
  for (let x = RINK_LEFT; x <= RINK_RIGHT; x += 60) {
    const sag = Math.sin(((x - RINK_LEFT) % 120) / 120 * Math.PI) * 4;
    ctx.lineTo(x, STALL_TOP + 3 + sag);
  }
  ctx.stroke();

  const lanternXs = [];
  for (let i = 0; i < 3; i++) {
    const sx = stalls[i].x;
    const sw = stalls[i].w;
    lanternXs.push(sx + 20, sx + 48, sx + sw - 48, sx + sw - 20);
  }
  for (let i = 0; i < lanternXs.length; i++) {
    const lx = lanternXs[i];
    const sway = Math.sin(timeSec * 1.8 + i * 0.7) * 1.4;
    const ly = STALL_TOP + 15 + (i % 2) * 2;

    ctx.save();
    ctx.translate(lx + sway, ly);
    ctx.fillStyle = COLORS.lanternRed;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = COLORS.lanternGold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.5, 12, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = COLORS.lanternGold;
    ctx.fillRect(-4.5, -13, 9, 2.5);
    ctx.fillRect(-4, 11, 8, 2.5);
    ctx.restore();
  }
}

function drawIceSheet(ctx, timeSec) {
  ctx.fillStyle = COLORS.woodDark;
  ctx.fillRect(0, RINK_TOP - 4, CANVAS_W, CANVAS_H - (RINK_TOP - 4));

  ctx.fillStyle = COLORS.woodMid;
  ctx.fillRect(RINK_LEFT - 12, RINK_TOP - 6, RINK_W + 24, RINK_H + 16);

  ctx.fillStyle = COLORS.ice;
  ctx.fillRect(RINK_LEFT, RINK_TOP, RINK_W, RINK_H);

  ctx.fillStyle = COLORS.iceEdge;
  ctx.fillRect(RINK_LEFT, RINK_TOP, RINK_W, 5);
  ctx.fillRect(RINK_LEFT, RINK_BOTTOM - 5, RINK_W, 5);

  ctx.save();
  ctx.beginPath();
  ctx.rect(RINK_LEFT, RINK_TOP, RINK_W, RINK_H);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 10; i++) {
    const gx = RINK_LEFT + 60 + i * 120;
    const pulse = 0.06 + 0.015 * Math.sin(timeSec * 2 + i);
    const radGrad = ctx.createRadialGradient(gx, RINK_TOP, 4, gx, RINK_TOP, 90);
    radGrad.addColorStop(0, `rgba(255, 178, 80, ${pulse})`);
    radGrad.addColorStop(1, 'rgba(255, 178, 80, 0)');
    ctx.fillStyle = radGrad;
    ctx.fillRect(gx - 90, RINK_TOP, 180, 90);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.moveTo(220, RINK_TOP);
  ctx.lineTo(340, RINK_TOP);
  ctx.lineTo(180, RINK_BOTTOM);
  ctx.lineTo(60, RINK_BOTTOM);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = 'rgba(31, 122, 140, 0.14)';
  ctx.font = `900 22px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('FORMOSA ICE 夜市', RINK_LEFT + 22, RINK_TOP + 18);

  ctx.strokeStyle = COLORS.lineCenter;
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(RINK_LEFT, HACK_Y);
  ctx.lineTo(RINK_RIGHT, HACK_Y);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = COLORS.lineHog;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(HOG_X, RINK_TOP);
  ctx.lineTo(HOG_X, RINK_BOTTOM);
  ctx.stroke();

  ctx.strokeStyle = COLORS.lineBack;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(BACK_X, RINK_TOP);
  ctx.lineTo(BACK_X, RINK_BOTTOM);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(45, 67, 110, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(HOUSE_X, RINK_TOP);
  ctx.lineTo(HOUSE_X, RINK_BOTTOM);
  ctx.stroke();

  drawHouse(ctx);
  drawHack(ctx);

  ctx.fillStyle = 'rgba(45, 67, 110, 0.55)';
  ctx.font = `bold 20px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('HOG', HOG_X + 34, RINK_TOP + 10);
  ctx.fillText('BACK', BACK_X - 36, RINK_TOP + 10);
}

function drawHouse(ctx) {
  const ringColors = [COLORS.houseOuter, COLORS.houseWhite, COLORS.houseMid, COLORS.houseWhite];
  for (let i = 0; i < HOUSE_RADII.length; i++) {
    ctx.fillStyle = ringColors[i];
    ctx.beginPath();
    ctx.arc(HOUSE_X, HOUSE_Y, HOUSE_RADII[i], 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 2;
  const petals = 16;
  const rOuter = HOUSE_RADII[0] - 4;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    const px = HOUSE_X + Math.cos(a) * rOuter;
    const py = HOUSE_Y + Math.sin(a) * rOuter;
    ctx.beginPath();
    ctx.arc(px, py, 18, a + Math.PI * 0.65, a + Math.PI * 1.35);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(45, 67, 110, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(HOUSE_X - HOUSE_RADII[0], HOUSE_Y);
  ctx.lineTo(HOUSE_X + HOUSE_RADII[0], HOUSE_Y);
  ctx.moveTo(HOUSE_X, HOUSE_Y - HOUSE_RADII[0]);
  ctx.lineTo(HOUSE_X, HOUSE_Y + HOUSE_RADII[0]);
  ctx.stroke();

  ctx.fillStyle = COLORS.houseButton;
  ctx.beginPath();
  ctx.arc(HOUSE_X, HOUSE_Y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.houseWhite;
  ctx.fillRect(HOUSE_X - 3.5, HOUSE_Y - 3.5, 7, 7);
}

function drawHack(ctx) {
  ctx.fillStyle = '#2B3A55';
  ctx.fillRect(HACK_X - 18, HACK_Y - 26, 12, 18);
  ctx.fillRect(HACK_X - 18, HACK_Y + 8, 12, 18);
  ctx.strokeStyle = '#6D85A8';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(HACK_X - 18, HACK_Y - 26, 12, 18);
  ctx.strokeRect(HACK_X - 18, HACK_Y + 8, 12, 18);
}

function drawWoodenFrame(ctx) {
  ctx.strokeStyle = COLORS.woodLight;
  ctx.lineWidth = 4;
  ctx.strokeRect(RINK_LEFT - 2, RINK_TOP - 2, RINK_W + 4, RINK_H + 4);
}

function renderRink(ctx, timeSec) {
  drawNightSky(ctx);
  drawNightMarketStalls(ctx, timeSec);
  drawIceSheet(ctx, timeSec);
  drawWoodenFrame(ctx);
}
