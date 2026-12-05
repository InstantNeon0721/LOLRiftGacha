import type { PackId, PullRecord, Rarity } from '../data/types';
import { VERSION_BY_ID, latestVersion } from '../data/versions';

/** 单张卡牌的收藏记录 */
export interface DexEntry {
  count: number;
  firstAt: number;
  lastAt: number;
  rarity: Rarity;
}

export interface PityState {
  /** 距离上次 R+ 的抽数 */
  r: number;
  sr: number;
  ssr: number;
  ur: number;
}

export interface SaveStats {
  packsOpened: number;
  totalPulls: number;
  byRarity: Record<Rarity, number>;
  spentGold: number;
  goldEarned: number;
  spentEssence: number;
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
  /** 兼容旧版经济，当前 UI 不再使用 */
  essence: number;
  /** packId -> 库存数量 */
  inventory: Partial<Record<PackId, number>>;
  /** playerId -> 收藏记录 */
  dex: Record<string, DexEntry>;
  /** 收藏的选手 id */
  favorites: string[];
  /** packId -> 累计开启次数 */
  packs: Partial<Record<PackId, number>>;
  stats: SaveStats;
  /** 最近抽卡记录（最多 40 条） */
  recent: PullRecord[];
  /** 已激活的阵容 id */
  lineups: string[];
  /** 已解锁成就 id -> 时间戳 */
  achievements: Record<string, number>;
  /** 跨卡包共享保底计数 */
  pity: PityState;
  settings: SaveSettings;
  /** 每日补给领取日期（本地 yyyy-mm-dd） */
  lastDaily: string;
  /** 待领取的升级宝箱数量 */
  chests: number;
  /** 上次领取免费基础包的时间 */
  freePackAt: number;
  /** 市场货架当前周期起点 */
  shelfAt: number;
  /** 已购买的等级包（记录购买时等级，0 表示未购买） */
  levelPackClaimed: number;
  /** 已读邮件的版本号 */
  mailRead: string;
}

export const SAVE_KEY = 'riftgacha:save:v3';
export const SAVE_VERSION = 3;
export const MAX_RECENT = 40;
export const MAIL_ID = '2026-12-06-v4';

const emptyRarity = (): Record<Rarity, number> => ({ N: 0, R: 0, SR: 0, SSR: 0, UR: 0 });

