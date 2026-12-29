/**
 * Web Audio Sound & Music Engine
 * Synthesizes ambient maglev background music and responsive SFX for
 * switching, polarity flips, prism splitting, deliveries, and collisions.
 */

export class SoundEngine {
  constructor(initialSettings = {}) {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.musicTimer = null;
    this.musicPlaying = false;
    this.muted = false;
    this.stepIndex = 0;

    this.volume = (initialSettings.volume ?? 75) / 100;
    this.sfxEnabled = initialSettings.sfx ?? true;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  applyVolumes() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const effective = this.muted ? 0 : this.volume;
    this.masterGain.gain.setTargetAtTime(effective, now, 0.04);
    this.musicGain.gain.setTargetAtTime(0.24, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? 0.65 : 0, now, 0.03);
  }

  updateSettings({ volume, sfx }) {
    if (typeof volume === "number") {
      this.volume = Math.max(0, Math.min(1, volume / 100));
    }
    if (typeof sfx === "boolean") {
      this.sfxEnabled = sfx;
    }
    this.applyVolumes();
  }

  toggleMute() {
    this.muted = !this.muted;
    this.applyVolumes();
    return this.muted;
  }

  playTone({ freq = 440, endFreq = null, duration = 0.14, type = "sine", gain = 0.25, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxEnabled || this.muted) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }

    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain, start + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  playMenuClick() {
    this.playTone({ freq: 520, endFreq: 680, duration: 0.07, type: "triangle", gain: 0.16 });
  }

  playSwitch() {
    this.playTone({ freq: 340, endFreq: 560, duration: 0.09, type: "triangle", gain: 0.24 });
  }

  playPolarityFlip(polarity) {
    if (polarity === "+") {
      this.playTone({ freq: 420, endFreq: 760, duration: 0.14, type: "sine", gain: 0.25 });
    } else {
      this.playTone({ freq: 580, endFreq: 290, duration: 0.15, type: "sine", gain: 0.25 });
    }
  }

  playSplitSelect() {
    this.playTone({ freq: 660, endFreq: 990, duration: 0.12, type: "sine", gain: 0.2 });
    this.playTone({ freq: 880, endFreq: 1180, duration: 0.12, type: "triangle", gain: 0.14, delay: 0.04 });
  }

  playDelivery() {
    this.playTone({ freq: 523.25, duration: 0.12, type: "triangle", gain: 0.25 });
    this.playTone({ freq: 659.25, duration: 0.18, type: "triangle", gain: 0.25, delay: 0.09 });
  }

  playLevelComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone({ freq, duration: 0.22, type: "triangle", gain: 0.24, delay: idx * 0.08 });
    });
  }

  playCollision() {
    this.playTone({ freq: 165, endFreq: 55, duration: 0.28, type: "sawtooth", gain: 0.3 });
    this.playTone({ freq: 110, endFreq: 48, duration: 0.3, type: "square", gain: 0.18, delay: 0.04 });
  }

  startMusic() {
    if (this.musicPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.musicPlaying = true;
    const progression = [
      [130.81, 196.0, 246.94], // Cmaj7
      [110.0, 164.81, 220.0], // Am7
      [146.83, 220.0, 261.63], // Dm7
      [123.47, 196.0, 246.94], // G6
    ];

    const scheduleStep = () => {
      if (!this.musicPlaying || !this.ctx) return;
      const chord = progression[this.stepIndex % progression.length];
      const now = this.ctx.currentTime;

      chord.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const env = this.ctx.createGain();

        osc.type = idx === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, now);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(680, now);

        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.09, now + 0.35);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);

        osc.connect(filter);
        filter.connect(env);
        env.connect(this.musicGain);

        osc.start(now);
        osc.stop(now + 1.9);
      });

      this.stepIndex += 1;
    };

    scheduleStep();
    this.musicTimer = window.setInterval(scheduleStep, 1900);
  }

  stopMusic() {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
