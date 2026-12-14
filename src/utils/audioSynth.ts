// Procedural Web Audio API synthesizer for arena wrestling & comedy punch SFX

export class ArenaAudioSynth {
  private ctx: AudioContext | null = null;
  private destNode: MediaStreamAudioDestinationNode | null = null;
  private triggeredCues = new Set<string>();

  ensureContext(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  getRecordingStream(): MediaStream {
    const ctx = this.ensureContext();
    if (!this.destNode) {
      this.destNode = ctx.createMediaStreamDestination();
    }
    return this.destNode.stream;
  }

  resetCues() {
    this.triggeredCues.clear();
  }

  private connectOutput(node: AudioNode) {
    const ctx = this.ensureContext();
    node.connect(ctx.destination);
    if (this.destNode) {
      node.connect(this.destNode);
    }
  }

  triggerAtTime(timeSec: number, enabled: boolean) {
    if (!enabled) return;

    const cues: Array<{ key: string; at: number; play: () => void }> = [
      { key: "bell-start", at: 0.08, play: () => this.playBell() },
      { key: "crowd-open", at: 0.2, play: () => this.playCrowdBurst(2.2, 0.16) },
      { key: "tension-ding", at: 3.1, play: () => this.playComicPop(520, 320) },
      { key: "reply-pop", at: 4.55, play: () => this.playComicPop(680, 440) },
      { key: "whoosh-1", at: 6.1, play: () => this.playWhoosh() },
      { key: "punch-1", at: 6.75, play: () => this.playComedyPunch() },
      { key: "whoosh-2", at: 7.75, play: () => this.playWhoosh() },
      { key: "punch-2", at: 8.35, play: () => this.playComedyPunch() },
      { key: "double-crash", at: 10.1, play: () => this.playMatCrash() },
      { key: "ref-whistle", at: 11.0, play: () => this.playWhistle() },
      { key: "crowd-end", at: 11.4, play: () => this.playCrowdBurst(1.6, 0.18) },
    ];

    for (const cue of cues) {
      if (timeSec >= cue.at && timeSec < cue.at + 0.35 && !this.triggeredCues.has(cue.key)) {
        this.triggeredCues.add(cue.key);
        cue.play();
      }
    }
  }

  playBell() {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const freqs = [880, 1318, 1760, 2489];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.12 / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.25);
      osc.connect(gain);
      this.connectOutput(gain);
      osc.start(now);
      osc.stop(now + 1.3);
    });
  }

  playCrowdBurst(durationSec = 1.8, volume = 0.14) {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.7;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(950, now);
    filter.Q.setValueAtTime(0.9, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    noise.connect(filter);
    filter.connect(gain);
    this.connectOutput(gain);
    noise.start(now);
    noise.stop(now + durationSec + 0.05);
  }

  playWhoosh() {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.45);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(300, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.22);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.45);
    filter.Q.setValueAtTime(2.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.16);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    noise.connect(filter);
    filter.connect(gain);
    this.connectOutput(gain);
    noise.start(now);
    noise.stop(now + 0.48);
  }

  playComedyPunch() {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    // Low thump
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = "sine";
    thump.frequency.setValueAtTime(190, now);
    thump.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    thumpGain.gain.setValueAtTime(0.42, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    thump.connect(thumpGain);
    this.connectOutput(thumpGain);
    thump.start(now);
    thump.stop(now + 0.25);

    // Comic boing overtone
    const boing = ctx.createOscillator();
    const boingGain = ctx.createGain();
    boing.type = "triangle";
    boing.frequency.setValueAtTime(340, now + 0.03);
    boing.frequency.exponentialRampToValueAtTime(760, now + 0.14);
    boing.frequency.exponentialRampToValueAtTime(260, now + 0.34);
    boingGain.gain.setValueAtTime(0.18, now + 0.03);
    boingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    boing.connect(boingGain);
    this.connectOutput(boingGain);
    boing.start(now + 0.03);
    boing.stop(now + 0.38);
  }

  playComicPop(startFreq: number, endFreq: number) {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.12);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    this.connectOutput(gain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playMatCrash() {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.45);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(gain);
    this.connectOutput(gain);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  playWhistle() {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(2650, now);
    lfo.frequency.setValueAtTime(32, now);
    lfoGain.gain.setValueAtTime(140, now);

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.04);
    gain.gain.setValueAtTime(0.12, now + 0.45);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    osc.connect(gain);
    this.connectOutput(gain);
    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.62);
    osc.stop(now + 0.62);
  }
}
