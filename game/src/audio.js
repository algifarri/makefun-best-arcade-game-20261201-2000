// VOIDBLOOM — every sound is synthesised with WebAudio; there are no audio
// files. The kit stays silent until the player's first gesture, and the M key
// (or the mute button) silences it again.
export function createAudio() {
  const kit = { ctx: null, muted: false, master: null };

  kit.ensure = function ensure() {
    if (kit.ctx || kit.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      kit.ctx = new AC();
      kit.master = kit.ctx.createGain();
      kit.master.gain.value = 0.16;
      kit.master.connect(kit.ctx.destination);
    } catch {
      kit.ctx = null;
    }
  };

  function tone(freq, dur, type, slideTo, vol) {
    if (!kit.ctx || kit.muted) return;
    try {
      const t0 = kit.ctx.currentTime;
      const osc = kit.ctx.createOscillator();
      const gain = kit.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(kit.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      /* a sound that fails to play is never a reason to stop the game */
    }
  }

  function noise(dur, vol, lowpass) {
    if (!kit.ctx || kit.muted) return;
    try {
      const t0 = kit.ctx.currentTime;
      const len = Math.max(1, Math.floor(kit.ctx.sampleRate * dur));
      const buffer = kit.ctx.createBuffer(1, len, kit.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = kit.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = kit.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = kit.ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(kit.master);
      src.start(t0);
    } catch {
      /* see tone() */
    }
  }

  kit.shoot = function shoot() {
    tone(880, 0.07, 'square', 320, 0.5);
  };
  kit.boom = function boom(big) {
    noise(big ? 0.45 : 0.22, big ? 0.9 : 0.55, big ? 900 : 1600);
    tone(big ? 160 : 220, 0.3, 'sawtooth', 40, 0.5);
  };
  kit.pickup = function pickup() {
    tone(660, 0.09, 'sine', 990, 0.6);
    tone(990, 0.12, 'sine', 1320, 0.4);
  };
  kit.heart = function heart() {
    tone(520, 0.12, 'sine', 780, 0.6);
    tone(780, 0.18, 'sine', 1040, 0.5);
  };
  kit.hurt = function hurt() {
    tone(300, 0.35, 'sawtooth', 60, 0.8);
    noise(0.3, 0.6, 700);
  };
  kit.dash = function dash() {
    noise(0.14, 0.35, 3200);
  };
  kit.wave = function wave() {
    tone(392, 0.16, 'triangle', 392, 0.6);
    tone(523, 0.2, 'triangle', 523, 0.6);
  };
  kit.clear = function clear() {
    [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', f, 0.55), i * 90));
  };
  kit.over = function over() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', f, 0.6), i * 160));
  };
  kit.toggleMute = function toggleMute() {
    kit.muted = !kit.muted;
    return kit.muted;
  };

  return kit;
}
