// Tidebreak Deeps v2 - rebuilt with a real recorded opencode session
// WebAudio blips: no asset files, everything generated. Original tide-tone palette.
let actx = null;
function ctx() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch { actx = null; } }
  return actx;
}

export function blip(freq) {
  const a = ctx(); if (!a) return;
  const o = a.createOscillator(), gn = a.createGain();
  o.type = 'sine'; o.frequency.value = freq;
  gn.gain.setValueAtTime(0.08, a.currentTime);
  gn.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.18);
  o.connect(gn).connect(a.destination);
  o.start(); o.stop(a.currentTime + 0.2);
}

export function chord(freq) {
  blip(freq); setTimeout(() => blip(freq * 1.25), 60); setTimeout(() => blip(freq * 1.5), 120);
}
