// Zero-dependency procedural Web Audio API feedback for the 3D LOTO Simulator.
// Initializes lazily on first user gesture to comply with browser autoplay policies.

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/** Mechanical breaker clunk + motor spin-down hum */
export function playPowerDown(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Breaker switch click
  const clickOsc = ctx.createOscillator();
  const clickGain = ctx.createGain();
  clickOsc.type = 'triangle';
  clickOsc.frequency.setValueAtTime(190, now);
  clickOsc.frequency.exponentialRampToValueAtTime(48, now + 0.08);
  clickGain.gain.setValueAtTime(0.22, now);
  clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  clickOsc.connect(clickGain).connect(ctx.destination);
  clickOsc.start(now);
  clickOsc.stop(now + 0.1);

  // Motor spin-down pitch sweep
  const humOsc = ctx.createOscillator();
  const humGain = ctx.createGain();
  humOsc.type = 'sawtooth';
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(280, now);
  filter.frequency.exponentialRampToValueAtTime(60, now + 0.75);

  humOsc.frequency.setValueAtTime(115, now + 0.04);
  humOsc.frequency.exponentialRampToValueAtTime(32, now + 0.78);
  humGain.gain.setValueAtTime(0.09, now + 0.04);
  humGain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

  humOsc.connect(filter).connect(humGain).connect(ctx.destination);
  humOsc.start(now + 0.04);
  humOsc.stop(now + 0.82);
}

/** Crisp metallic LOTO padlock latch snap */
export function playPadlockClick(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const freqs = [1180, 1760];
  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const start = now + idx * 0.055;
    osc.frequency.setValueAtTime(f, start);
    osc.frequency.exponentialRampToValueAtTime(f * 0.72, start + 0.07);
    gain.gain.setValueAtTime(0.14, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.08);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.09);
  });
}

/** Urgent industrial double-buzz alarm on unsafe hotspot click */
export function playHazardAlarm(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  [0, 0.16].forEach((offset) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 640;

    osc.frequency.setValueAtTime(340, now + offset);
    osc.frequency.setValueAtTime(270, now + offset + 0.06);
    gain.gain.setValueAtTime(0.18, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);

    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.14);
  });
}

/** Clean emerald completion triad chime */
export function playSuccessChime(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const t = now + i * 0.075;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.13, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.36);
  });
}
