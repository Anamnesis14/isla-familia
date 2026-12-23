/** Original, lightweight island ambience built with WebAudio.
 * No audio downloads: soft pad chords, gentle bells and surf noise. */
type Volumes = { music: number; effects: number };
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

  const target = (value: number, fallback: number) =>
    Math.max(0, Math.min(1, (Number.isFinite(value) ? value : fallback) / 100));

  const applyVolumes = () => {
    if (!graph) return;
    const { music, effects } = readVolumes();
    const now = graph.ctx.currentTime;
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

  const stop = () => {
    for (const timer of timers) window.clearInterval(timer);
    timers = [];
    if (!graph) return;
    try { void graph.ctx.close(); } catch { /* already closed */ }
    graph = null;
  };

  return { start, applyVolumes, click, chime, stop };
}
export type IslandAudio = ReturnType<typeof createIslandAudio>;
