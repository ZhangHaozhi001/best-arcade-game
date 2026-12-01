// Ringguard 星环守卫 — WebAudio 现场合成音效，零外部音频资源。

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  function blip(freqFrom, freqTo, duration, type, volume) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function noiseBurst(duration, volume) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const frames = Math.floor(ac.sampleRate * duration);
    const buffer = ac.createBuffer(1, frames, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    }
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const gain = ac.createGain();
    gain.gain.value = volume;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start();
  }

  return {
    unlock() { ensureContext(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
    play(name) {
      switch (name) {
        case 'shoot': blip(880, 320, 0.07, 'square', 0.05); break;
        case 'hit': blip(300, 220, 0.05, 'triangle', 0.08); break;
        case 'boom': noiseBurst(0.18, 0.16); blip(160, 50, 0.16, 'sawtooth', 0.08); break;
        case 'corehit': noiseBurst(0.3, 0.24); blip(220, 40, 0.3, 'sawtooth', 0.14); break;
        case 'power': blip(520, 1180, 0.14, 'triangle', 0.12); break;
        case 'wave': blip(392, 784, 0.16, 'triangle', 0.1); break;
        case 'clear': blip(523, 1046, 0.2, 'triangle', 0.1); break;
        case 'gameover':
          blip(392, 392, 0.16, 'triangle', 0.12);
          setTimeout(() => blip(311, 311, 0.16, 'triangle', 0.12), 170);
          setTimeout(() => blip(262, 130, 0.34, 'triangle', 0.12), 340);
          break;
        default: break;
      }
    },
  };
}
