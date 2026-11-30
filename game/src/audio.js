// Procedural sound: every effect is synthesized with the Web Audio API, so the
// game ships no audio files and makes no network request. A soft pad hums under
// the vale at night; chops, pickups, bites, crafts and the signal fire each have
// their own short voice.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let pad = null;

  function ensure() {
    if (ctx === null) {
      try {
        const AudioContext = window.AudioContext ?? window.webkitAudioContext;
        ctx = new AudioContext();
      } catch {
        ctx = null;
      }
    }
    if (ctx !== null && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    const ac = ensure();
    if (ac === null || muted) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(g).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  function noise(dur, gain, lowpass) {
    const ac = ensure();
    if (ac === null || muted) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start();
  }

  return {
    /** Call once from a user gesture so the browser unlocks audio. */
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopNightPad();
      return muted;
    },
    chop() {
      noise(0.09, 0.25, 900);
      tone(140, 0.08, 'triangle', 0.12, 70);
    },
    pickup() {
      tone(660, 0.09, 'sine', 0.14, 990);
    },
    bite() {
      tone(220, 0.18, 'sawtooth', 0.16, 60);
      noise(0.12, 0.2, 500);
    },
    craft() {
      tone(392, 0.1, 'triangle', 0.14);
      setTimeout(() => tone(523, 0.14, 'triangle', 0.14), 90);
    },
    denied() {
      tone(160, 0.12, 'square', 0.08, 110);
    },
    dawn() {
      tone(262, 0.5, 'sine', 0.1, 392);
      tone(330, 0.5, 'sine', 0.08, 494);
    },
    dusk() {
      tone(330, 0.6, 'sine', 0.1, 196);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.14), i * 140));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'sine', 0.12), i * 160));
    },
    /** The night pad: two low detuned sines under the dark. */
    startNightPad() {
      const ac = ensure();
      if (ac === null || pad !== null) return;
      const g = ac.createGain();
      g.gain.value = 0.035;
      const o1 = ac.createOscillator();
      const o2 = ac.createOscillator();
      o1.type = 'sine';
      o2.type = 'sine';
      o1.frequency.value = 55;
      o2.frequency.value = 55.7;
      o1.connect(g);
      o2.connect(g);
      g.connect(ac.destination);
      o1.start();
      o2.start();
      pad = { o1, o2, g };
    },
    stopNightPad() {
      if (pad === null) return;
      try {
        pad.g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.8);
        pad.o1.stop(ctx.currentTime + 0.9);
        pad.o2.stop(ctx.currentTime + 0.9);
      } catch {
        // The context may already be gone; silence is silence.
      }
      pad = null;
    },
  };
}
