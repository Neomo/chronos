import { ChimeSoundType } from '../types/chronos';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine'
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), startTime + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.05);
}

export function playChimeSound(sound: ChimeSoundType, volume = 0.6): void {
  if (sound === 'off') return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const v = Math.min(1, Math.max(0.05, volume)) * 0.35;

  if (sound === 'bell') {
    // Westminster / Harmonic Chime (E4 - G#4 - F#4 - B3)
    const notes = [659.25, 830.61, 739.99, 493.88];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.38;
      playTone(ctx, freq, t, 1.4, v, 'sine');
      playTone(ctx, freq * 2, t, 0.7, v * 0.28, 'triangle');
    });
  } else if (sound === 'bowl') {
    // Zen Singing Bowl resonance with warm overtones
    playTone(ctx, 432, now, 3.2, v * 0.9, 'sine');
    playTone(ctx, 864, now, 2.4, v * 0.32, 'sine');
    playTone(ctx, 1296, now + 0.02, 1.5, v * 0.14, 'sine');
  } else if (sound === 'minimal') {
    // Crisp two-tone electronic chime
    playTone(ctx, 880, now, 0.35, v * 0.75, 'sine');
    playTone(ctx, 1318.5, now + 0.14, 0.65, v * 0.75, 'sine');
  }
}

export function playPomodoroCompleteSound(volume = 0.65): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const v = Math.min(1, Math.max(0.1, volume)) * 0.32;
  const chord = [523.25, 659.25, 783.99, 1046.5];
  chord.forEach((freq, idx) => {
    playTone(ctx, freq, now + idx * 0.11, 1.2, v, 'sine');
  });
}
