// Zero-dependency Web Audio API synthesizer for authentic F1 Pit Wall cues

class PitWallSoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;
  public voiceEnabled = true;
  private lastSpokenAt = 0;

  // Live V6 Turbo Hybrid Engine Synth nodes
  private engOscMain: OscillatorNode | null = null;
  private engOscSub: OscillatorNode | null = null;
  private engOscTurbo: OscillatorNode | null = null;
  private engFilter: BiquadFilterNode | null = null;
  private engGain: GainNode | null = null;
  public engineRunning = false;

  private ensureCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(freq: number, durationSec: number, type: OscillatorType = 'sine', gainVal = 0.08, delaySec = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  /** Classic F1 lights-out start cue */
  playLightsOut() {
    this.tone(440, 0.11, 'square', 0.05, 0);
    this.tone(440, 0.11, 'square', 0.05, 0.18);
    this.tone(440, 0.11, 'square', 0.05, 0.36);
    this.tone(880, 0.28, 'sawtooth', 0.07, 0.56);
  }

  /** Authentic F1 Team Radio "beep-boop" squelch */
  playRadioBeep() {
    this.tone(1180, 0.06, 'sine', 0.06, 0);
    this.tone(1480, 0.08, 'sine', 0.05, 0.07);
  }

  /** Safety Car / VSC / Red Flag urgent pit wall chime */
  playAlertSiren(urgent = false) {
    this.tone(urgent ? 780 : 640, 0.15, 'triangle', 0.08, 0);
    this.tone(urgent ? 520 : 480, 0.18, 'triangle', 0.08, 0.17);
    if (urgent) {
      this.tone(780, 0.2, 'triangle', 0.08, 0.36);
    }
  }

  /** Pit Box confirmation click */
  playBoxConfirm() {
    this.tone(660, 0.07, 'sine', 0.06, 0);
    this.tone(990, 0.12, 'sine', 0.07, 0.08);
  }

  /** Checkered flag celebratory chord */
  playChequeredFlag() {
    this.tone(523.25, 0.18, 'triangle', 0.07, 0);
    this.tone(659.25, 0.18, 'triangle', 0.07, 0.12);
    this.tone(783.99, 0.35, 'triangle', 0.08, 0.24);
  }

  /** French Race Engineer Voice Radio via Web Speech API */
  speakRadio(text: string, urgent = false) {
    if (!this.voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const now = Date.now();
    if (!urgent && now - this.lastSpokenAt < 3800) return;
    this.lastSpokenAt = now;

    try {
      const synth = window.speechSynthesis;
      if (urgent) synth.cancel();
      else if (synth.speaking) return;

      if (this.enabled) this.playRadioBeep();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'fr-FR';
      utter.rate = urgent ? 1.12 : 1.06;
      utter.pitch = 0.96;
      utter.volume = 0.92;

      const voices = synth.getVoices();
      const frVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('fr-fr')) ??
        voices.find((v) => v.lang.toLowerCase().startsWith('fr'));
      if (frVoice) utter.voice = frVoice;

      synth.speak(utter);
    } catch {
      // Graceful fallback if browser blocks speech synthesis
    }
  }

  stopSpeech() {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
  }

  /** Start live synthesized F1 V6 Turbo Hybrid cockpit engine sound */
  startEngine() {
    if (this.engineRunning || typeof window === 'undefined') return;
    const prevEnabled = this.enabled;
    this.enabled = true;
    const ctx = this.ensureCtx();
    this.enabled = prevEnabled;
    if (!ctx) return;

    try {
      const main = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const turbo = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const turboGain = ctx.createGain();

      main.type = 'sawtooth';
      sub.type = 'triangle';
      turbo.type = 'sine';

      main.frequency.value = 185;
      sub.frequency.value = 92;
      turbo.frequency.value = 1200;

      filter.type = 'lowpass';
      filter.frequency.value = 650;
      filter.Q.value = 2.4;

      gain.gain.value = 0.032;
      turboGain.gain.value = 0.008;

      main.connect(filter);
      sub.connect(filter);
      filter.connect(gain);
      turbo.connect(turboGain);
      turboGain.connect(gain);
      gain.connect(ctx.destination);

      main.start();
      sub.start();
      turbo.start();

      this.engOscMain = main;
      this.engOscSub = sub;
      this.engOscTurbo = turbo;
      this.engFilter = filter;
      this.engGain = gain;
      this.engineRunning = true;
    } catch {
      this.engineRunning = false;
    }
  }

  /** Modulate live V6 frequency & filter smoothly from Cockpit RPM (8,000-13,500) */
  updateEngine(rpm: number, throttlePct: number, drsActive: boolean) {
    if (!this.engineRunning || !this.ctx || !this.engOscMain || !this.engOscSub || !this.engOscTurbo || !this.engFilter || !this.engGain) {
      return;
    }
    const now = this.ctx.currentTime;
    // F1 V6 firing frequency: (RPM / 60) * 3 cylinders per rev -> ~400-650Hz scaled pleasantly
    const clampedRpm = Math.max(4500, Math.min(14000, rpm));
    const baseFreq = (clampedRpm / 60) * 1.65;
    this.engOscMain.frequency.setTargetAtTime(baseFreq, now, 0.045);
    this.engOscSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.045);
    this.engOscTurbo.frequency.setTargetAtTime(900 + clampedRpm * 0.14 + (drsActive ? 180 : 0), now, 0.06);

    const cutFreq = 380 + (throttlePct / 100) * 950 + (drsActive ? 220 : 0);
    this.engFilter.frequency.setTargetAtTime(cutFreq, now, 0.05);

    const vol = rpm <= 500 ? 0.0001 : 0.018 + (throttlePct / 100) * 0.022;
    this.engGain.gain.setTargetAtTime(vol, now, 0.05);
  }

  stopEngine() {
    if (!this.engineRunning) return;
    try {
      this.engOscMain?.stop();
      this.engOscSub?.stop();
      this.engOscTurbo?.stop();
      this.engOscMain?.disconnect();
      this.engOscSub?.disconnect();
      this.engOscTurbo?.disconnect();
      this.engFilter?.disconnect();
      this.engGain?.disconnect();
    } catch {
      // ignore
    }
    this.engOscMain = null;
    this.engOscSub = null;
    this.engOscTurbo = null;
    this.engFilter = null;
    this.engGain = null;
    this.engineRunning = false;
  }
}

export const pitWallSound = new PitWallSoundEngine();
