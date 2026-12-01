// Ringguard 音效：全部用 WebAudio 现场合成，不加载任何音频文件，静音开关 M。
let ctx = null;
let muted = false;

function audioContext() {
  if (typeof window === 'undefined') return null;
  if (ctx === null) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function blip(freqStart, freqEnd, duration, type, volume) {
  if (muted) return;
  const ac = audioContext();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), ac.currentTime + duration);
    gain.gain.setValueAtTime(volume, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + duration);
  } catch {
    // 无音频设备时静默失败，游戏照常进行。
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() {
  return muted;
}
export function sfxShoot() {
  blip(880, 220, 0.08, 'square', 0.05);
}
export function sfxExplode(big) {
  blip(big ? 220 : 320, 40, big ? 0.35 : 0.2, 'sawtooth', 0.12);
}
export function sfxCoreHit() {
  blip(160, 50, 0.5, 'sawtooth', 0.2);
}
export function sfxPickup() {
  blip(523, 1046, 0.18, 'sine', 0.12);
}
export function sfxWave() {
  blip(392, 784, 0.25, 'triangle', 0.1);
}
export function sfxGameOver() {
  blip(330, 55, 0.9, 'triangle', 0.16);
}
export function unlockAudio() {
  audioContext();
}
