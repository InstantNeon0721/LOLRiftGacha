import { RARITY_META, ROLE_META, REGION_META, ERA_META, TEAMS, flagEmoji, RARITY_ORDER } from '../data/meta';
import { PLAYER_NUMBER, getPlayer, getStats } from '../data/players';
import { LINEUPS } from '../data/lineups';
import type { Player, PlayerStats } from '../data/types';
import { getSave } from '../core/persistence';
import { openOverlay, closeOverlay } from './shell';
import { icon } from './icons';

const STAT_LABELS: [keyof PlayerStats, string, string][] = [
  ['honor', '荣誉', 'HONOR'],
  ['major', '大赛', 'MAJOR'],
  ['lane', '对线', 'LANE'],
  ['team', '团战', 'TEAM'],
  ['intl', '国际', 'INTL'],
  ['exp', '资历', 'EXP'],
];

/** 取 1–2 个字母做程序化“肖像” */
export function monogram(name: string): string {
  const clean = name.replace(/[^A-Za-z0-9]/g, ' ').trim();
  if (!clean) return '?';
  if (/^\d/.test(clean)) return clean;
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length > 1) return (words[0]?.[0] ?? '') + (words[1]?.[0] ?? '');
  const humps = clean.match(/[A-Z]/g);
  if (humps && humps.length >= 2) return (clean[0] ?? '') + (humps[1] ?? '');
  return clean.slice(0, 2);
}

export function teamColor(team: string): string {
  return TEAMS[team]?.color ?? '#4a4638';
}

export function teamShort(team: string): string {
  return TEAMS[team]?.short ?? team;
}

function starsHTML(rarity: string): string {
  const n = RARITY_META[rarity as keyof typeof RARITY_META]?.stars ?? 1;
  return Array.from({ length: n }, () => icon('star', 'w-2.5 h-2.5')).join('');
}

export interface CardOptions {
  /** 未拥有时显示剪影 */
  locked?: boolean;
  /** 拥有数量 */
  count?: number;
  size?: 'normal' | 'mini' | 'big';
  /** 是否显示图鉴编号 */
  showNumber?: boolean;
  /** 附加 class */
  className?: string;
}

