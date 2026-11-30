// audio.js — every sound is synthesized with WebAudio; no audio files exist.

export function createAudio() {
  let ctx = null;
  const ensure = () => {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  function blip(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
  function noise(dur, vol = 0.08, lowpass = 1200) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filt = c.createBiquadFilter();
    filt.type = 'lowpass'; filt.frequency.value = lowpass;
    const gain = c.createGain();
    gain.gain.value = vol;
    src.connect(filt).connect(gain).connect(c.destination);
    src.start(t);
  }
  return {
    unlock() { ensure(); },
    chop() { noise(0.09, 0.16, 900); blip(180, 0.08, 'triangle', 0.10, 90); },
    pickup() { blip(660, 0.09, 'sine', 0.10, 990); },
    eat() { blip(420, 0.12, 'sine', 0.10, 620); blip(520, 0.10, 'sine', 0.08, 700); },
    craft() { blip(330, 0.10, 'triangle', 0.12, 440); blip(495, 0.14, 'triangle', 0.10, 660); },
    hurt() { blip(160, 0.25, 'sawtooth', 0.14, 70); },
    wolfDie() { blip(300, 0.3, 'sawtooth', 0.10, 60); },
    howl() { blip(520, 0.9, 'sine', 0.05, 760); blip(760, 0.7, 'sine', 0.04, 480); },
    dawn() { [523, 659, 784].forEach((f, i) => setTimeout(() => blip(f, 0.35, 'sine', 0.07), i * 130)); },
    gameOver() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => blip(f, 0.4, 'triangle', 0.10), i * 180)); },
  };
}
