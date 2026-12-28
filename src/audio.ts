/** Original, lightweight island ambience built with WebAudio.
 * No audio downloads: soft pad chords, gentle bells and surf noise. */
import type { FootSurface } from './footsteps';
type Volumes = { music: number; effects: number; volume?: number; muted?: boolean };
type AudioGraph = {
  ctx: AudioContext;
  music: GainNode;
  effects: GainNode;
  master: GainNode;
};

const PAD_CHORDS = [
  [261.63, 329.63, 392.0],   // C major
  [220.0, 261.63, 329.63],   // A minor
  [174.61, 220.0, 261.63],   // F major
  [196.0, 246.94, 293.66]    // G major
];
const BELL_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0];

export function createIslandAudio(readVolumes: () => Volumes) {
  let graph: AudioGraph | null = null;
  let timers: number[] = [];
  let chordIndex = 0;
  let bellStep = 0;
  let noise: AudioBuffer | null = null;

  const target = (value: number, fallback: number) =>
    Math.max(0, Math.min(1, (Number.isFinite(value) ? value : fallback) / 100));

  const applyVolumes = () => {
    if (!graph) return;
    const { music, effects, volume, muted } = readVolumes();
    const now = graph.ctx.currentTime;
    graph.master.gain.setTargetAtTime(muted ? 0 : target(volume ?? 100, 100) * 0.9, now, 0.05);
    graph.music.gain.setTargetAtTime(target(music, 60) * 0.22, now, 0.08);
    graph.effects.gain.setTargetAtTime(target(effects, 70) * 0.3, now, 0.05);
  };

  const playChord = (chord: number[]) => {
    if (!graph) return;
    const { ctx } = graph;
    const now = ctx.currentTime;
    for (const [i, frequency] of chord.entries()) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.value = frequency;
      osc.detune.value = i === 1 ? 4 : i === 2 ? -4 : 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.16, now + 1.6);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 7.4);
      osc.connect(filter).connect(gain).connect(graph.music);
      osc.start(now);
      osc.stop(now + 7.6);
    }
  };

  const playBell = () => {
    if (!graph) return;
    const { ctx } = graph;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = BELL_NOTES[bellStep++ % BELL_NOTES.length];
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    osc.connect(gain).connect(graph.music);
    osc.start(now);
    osc.stop(now + 2.5);
  };

  const buildSurf = (ctx: AudioContext) => {
    const seconds = 4;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < data.length; i++) {
      // Brown-ish noise reads as gentle surf, not a harsh hiss.
      brown = (brown + (Math.random() * 2 - 1) * 0.02) * 0.996;
      data[i] = brown * 6;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.value = 0.5;
    const swell = ctx.createOscillator();
    const swellGain = ctx.createGain();
    swell.frequency.value = 0.09;
    swellGain.gain.value = 0.22;
    swell.connect(swellGain).connect(gain.gain);
    swell.start(now);
    source.connect(filter).connect(gain).connect(graph!.music);
    source.start(now);
  };

  const start = () => {
    if (graph) {
      if (graph.ctx.state === 'suspended') void graph.ctx.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      const music = ctx.createGain();
      const effects = ctx.createGain();
      music.connect(master);
      effects.connect(master);
      graph = { ctx, music, effects, master };
      buildSurf(ctx);
      applyVolumes();
      playChord(PAD_CHORDS[chordIndex]);
      timers.push(window.setInterval(() => {
        chordIndex = (chordIndex + 1) % PAD_CHORDS.length;
        playChord(PAD_CHORDS[chordIndex]);
      }, 7000));
      timers.push(window.setInterval(() => {
        if (Math.random() < 0.7) playBell();
      }, 3200));
    } catch { /* Audio is optional when the browser blocks it. */ }
  };

  const click = () => {
    if (!graph) return;
    try {
      const now = graph.ctx.currentTime;
      const osc = graph.ctx.createOscillator();
      const gain = graph.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.09);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      osc.connect(gain).connect(graph.effects);
      osc.start(now);
      osc.stop(now + 0.13);
    } catch { /* Effects are optional. */ }
  };

  const chime = () => {
    if (!graph) return;
    try {
      const now = graph.ctx.currentTime;
      [523.25, 659.25, 783.99].forEach((frequency, index) => {
        const osc = graph!.ctx.createOscillator();
        const gain = graph!.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = frequency;
        const startAt = now + index * 0.11;
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.16, startAt + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.9);
        osc.connect(gain).connect(graph!.effects);
        osc.start(startAt);
        osc.stop(startAt + 0.95);
      });
    } catch { /* Effects are optional. */ }
  };

  // Short filtered noise bursts give footsteps and hits their body without
  // downloaded samples. One shared buffer is reused for every effect.
  const noiseBuffer = (ctx: AudioContext) => {
    if (noise) return noise;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.45), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise = buffer;
    return buffer;
  };

  const tone = (start: number, from: number, to: number, level: number, duration: number, type: OscillatorType = 'sine') => {
    if (!graph) return;
    const osc = graph.ctx.createOscillator();
    const gain = graph.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(graph.effects);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  };

  const burst = (start: number, filterType: BiquadFilterType, frequency: number, level: number, duration: number, q = 1.1) => {
    if (!graph) return;
    const src = graph.ctx.createBufferSource();
    src.buffer = noiseBuffer(graph.ctx);
    src.playbackRate.value = 0.85 + Math.random() * 0.3;
    const filter = graph.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = graph.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    src.connect(filter).connect(gain).connect(graph.effects);
    src.start(start, Math.random() * 0.25, duration + 0.03);
  };

  const STEP_TUNE: Record<FootSurface, [BiquadFilterType, number, number, number]> = {
    grass: ['lowpass', 620, 0.1, 0.2],
    stone: ['bandpass', 1550, 0.07, 0.22],
    wood: ['bandpass', 430, 0.11, 0.24],
    sand: ['lowpass', 1150, 0.15, 0.2],
    water: ['highpass', 1300, 0.18, 0.22]
  };

  const step = (surface: FootSurface, running = false) => {
    if (!graph) return;
    try {
      const now = graph.ctx.currentTime;
      const [type, frequency, duration, level] = STEP_TUNE[surface] ?? STEP_TUNE.grass;
      const soft = running ? 1.25 : 1;
      burst(now, type, frequency * (0.9 + Math.random() * 0.2), level * soft, duration);
      if (surface === 'wood') tone(now, 150 * (0.94 + Math.random() * 0.12), 92, level * 0.55, 0.09, 'triangle');
      if (surface === 'stone' && running) tone(now, 210, 150, level * 0.25, 0.05, 'triangle');
      if (surface === 'water') burst(now + 0.03, 'bandpass', 2400, level * 0.5, 0.16, 0.8);
    } catch { /* Effects are optional. */ }
  };

  // Emote and action sounds share one entry point so every menu action has a
  // small, readable sound without loading any audio files.
  const action = (name: string) => {
    if (!graph) return;
    try {
      const now = graph.ctx.currentTime;
      if (name === 'jump') { tone(now, 320, 620, 0.1, 0.16); burst(now, 'highpass', 1400, 0.06, 0.1); }
      else if (name === 'attack') { burst(now, 'bandpass', 780, 0.24, 0.1, 0.9); tone(now, 150, 62, 0.22, 0.13); }
      else if (name === 'cast') { tone(now, 880, 900, 0.11, 0.18); tone(now + 0.09, 1318, 1340, 0.09, 0.26); }
      else if (name === 'fish') tone(now, 420, 180, 0.13, 0.2);
      else if (name === 'feedPet') tone(now, 660, 820, 0.09, 0.14);
      else if (name === 'celebrate') chime();
      else if (name === 'interact') click();
      else if (name === 'wave' || name === 'dance' || name === 'sit' || name === 'defend' || name === 'ride') {
        burst(now, 'lowpass', 520, 0.08, 0.12);
      }
    } catch { /* Effects are optional. */ }
  };

  const strike = () => {
    if (!graph) return;
    try {
      const now = graph.ctx.currentTime;
      burst(now, 'bandpass', 620, 0.3, 0.12, 0.8);
      tone(now, 140, 55, 0.28, 0.16);
    } catch { /* Effects are optional. */ }
  };

  const stop = () => {
    for (const timer of timers) window.clearInterval(timer);
    timers = [];
    noise = null;
    if (!graph) return;
    try { void graph.ctx.close(); } catch { /* already closed */ }
    graph = null;
  };

  return { start, applyVolumes, click, chime, step, action, strike, stop };
}
export type IslandAudio = ReturnType<typeof createIslandAudio>;