/** 生成一张选手卡（HTML 字符串） */
export function cardHTML(player: Player, opts: CardOptions = {}): string {
  const { locked = false, count = 0, size = 'normal', showNumber = true, className = '' } = opts;
  const rmeta = RARITY_META[player.rarity];
  const role = ROLE_META[player.role];
  const num = PLAYER_NUMBER.get(player.id) ?? 0;
  const color = teamColor(player.team);
  const displayName = locked ? '？？？' : player.name;
  const mono = monogram(player.name);
  const longMono = mono.length > 2 ? 'long' : '';
  const stars = locked ? '' : starsHTML(player.rarity);

  return `
  <article class="lol-card r-${player.rarity} ${size} ${locked ? 'locked' : ''} ${className}" data-player="${player.id}" style="--team:${color}" tabindex="0" role="button" aria-label="${locked ? '未解锁选手' : `${player.name}，${rmeta.label}，${role.label}`}">
    <div class="card-topline">
      <span class="num">${showNumber ? `#${String(num).padStart(3, '0')}` : ''}</span>
      <span class="rar">${rmeta.label} · ${rmeta.en}</span>
    </div>
    <div class="portrait">
      <span class="portrait-flag">${flagEmoji(player.country)}</span>
      <span class="portrait-role">${role.en}</span>
      <div class="portrait-mono ${longMono}">${locked ? '?' : mono}</div>
      <span class="portrait-team">${teamShort(player.team)}</span>
      <span class="portrait-ovr">${locked ? '--' : player.ovr}<small>OVR</small></span>
      ${locked ? '' : '<div class="card-corner tl"></div><div class="card-corner tr"></div><div class="card-corner bl"></div><div class="card-corner br"></div>'}
      ${count > 1 ? `<span class="reveal-card-essence">×${count}</span>` : ''}
    </div>
    <div class="card-body">
      <div class="card-name">${displayName}<small>${locked ? '???' : player.realName}</small></div>
      <div class="card-tags">
        <span class="card-tag">${REGION_META[player.region].en}</span>
        <span class="card-tag">${player.status === 'active' ? '现役' : '退役'}</span>
      </div>
      <div class="card-champs">${locked ? '收集后解锁' : player.champs.join(' / ')}</div>
    </div>
    ${stars ? `<div class="card-stars">${stars}</div>` : ''}
  </article>`;
}

/** 六维条 */
export function statRowsHTML(stats: PlayerStats, locked = false): string {
  return STAT_LABELS.map(([key, label], i) => {
    const value = stats[key];
    const w = locked ? 0 : Math.max(4, Math.min(100, value));
    return `<div class="stat-row">
      <span class="sl">${label} ${String(i + 1).padStart(2, '0')}</span>
      <span class="stat-bar"><i data-w="${w}" style="width:${w}%"></i></span>
      <span class="sv">${locked ? '??' : value}</span>
    </div>`;
  }).join('');
}

/** 卡片详情浮层 */
export function openPlayerDetail(playerId: string): void {
  const player = getPlayer(playerId);
  if (!player) return;
  const save = getSave();
  const entry = save.dex[playerId];
  const owned = !!entry;
  const stats = getStats(playerId);
  const rmeta = RARITY_META[player.rarity];
  const role = ROLE_META[player.role];
  const region = REGION_META[player.region];
  const era = ERA_META[player.era];
  const lineupNames = LINEUPS.filter((l) => l.requires.includes(playerId));
  const inLineups = lineupNames
    .map((l) => `<span class="tag" style="${save.lineups.includes(l.id) ? 'background:rgba(30,122,86,.12);color:#1e7a56' : ''}">${l.name}${save.lineups.includes(l.id) ? ' ✓' : ''}</span>`)
    .join('');

  const body = `
    <div class="detail">
      <div class="detail-card-wrap">
        ${cardHTML(player, { locked: !owned, count: entry?.count ?? 0, size: 'big' })}
      </div>
      <div class="detail-info">
        <div>
          <div class="view-kicker">${rmeta.name} · ${era.short} · ${region.label}</div>
          <h2 class="detail-name">${owned ? player.name : '未解锁选手'}</h2>
          <div class="detail-real">${owned ? player.realName : '开包或前往商店合成即可解锁'} · ${role.label} · ${teamShort(player.team)}</div>
        </div>
        <div class="detail-tags">
          <span class="badge r-${player.rarity}" style="border-color:${rmeta.color};color:${rmeta.color}">${rmeta.en}</span>
          <span class="badge" style="border-color:${region.color};color:${region.color}">${region.en}</span>
          <span class="badge" style="border-color:${era.color};color:${era.color}">${era.short}</span>
          ${owned ? `<span class="badge" style="border-color:#1e7a56;color:#1e7a56">已收集 ×${entry?.count ?? 1}</span>` : '<span class="badge" style="border-color:#8b8674;color:#8b8674">未收集</span>'}
        </div>
        ${owned && player.bio ? `<p class="detail-bio">${player.bio}</p>` : ''}
        <div>
          <div class="detail-section-title">能力雷达 / ATTRIBUTES</div>
          <div class="stat-list">${statRowsHTML(stats, !owned)}</div>
        </div>
        ${owned
          ? `
        <div>
          <div class="detail-section-title">主要荣誉 / HONORS</div>
          <ul class="title-list">${player.titles.map((t) => `<li>${t}</li>`).join('')}</ul>
        </div>
        <div>
          <div class="detail-section-title">招牌英雄 / SIGNATURE</div>
          <div class="champ-list">${player.champs.map((c) => `<span class="champ">${c}</span>`).join('')}</div>
        </div>
        <div>
          <div class="detail-section-title">相关阵容 / LINEUPS</div>
          <div class="detail-tags">${inLineups || '<span class="tag">暂无</span>'}</div>
        </div>
        <div class="detail-tags" style="margin-top:2px">
          ${player.tags.map((t) => `<span class="tag"># ${t}</span>`).join('')}
        </div>
        <div class="detail-count">首次获得：${new Date(entry?.firstAt ?? Date.now()).toLocaleDateString('zh-CN')} · 最近获得：${new Date(entry?.lastAt ?? Date.now()).toLocaleDateString('zh-CN')}</div>`
          : `<div class="detail-locked">${icon('lock', 'w-4 h-4')} <span>该选手的生涯记录尚未解锁。开包或前往商店合成后，这里会显示主要荣誉、招牌英雄与相关阵容。</span></div>`}
        <div class="view-actions" style="margin-top:6px">
          <button class="btn small" data-close>关闭</button>
        </div>
      </div>
    </div>`;

  openOverlay(body);
  // 详情中的关闭按钮
  document.querySelectorAll('#overlay-root [data-close]').forEach((el) => el.addEventListener('click', closeOverlay));
}

/** 稀有度小标签 */
export function rarityBadge(rarity: string): string {
  const m = RARITY_META[rarity as keyof typeof RARITY_META];
  return `<span class="badge r-${rarity}" style="border-color:${m.color};color:${m.color}">${m.en}</span>`;
}

export { RARITY_ORDER };
