// =====================================================================
// AUDIO ENGINE: User's "Tết Đong Đầy" MP3 + User's Real Fireworks MP3
// Smooth crossfade & gentle BGM ducking during Chapter 08 finale!
// =====================================================================

export class TetAudioEngine {
  constructor(bgmSrc = 'assets/nhac-xuan.mp3', fwSrc = 'assets/phao-hoa.mp3') {
    this.audio = new Audio(bgmSrc);
    this.audio.loop = true;
    this.audio.preload = 'auto';
    this.audio.volume = 0;

    this.fwAudio = new Audio(fwSrc);
    this.fwAudio.loop = true;
    this.fwAudio.preload = 'auto';
    this.fwAudio.volume = 0;

    this.baseBgmVol = 0.50;
    this.duckedBgmVol = 0.30;
    this.targetFwVol = 0.72;

    this.isPlaying = false;
    this.hasStarted = false;
    this.fwActive = false;

    this.bgmFadeRaf = 0;
    this.fwFadeRaf = 0;
    this.ctx = null;
  }

  _ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _fadeElement(el, rafKey, goal, durationMs = 800, onDone) {
    cancelAnimationFrame(this[rafKey]);
    const startVol = el.volume;
    const startTime = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      el.volume = Math.max(0, Math.min(1, startVol + (goal - startVol) * eased));
      if (t < 1) {
        this[rafKey] = requestAnimationFrame(tick);
      } else if (onDone) {
        onDone();
      }
    };
    this[rafKey] = requestAnimationFrame(tick);
  }

  startWithFade() {
    this._ensureCtx();
    this.playOpenChime();
    this.hasStarted = true;

    // Unlock fireworks MP3 element inside user gesture so Ch.08 autoplay never blocks!
    this.fwAudio.volume = 0;
    const fp = this.fwAudio.play();
    if (fp && typeof fp.then === 'function') {
      fp.then(() => {
        if (!this.fwActive) this.fwAudio.pause();
      }).catch(() => {});
    } else if (!this.fwActive) {
      this.fwAudio.pause();
    }

    this.audio.volume = 0;
    const p = this.audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        this.isPlaying = true;
        this._fadeElement(this.audio, 'bgmFadeRaf', this.fwActive ? this.duckedBgmVol : this.baseBgmVol, 1500);
        if (this.fwActive) this._startFwPlayback();
      }).catch(() => {
        this.isPlaying = false;
      });
    } else {
      this.isPlaying = true;
      this._fadeElement(this.audio, 'bgmFadeRaf', this.fwActive ? this.duckedBgmVol : this.baseBgmVol, 1500);
      if (this.fwActive) this._startFwPlayback();
    }
  }

  _startFwPlayback() {
    if (!this.isPlaying || !this.hasStarted) return;
    this.fwAudio.play().catch(() => {});
    this._fadeElement(this.fwAudio, 'fwFadeRaf', this.targetFwVol, 800);
    this._fadeElement(this.audio, 'bgmFadeRaf', this.duckedBgmVol, 800);
  }

  _stopFwPlayback() {
    this._fadeElement(this.fwAudio, 'fwFadeRaf', 0, 650, () => {
      if (!this.fwActive || !this.isPlaying) this.fwAudio.pause();
    });
    if (this.isPlaying) {
      this._fadeElement(this.audio, 'bgmFadeRaf', this.baseBgmVol, 900);
    }
  }

  setFireworksActive(active) {
    const next = Boolean(active);
    if (next === this.fwActive) return;
    this.fwActive = next;
    if (!this.isPlaying || !this.hasStarted) return;
    if (next) {
      this._startFwPlayback();
    } else {
      this._stopFwPlayback();
    }
  }

  toggle() {
    this._ensureCtx();
    if (!this.hasStarted) {
      this.startWithFade();
      return true;
    }
    if (this.isPlaying) {
      this.isPlaying = false;
      this._fadeElement(this.audio, 'bgmFadeRaf', 0, 420, () => {
        if (!this.isPlaying) this.audio.pause();
      });
      this._fadeElement(this.fwAudio, 'fwFadeRaf', 0, 320, () => {
        if (!this.isPlaying) this.fwAudio.pause();
      });
      return false;
    }
    this.isPlaying = true;
    this.audio.play().catch(() => {});
    this._fadeElement(this.audio, 'bgmFadeRaf', this.fwActive ? this.duckedBgmVol : this.baseBgmVol, 680);
    if (this.fwActive) {
      this.fwAudio.play().catch(() => {});
      this._fadeElement(this.fwAudio, 'fwFadeRaf', this.targetFwVol, 680);
    }
    return true;
  }

  playOpenChime() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.08 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 1.4);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 1.5);
    });
  }

  playLixiChime() {
    if (!this.isPlaying || !this.ctx) return;
    const now = this.ctx.currentTime;
    [659.25, 987.77, 1318.5].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.0001, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.055, now + i * 0.06 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.9);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.95);
    });
  }
}
