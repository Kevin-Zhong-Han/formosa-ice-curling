// WebAudio synthesizer for stone sliding, collisions, sweeping, scoring gong, and FGZ woodblock.

const audioState = {
  ctx: null,
  muted: false,
  slideGain: null,
  slideFilter: null,
};

function unlockAudio() {
  if (audioState.ctx) {
    if (audioState.ctx.state === 'suspended') {
      audioState.ctx.resume().catch(() => {});
    }
    return;
  }
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  audioState.ctx = ctx;

  const bufferSize = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.35;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 320;
  filter.Q.value = 1.4;

  const gain = ctx.createGain();
  gain.gain.value = 0;

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start();

  audioState.slideFilter = filter;
  audioState.slideGain = gain;
}

function setMuted(muted) {
  audioState.muted = muted;
  if (muted && audioState.slideGain && audioState.ctx) {
    audioState.slideGain.gain.setTargetAtTime(0, audioState.ctx.currentTime, 0.03);
  }
}

function updateSlideAudio(speed, isSweeping) {
  if (!audioState.ctx || !audioState.slideGain) return;
  if (audioState.muted || speed < 5) {
    audioState.slideGain.gain.setTargetAtTime(0, audioState.ctx.currentTime, 0.04);
    return;
  }
  const norm = Math.min(1, speed / 600);
  const vol = (0.04 + norm * 0.12) * (isSweeping ? 1.35 : 1.0);
  audioState.slideFilter.frequency.setTargetAtTime(240 + norm * 520 + (isSweeping ? 220 : 0), audioState.ctx.currentTime, 0.04);
  audioState.slideGain.gain.setTargetAtTime(vol, audioState.ctx.currentTime, 0.04);
}

function playStoneHitSound(impactSpeed) {
  if (!audioState.ctx || audioState.muted) return;
  const ctx = audioState.ctx;
  const now = ctx.currentTime;
  const vol = Math.min(0.45, Math.max(0.08, (impactSpeed || 200) / 700));

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(680, now);
  osc.frequency.exponentialRampToValueAtTime(160, now + 0.09);

  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

function playSweepSound() {
  if (!audioState.ctx || audioState.muted) return;
  const ctx = audioState.ctx;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(920, now);
  osc.frequency.exponentialRampToValueAtTime(1400, now + 0.05);
  gain.gain.setValueAtTime(0.05, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.07);
}

function playScoreGong(points) {
  if (!audioState.ctx || audioState.muted) return;
  const ctx = audioState.ctx;
  const notes = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
  const count = Math.min(notes.length, Math.max(1, points || 1));
  for (let i = 0; i < count; i++) {
    const t = ctx.currentTime + i * 0.11;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(notes[i], t);
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.46);
  }
}

function playThrowSound() {
  if (!audioState.ctx || audioState.muted) return;
  const ctx = audioState.ctx;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(180, now);
  osc.frequency.exponentialRampToValueAtTime(340, now + 0.12);
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.14);
}

function playJiaobeiSound() {
  if (!audioState.ctx || audioState.muted) return;
  const ctx = audioState.ctx;
  for (let i = 0; i < 2; i++) {
    const t = ctx.currentTime + i * 0.08;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420 + i * 95, t);
    osc.frequency.exponentialRampToValueAtTime(210, t + 0.06);
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.08);
  }
}

function playFgzWoodblock() {
  if (!audioState.ctx || audioState.muted) return;
  const ctx = audioState.ctx;
  for (let i = 0; i < 2; i++) {
    const t = ctx.currentTime + i * 0.13;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(520 - i * 90, t);
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.09);
  }
}
