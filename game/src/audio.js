// Tiny synthesized sound: no audio files, everything is a WebAudio oscillator.
// Sound is decoration only — the game is fully readable and playable silent.

export function createAudio() {
  let ctx = null;

  function ensure() {
    if (ctx === null) {
      try {
        const AudioContext = window.AudioContext ?? window.webkitAudioContext;
        ctx = new AudioContext();
      } catch {
        ctx = false;
      }
    }
    return ctx || null;
  }

  function blip(freq, seconds, type = 'sine', gain = 0.05) {
    const audio = ensure();
    if (audio === null) return;
    try {
      const osc = audio.createOscillator();
      const amp = audio.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      amp.gain.setValueAtTime(gain, audio.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + seconds);
      osc.connect(amp).connect(audio.destination);
      osc.start();
      osc.stop(audio.currentTime + seconds);
    } catch {
      // Sound never blocks play.
    }
  }

  return {
    blip,
    /** A rising two-note chime for a woven word. */
    weave() {
      blip(523, 0.09, 'sine', 0.06);
      setTimeout(() => blip(784, 0.12, 'sine', 0.06), 70);
    },
    /** A low buzz for a frayed thread. */
    fray() {
      blip(160, 0.18, 'sawtooth', 0.04);
    },
    /** A bright arpeggio for a completed loom pattern. */
    pattern() {
      [523, 659, 784].forEach((freq, i) => setTimeout(() => blip(freq, 0.12, 'triangle', 0.06), i * 80));
    },
    /** A soft closing phrase for the end of a round. */
    end() {
      [392, 330, 262].forEach((freq, i) => setTimeout(() => blip(freq, 0.16, 'sine', 0.05), i * 110));
    },
  };
}
