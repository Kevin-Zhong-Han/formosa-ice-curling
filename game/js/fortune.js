// Jiaobei (moon blocks) hammer toss and night-market ice condition fortune sticks.

function tossJiaobei(rng) {
  const r = rng || Math.random;
  const a = r() < 0.5 ? 'flat' : 'round';
  const b = r() < 0.5 ? 'flat' : 'round';
  if (a !== b) {
    return { a, b, result: 'sheng', label: 'SHENG JIAO! (Player Hammer)', hammer: 'red' };
  }
  if (a === 'round') {
    return { a, b, result: 'yin', label: 'YIN JIAO! (AI Hammer)', hammer: 'gold' };
  }
  return { a, b, result: 'xiao', label: 'XIAO JIAO! Toss Again!', hammer: null };
}

function drawIceCondition(endNum, rng) {
  if (endNum === 1) return ICE_CONDITIONS.NORMAL;
  const r = rng || Math.random;
  const keys = ['NORMAL', 'FAST', 'STICKY', 'SWINGY'];
  const pick = keys[Math.floor(r() * keys.length)];
  return ICE_CONDITIONS[pick];
}
