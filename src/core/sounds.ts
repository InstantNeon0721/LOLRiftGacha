/**
 * 纯合成音效（WebAudio），无任何音频文件依赖。
 * 浏览器要求用户手势后才能播放，因此 AudioContext 懒创建。
 */
import { patchSave } from './persistence';

let ctx: AudioContext | null = null;
let enabled = true;
let counted = false;

/** 首次真正发声时记录一次统计（供“戴上耳机”成就使用） */
function countSoundOnce(): void {
  if (counted) return;
  counted = true;
  try {
    patchSave((s) => {
      s.stats.sounds += 1;
    });
  } catch {
    /* 存档不可用时静默失败 */
  }
}

function ac(): AudioContext | null {
  if (!enabled) return null;
  try {
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

export function setSoundEnabled(on: boolean): void {
  enabled = on;
  if (!on && ctx) void ctx.suspend();
}

export function isSoundEnabled(): boolean {
  return enabled;
}

interface ToneOpts {
  freq: number;
  type?: OscillatorType;
  dur?: number;
  gain?: number;
  delay?: number;
  slideTo?: number;
}

function tone({ freq, type = 'sine', dur = 0.18, gain = 0.08, delay = 0, slideTo }: ToneOpts): void {
  const a = ac();
  if (!a) return;
  countSoundOnce();
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur = 0.16, gain = 0.05, delay = 0): void {
  const a = ac();
  if (!a) return;
  countSoundOnce();
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const src = a.createBufferSource();
  src.buffer = buf;
  const filter = a.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800;
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(a.destination);
  src.start(a.currentTime + delay);
}

export const sfx = {
  click(): void {
    tone({ freq: 520, type: 'triangle', dur: 0.06, gain: 0.03 });
  },
  tear(): void {
    noise(0.16, 0.045);
    tone({ freq: 190, type: 'sawtooth', dur: 0.1, gain: 0.018, slideTo: 100 });
  },
  /** 撕口完全裂开：低频冲击 + 高频碎光，和普通翻牌音区分 */
  tearBurst(): void {
    noise(0.28, 0.075);
    tone({ freq: 120, type: 'sawtooth', dur: 0.32, gain: 0.05, slideTo: 48 });
    tone({ freq: 720, type: 'triangle', dur: 0.34, gain: 0.022, delay: 0.04, slideTo: 1080 });
  },
  /** SSR / UR 出卡预告：上行琶音，UR 更亮更长 */
  tease(rarity: string): void {
    const notes = rarity === 'UR' ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [392, 523.25, 659.25, 783.99];
    notes.forEach((f, i) =>
      tone({ freq: f, type: 'triangle', dur: rarity === 'UR' ? 0.34 : 0.24, gain: 0.035, delay: i * 0.07 }),
    );
    if (rarity === 'UR') tone({ freq: 2093, type: 'sine', dur: 0.5, gain: 0.018, delay: 0.26 });
  },
  open(): void {
    tone({ freq: 330, type: 'triangle', dur: 0.12, gain: 0.05 });
    noise(0.3, 0.04, 0.05);
  },
  reveal(rarity: string): void {
    const map: Record<string, [number, number]> = {
      N: [392, 494], R: [440, 554], SR: [523, 659], SSR: [659, 784], UR: [784, 988],
    };
    const [a, b] = map[rarity] ?? [440, 554];
    tone({ freq: a, type: 'sine', dur: 0.16, gain: 0.05 });
    tone({ freq: b, type: 'sine', dur: 0.26, gain: 0.045, delay: 0.07 });
    if (rarity === 'UR' || rarity === 'SSR') {
      tone({ freq: b * 2, type: 'triangle', dur: 0.4, gain: 0.02, delay: 0.16 });
    }
  },
  error(): void {
    tone({ freq: 200, type: 'square', dur: 0.12, gain: 0.035, slideTo: 120 });
  },
  coin(): void {
    tone({ freq: 880, type: 'triangle', dur: 0.09, gain: 0.04 });
    tone({ freq: 1320, type: 'triangle', dur: 0.12, gain: 0.03, delay: 0.06 });
  },
  achievement(): void {
    [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.2, gain: 0.04, delay: i * 0.09 }));
  },
  lineup(): void {
    [392, 523, 659].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.28, gain: 0.045, delay: i * 0.12 }));
  },
};
