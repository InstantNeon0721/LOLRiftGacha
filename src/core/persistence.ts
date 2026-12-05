import type { PackId, PullRecord, Rarity } from '../data/types';

/** 单张卡牌的收藏记录 */
export interface DexEntry {
  count: number;
  firstAt: number;
  lastAt: number;
  rarity: Rarity;
}

export interface SaveStats {
  packsOpened: number;
  totalPulls: number;
  byRarity: Record<Rarity, number>;
  spentGold: number;
  spentEssence: number;
  goldEarned: number;
  essenceEarned: number;
  shares: number;
  sounds: number;
  playSeconds: number;
}

export interface SaveSettings {
  sound: boolean;
  reduceMotion: boolean;
}

export interface SaveData {
  version: number;
  createdAt: number;
  updatedAt: number;
  level: number;
  xp: number;
  gold: number;
  essence: number;
  /** playerId -> 收藏记录 */
  dex: Record<string, DexEntry>;
  /** packId -> 开启次数 */
  packs: Partial<Record<PackId, number>>;
  stats: SaveStats;
  /** 最近抽卡记录（最多 40 条） */
  recent: PullRecord[];
  /** 已激活的阵容 id */
  lineups: string[];
  /** 已解锁成就 id -> 时间戳 */
  achievements: Record<string, number>;
  /** 距离上一次 UR 的抽数 */
  pity: number;
  settings: SaveSettings;
  /** 每日补给领取日期（本地 yyyy-mm-dd） */
  lastDaily: string;
}

export const SAVE_KEY = 'riftgacha:save:v1';
export const SAVE_VERSION = 1;
export const MAX_RECENT = 40;

const emptyRarity = (): Record<Rarity, number> => ({ N: 0, R: 0, SR: 0, SSR: 0, UR: 0 });

export function createSave(now = Date.now()): SaveData {
  return {
    version: SAVE_VERSION,
    createdAt: now,
    updatedAt: now,
    level: 1,
    xp: 0,
    gold: 1500,
    essence: 120,
    dex: {},
    packs: {},
    stats: {
      packsOpened: 0,
      totalPulls: 0,
      byRarity: emptyRarity(),
      spentGold: 0,
      spentEssence: 0,
      goldEarned: 0,
      essenceEarned: 0,
      shares: 0,
      sounds: 0,
      playSeconds: 0,
    },
    recent: [],
    lineups: [],
    achievements: {},
    pity: 0,
    settings: { sound: true, reduceMotion: false },
    lastDaily: '',
  };
}

/** 每级所需经验 */
export function xpNeeded(level: number): number {
  return 100 + level * 60;
}

let current: SaveData = createSave();
let loaded = false;
const listeners = new Set<() => void>();

function sanitize(raw: unknown): SaveData {
  const base = createSave();
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Partial<SaveData>;
  const merged: SaveData = {
    ...base,
    ...src,
    stats: {
      ...base.stats,
      ...(src.stats ?? {}),
      byRarity: { ...base.stats.byRarity, ...(src.stats?.byRarity ?? {}) },
    },
    settings: { ...base.settings, ...(src.settings ?? {}) },
    dex: typeof src.dex === 'object' && src.dex ? src.dex : {},
    packs: typeof src.packs === 'object' && src.packs ? src.packs : {},
    recent: Array.isArray(src.recent) ? src.recent.slice(0, MAX_RECENT) : [],
    lineups: Array.isArray(src.lineups) ? src.lineups : [],
    achievements: typeof src.achievements === 'object' && src.achievements ? src.achievements : {},
  };
  merged.version = SAVE_VERSION;
  return merged;
}

export function loadSave(): SaveData {
  if (loaded) return current;
  loaded = true;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) current = sanitize(JSON.parse(raw));
  } catch (err) {
    console.warn('[riftgacha] 读档失败，使用新存档', err);
    current = createSave();
  }
  return current;
}

export function getSave(): SaveData {
  return current;
}

export function setSave(next: SaveData): void {
  current = sanitize(next);
  current.updatedAt = Date.now();
  persist();
}

export function patchSave(fn: (s: SaveData) => void): void {
  fn(current);
  current.updatedAt = Date.now();
  persist();
}

export function persist(): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(current));
  } catch (err) {
    console.warn('[riftgacha] 存档写入失败（可能超出 localStorage 配额）', err);
  }
  listeners.forEach((fn) => fn());
}

export function onSaveChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function resetSave(): void {
  current = createSave();
  persist();
}

/* ───────────────────────────── 分享码 ───────────────────────────── */

function toBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Utf8(code: string): string {
  const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, '='));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** 导出为可分享的存档码 */
export function encodeSave(save: SaveData = current): string {
  return toBase64Utf8(JSON.stringify(save));
}

/** 从存档码恢复 */
export function decodeSave(code: string): SaveData | null {
  try {
    const text = fromBase64Utf8(code.trim());
    const raw = JSON.parse(text) as unknown;
    if (!raw || typeof raw !== 'object') return null;
    return sanitize(raw);
  } catch {
    return null;
  }
}

export function importSave(code: string): boolean {
  const next = decodeSave(code);
  if (!next) return false;
  current = next;
  persist();
  return true;
}

/** 下载存档 JSON 文件 */
export function downloadSave(): void {
  const blob = new Blob([JSON.stringify(current, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `riftgacha-save-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/** 本地日期键，用于每日补给 */
export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
