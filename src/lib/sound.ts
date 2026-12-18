// Kleine, selbst erzeugte Geräusche über die Web Audio API (keine Audiodateien nötig).
let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(on: boolean) {
  enabled = on;
}

function ac(): AudioContext | null {
  if (!enabled) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function knock(c: AudioContext, t: number, freq: number, dur: number, gain: number) {
  // kurzer "Holz"-Klick: gefiltertes Rauschen + tiefer Ton
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
  const src = c.createBufferSource();
  src.buffer = buf;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = freq;
  bp.Q.value = 1.2;
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(bp).connect(g).connect(c.destination);
  src.start(t);

  const o = c.createOscillator();
  o.frequency.setValueAtTime(freq / 4, t);
  o.frequency.exponentialRampToValueAtTime(freq / 8, t + dur);
  const og = c.createGain();
  og.gain.setValueAtTime(gain * 0.5, t);
  og.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(og).connect(c.destination);
  o.start(t);
  o.stop(t + dur);
}

function tone(c: AudioContext, t: number, freq: number, dur: number, gain = 0.15, type: OscillatorType = 'sine') {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export type SoundName = 'move' | 'capture' | 'check' | 'castle' | 'end' | 'correct' | 'wrong' | 'notify';

export function play(name: SoundName) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  switch (name) {
    case 'move':
      knock(c, t, 1800, 0.07, 0.9);
      break;
    case 'capture':
      knock(c, t, 1100, 0.12, 1.2);
      knock(c, t + 0.03, 700, 0.1, 0.8);
      break;
    case 'castle':
      knock(c, t, 1800, 0.07, 0.8);
      knock(c, t + 0.09, 1600, 0.07, 0.8);
      break;
    case 'check':
      knock(c, t, 1500, 0.08, 0.9);
      tone(c, t + 0.02, 880, 0.18, 0.08, 'triangle');
      break;
    case 'end':
      tone(c, t, 523, 0.18);
      tone(c, t + 0.15, 659, 0.18);
      tone(c, t + 0.3, 784, 0.35);
      break;
    case 'correct':
      tone(c, t, 660, 0.12, 0.12);
      tone(c, t + 0.1, 990, 0.2, 0.12);
      break;
    case 'wrong':
      tone(c, t, 220, 0.25, 0.12, 'square');
      break;
    case 'notify':
      tone(c, t, 880, 0.12, 0.08);
      break;
  }
}

/** Spielt das passende Geräusch für einen Zug (SAN-Notation). */
export function playMoveSound(san: string) {
  if (san.includes('#') || san.includes('+')) play('check');
  else if (san.startsWith('O-O')) play('castle');
  else if (san.includes('x')) play('capture');
  else play('move');
}