export function createSave(now = Date.now()): SaveData {
  return {
    version: SAVE_VERSION,
    createdAt: now,
    updatedAt: now,
    level: 1,
    xp: 0,
    gold: 1200,
    essence: 0,
    inventory: { basic: 5, lpl: 2 },
    dex: {},
    favorites: [],
    packs: {},
    stats: {
      packsOpened: 0,
      totalPulls: 0,
      byRarity: emptyRarity(),
      spentGold: 0,
      goldEarned: 0,
      spentEssence: 0,
      essenceEarned: 0,
      shares: 0,
      sounds: 0,
      playSeconds: 0,
    },
    recent: [],
    lineups: [],
    achievements: {},
    pity: { r: 0, sr: 0, ssr: 0, ur: 0 },
    settings: { sound: true, reduceMotion: false },
    lastDaily: '',
    chests: 0,
    freePackAt: 0,
    shelfAt: now,
    levelPackClaimed: 0,
    mailRead: '',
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
  const src = raw as Partial<SaveData> & { pity?: PityState | number };
  const legacyPity = typeof src.pity === 'number' ? { ...base.pity, ur: src.pity } : null;
  const merged: SaveData = {
    ...base,
    ...src,
    stats: {
      ...base.stats,
      ...(src.stats ?? {}),
      spentEssence: src.stats?.spentEssence ?? 0,
      essenceEarned: src.stats?.essenceEarned ?? 0,
      byRarity: { ...base.stats.byRarity, ...(src.stats?.byRarity ?? {}) },
    },
    settings: { ...base.settings, ...(src.settings ?? {}) },
    inventory: { ...base.inventory, ...(src.inventory ?? {}) },
    dex: typeof src.dex === 'object' && src.dex ? src.dex : {},
    favorites: Array.isArray(src.favorites) ? [...new Set(src.favorites.filter((id) => typeof id === 'string'))] : [],
    packs: typeof src.packs === 'object' && src.packs ? src.packs : {},
    recent: Array.isArray(src.recent) ? src.recent.slice(0, MAX_RECENT) : [],
    lineups: Array.isArray(src.lineups) ? src.lineups : [],
    achievements: typeof src.achievements === 'object' && src.achievements ? src.achievements : {},
    pity: legacyPity ?? { ...base.pity, ...(typeof src.pity === 'object' && src.pity ? src.pity : {}) },
  };
  merged.version = SAVE_VERSION;
  // 兼容三种旧键：playerId、playerId-year（逐年版本）、当前 versionId。
  const resolveVersionId = (id: string): string | undefined => {
    if (VERSION_BY_ID.has(id)) return id;
    const latest = latestVersion(id);
    if (latest) return latest.id;
    const base = id.replace(/-\d{4}$/, '');
    if (base !== id) return VERSION_BY_ID.has(base) ? base : latestVersion(base)?.id;
    return undefined;
  };
  const migratedDex: Record<string, DexEntry> = {};
  for (const [key, entry] of Object.entries(merged.dex)) {
    const id = resolveVersionId(key);
    if (!id) continue;
    const version = VERSION_BY_ID.get(id);
    if (version) migratedDex[id] = { ...entry, rarity: version.rarity };
  }
  merged.dex = migratedDex;
  merged.favorites = [...new Set(merged.favorites.map(resolveVersionId).filter((id): id is string => !!id))];
  merged.recent = merged.recent.map((record) => ({
    ...record,
    versionId: (record.versionId ? resolveVersionId(record.versionId) : undefined) ?? latestVersion(record.playerId)?.id ?? record.playerId,
  }));
  merged.chests = Math.max(0, Math.floor(merged.chests || 0));
  merged.freePackAt = Number(merged.freePackAt) || 0;
  merged.shelfAt = Number(merged.shelfAt) || Date.now();
  merged.levelPackClaimed = Number(merged.levelPackClaimed) || 0;
  merged.mailRead = typeof merged.mailRead === 'string' ? merged.mailRead : '';
  for (const key of Object.keys(merged.inventory) as PackId[]) {
    const n = merged.inventory[key];
    if (typeof n !== 'number' || !Number.isFinite(n) || n <= 0) delete merged.inventory[key];
    else merged.inventory[key] = Math.floor(n);
  }
  return merged;
}

export function loadSave(): SaveData {
  if (loaded) return current;
  loaded = true;
  try {
    const raw = localStorage.getItem(SAVE_KEY) ?? localStorage.getItem('riftgacha:save:v2') ?? localStorage.getItem('riftgacha:save:v1');
    if (raw) {
      current = sanitize(JSON.parse(raw));
      // 旧版存档、旧 versionId 迁移后立即回写，避免每次启动重复迁移。
      persist();
    }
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

function toBase64Bytes(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Bytes(code: string): Uint8Array {
  const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, '='));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

function toBase64Utf8(text: string): string {
  return toBase64Bytes(new TextEncoder().encode(text));
}

function fromBase64Utf8(code: string): string {
  return new TextDecoder().decode(fromBase64Bytes(code));
}

/** 导出为可分享的短存档码：优先 gzip 压缩，自动加前缀 */
export async function encodeSave(save: SaveData = current): Promise<string> {
  const json = JSON.stringify(save);
  if (typeof CompressionStream !== 'undefined') {
    try {
      const stream = new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'));
      const buf = await new Response(stream).arrayBuffer();
      return `gz.${toBase64Bytes(new Uint8Array(buf))}`;
    } catch (err) {
      console.warn('[riftgacha] gzip 压缩失败，回退为普通存档码', err);
    }
  }
  return `b64.${toBase64Utf8(json)}`;
}

/** 从存档码恢复（兼容旧版无前缀 base64） */
export async function decodeSave(code: string): Promise<SaveData | null> {
  try {
    const trimmed = code.trim();
    let text: string;
    if (trimmed.startsWith('gz.')) {
      if (typeof DecompressionStream === 'undefined') return null;
      const bytes = fromBase64Bytes(trimmed.slice(3));
      const stream = new Blob([bytes as unknown as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'));
      text = await new Response(stream).text();
    } else if (trimmed.startsWith('b64.')) {
      text = fromBase64Utf8(trimmed.slice(4));
    } else {
      text = fromBase64Utf8(trimmed);
    }
    const raw = JSON.parse(text) as unknown;
    if (!raw || typeof raw !== 'object') return null;
    return sanitize(raw);
  } catch {
    return null;
  }
}

export async function importSave(code: string): Promise<boolean> {
  const next = await decodeSave(code);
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
