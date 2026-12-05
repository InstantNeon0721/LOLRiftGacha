import { RARITY_META, ROLE_META, TEAMS, flagEmoji } from '../data/meta';
import { LINEUPS } from '../data/lineups';
import { PLAYER_NUMBER, PLAYERS, getPlayer, getStats } from '../data/players';
import type { Player, PlayerStats } from '../data/types';
import { getSave, patchSave } from '../core/persistence';
import { isFavorite, toggleFavorite } from '../core/engine';
import { closeOverlay, openOverlay, toast } from './shell';
import { icon } from './icons';

const RANK = new Map(
  PLAYERS.slice()
    .sort((a, b) => b.ovr - a.ovr || a.id.localeCompare(b.id))
    .map((p, i) => [p.id, i + 1]),
);

const STAT_LABELS: { key: keyof PlayerStats; label: string; short: string }[] = [
  { key: 'honor', label: '荣誉', short: '荣' },
  { key: 'major', label: '大赛', short: '赛' },
  { key: 'lane', label: '对线', short: '线' },
  { key: 'team', label: '团战', short: '团' },
  { key: 'intl', label: '国际', short: '际' },
  { key: 'exp', label: '资历', short: '历' },
];

export function monogram(name: string): string {
  const clean = name.replace(/[^A-Za-z0-9]/g, '');
  return (clean.slice(0, 2) || name.slice(0, 2)).toUpperCase();
}

export function teamMeta(team: string): { short: string; name: string; color: string } {
  return TEAMS[team] ?? { short: team, name: team, color: '#3f3a2f' };
}

export function rankText(playerId: string): string {
  const rank = RANK.get(playerId) ?? PLAYERS.length;
  return `#${rank} · Top ${(rank / PLAYERS.length * 100).toFixed(1)}%`;
}

function statValue(value: number): number {
  return Math.max(0, Math.min(1, (value - 44) / 55));
}

/** 六维 SVG 雷达图 */
export function radarHTML(stats: PlayerStats, labels = false): string {
  const cx = 50;
  const cy = 50;
  const maxR = 33;
  const pts = (ratio: number): string =>
    STAT_LABELS.map((_, i) => {
      const angle = (-90 + i * 60) * (Math.PI / 180);
      const r = maxR * ratio;
      return `${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`;
    }).join(' ');
  const values = STAT_LABELS.map((s) => statValue(stats[s.key]));
  const valuePts = values
    .map((v, i) => {
      const angle = (-90 + i * 60) * (Math.PI / 180);
      const r = maxR * v;
      return `${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`;
    })
    .join(' ');
  const axes = STAT_LABELS.map((_, i) => {
    const angle = (-90 + i * 60) * (Math.PI / 180);
    return `<line x1="${cx}" y1="${cy}" x2="${(cx + Math.cos(angle) * maxR).toFixed(1)}" y2="${(cy + Math.sin(angle) * maxR).toFixed(1)}"/>`;
  }).join('');
  const text = labels
    ? STAT_LABELS.map((s, i) => {
        const angle = (-90 + i * 60) * (Math.PI / 180);
        const x = cx + Math.cos(angle) * (maxR + 11);
        const y = cy + Math.sin(angle) * (maxR + 11);
        return `<text x="${x.toFixed(1)}" y="${(y + 2).toFixed(1)}" text-anchor="middle">${s.label}</text>`;
      }).join('')
    : '';

  return `<svg class="radar-svg" viewBox="0 0 100 100" role="img" aria-label="六维雷达图">
    <polygon class="radar-grid" points="${pts(0.25)}"/>
    <polygon class="radar-grid" points="${pts(0.5)}"/>
    <polygon class="radar-grid" points="${pts(0.75)}"/>
    <polygon class="radar-grid" points="${pts(1)}"/>
    <g class="radar-axis">${axes}</g>
    <polygon class="radar-value" points="${valuePts}"/>
    ${text}
  </svg>`;
}

function tagsFor(player: Player): string[] {
  const auto = [`[${player.rarity}] ${player.role}`, `[${player.rarity}] ${player.region}`];
  const rest = player.tags.filter((t) => !auto.includes(t));
  return [...auto, ...rest].slice(0, 3);
}

export interface CardOptions {
  owned?: boolean;
  count?: number;
  isNew?: boolean;
  big?: boolean;
  showActions?: boolean;
  interactive?: boolean;
  compact?: boolean;
}

/** 选手卡正面 / 未解锁 SCOUT DRAFT 卡背 */
export function cardHTML(player: Player, opts: CardOptions = {}): string {
  const save = getSave();
  const owned = opts.owned ?? !!save.dex[player.id];
  const count = opts.count ?? save.dex[player.id]?.count ?? 0;
  const meta = RARITY_META[player.rarity];
  const team = teamMeta(player.team);
  const num = String(PLAYER_NUMBER.get(player.id) ?? 0).padStart(3, '0');
  const interactive = opts.interactive !== false;
  const style = `--accent:${meta.color};--soft:${meta.soft};--team:${team.color}`;
  const attr = interactive ? ` data-player="${player.id}"` : '';

  if (!owned) {
    return `<article class="pcard is-locked ${opts.big ? 'is-big' : ''}"${attr} style="${style}">
      <div class="scout-top"><span>NO.${num}</span><span>SCOUT DRAFT</span></div>
      <div class="scout-mark">${icon('lock', 'w-6 h-6')}</div>
      <div class="scout-body">
        <span class="scout-rar">${player.rarity} · ${meta.label}</span>
        <strong>未解锁</strong>
        <span>${player.region} / ${player.role}</span>
        <span>${rankText(player.id)}</span>
      </div>
      <div class="scout-foot"><span>开包或合成后解锁</span><span>NO.${num}</span></div>
    </article>`;
  }

  const stats = getStats(player.id);
  const fav = isFavorite(player.id);
  const actions = opts.showActions === false
    ? ''
    : `<div class="pcard-tools">
        <button class="pc-tool" data-act="wiki" data-player="${player.id}" title="Leaguepedia 词条" aria-label="Leaguepedia 词条">${icon('book', 'w-3.5 h-3.5')}</button>
        <button class="pc-tool" data-act="share" data-player="${player.id}" title="分享这张卡" aria-label="分享这张卡">${icon('share', 'w-3.5 h-3.5')}</button>
        <button class="pc-tool ${fav ? 'on' : ''}" data-act="fav" data-player="${player.id}" aria-pressed="${fav}" title="收藏" aria-label="收藏">${icon('heart', 'w-3.5 h-3.5')}</button>
      </div>`;

  return `<article class="pcard r-${player.rarity} ${opts.big ? 'is-big' : ''} ${opts.compact ? 'is-compact' : ''}"${attr} style="${style}">
    <header class="pcard-top">
      <span class="pcard-no">NO.${num}</span>
      ${opts.isNew ? '<span class="pcard-new">NEW!</span>' : ''}
      ${actions}
    </header>

    <div class="pcard-rating">
      <span class="pcard-ovr">${player.ovr}<small>OVR</small></span>
      <span class="pcard-stars" style="color:${meta.color}">${'★'.repeat(meta.stars)}<i>${'★'.repeat(5 - meta.stars)}</i></span>
      <span class="pcard-rar">${player.rarity}</span>
    </div>

    <div class="pcard-ident">
      <div class="pcard-mono" style="--mono:${team.color}">${monogram(player.name)}</div>
      <div class="pcard-name"><strong>${player.name}</strong><span>${player.realName}</span></div>
      <span class="pcard-flag" title="${player.country}">${flagEmoji(player.country)}</span>
    </div>

    <div class="pcard-meta">
      <span class="pc-team">${team.short}</span>
      <span>${player.region}</span>
      <span>${ROLE_META[player.role].label}</span>
      <span class="pc-status">${player.status === 'active' ? '现役' : '退役'}</span>
    </div>

    <div class="pcard-radar">${radarHTML(stats)}</div>

    <div class="pcard-tags">${tagsFor(player).map((t) => `<span>${t}</span>`).join('')}</div>
    <div class="pcard-champs">招牌 · ${player.champs.slice(0, 3).join(' / ')}</div>

    <footer class="pcard-foot">
      <span>${rankText(player.id)}</span>
      <span>${player.titles.length} 项荣誉${count > 1 ? ` · ×${count}` : ''}</span>
    </footer>
  </article>`;
}

/* ───────────────────────────── 详情 ───────────────────────────── */

function detailStatRows(stats: PlayerStats): string {
  return STAT_LABELS.map((s) => {
    const v = stats[s.key];
    return `<div class="stat-row"><span>${s.label}</span><div class="stat-track"><i style="width:${v}%"></i></div><b>${v}</b></div>`;
  }).join('');
}

export function openPlayerDetail(playerId: string): void {
  const player = getPlayer(playerId);
  if (!player) return;
  const save = getSave();
  const owned = !!save.dex[player.id];
  if (!owned) {
    openOverlay(`<div class="detail">
      <div class="detail-head"><span>PLAYER FILE / NO.${String(PLAYER_NUMBER.get(player.id) ?? 0).padStart(3, '0')}</span><button class="icon-btn tiny" data-close aria-label="关闭">${icon('x', 'w-4 h-4')}</button></div>
      <div class="detail-locked-wrap">
        <div class="detail-card">${cardHTML(player, { big: true, owned: false, interactive: false })}</div>
        <div class="detail-main">
          <h2>未解锁选手</h2>
          <p class="detail-sub">${player.region} · ${ROLE_META[player.role].label} · ${rankText(player.id)}</p>
          <div class="detail-lockbox">${icon('lock', 'w-4 h-4')}<span>这张卡还没有加入图鉴。开包，或用重复卡合成卡包后，就能看到完整档案。</span></div>
          <div class="detail-actions"><a class="btn primary" href="#/home" data-close>去开包</a><a class="btn ghost" href="#/dex" data-close>去图鉴</a></div>
        </div>
      </div>
    </div>`);
    return;
  }

  const stats = getStats(player.id);
  const entry = save.dex[player.id];
  const fav = isFavorite(player.id);
  const lineups = LINEUPS.filter((l) => l.requires.includes(player.id));
  openOverlay(`<div class="detail">
    <div class="detail-head"><span>PLAYER FILE / NO.${String(PLAYER_NUMBER.get(player.id) ?? 0).padStart(3, '0')}</span><button class="icon-btn tiny" data-close aria-label="关闭">${icon('x', 'w-4 h-4')}</button></div>
    <div class="detail-scroll">
      <div class="detail-card">${cardHTML(player, { big: true, owned: true, showActions: false, interactive: false })}</div>
      <div class="detail-main">
        <h2>${player.name}</h2>
        <p class="detail-sub">${player.realName} · ${teamMeta(player.team).name} · ${player.region} · ${ROLE_META[player.role].label}</p>
        <div class="detail-actions">
          <button class="btn small ${fav ? 'primary' : 'ghost'}" data-act="fav" data-player="${player.id}">${icon('heart', 'w-4 h-4')}${fav ? '已收藏' : '收藏'}</button>
          <button class="btn small ghost" data-act="share" data-player="${player.id}">${icon('share', 'w-4 h-4')}分享</button>
          <button class="btn small ghost" data-act="wiki" data-player="${player.id}">${icon('external', 'w-4 h-4')}Wiki</button>
        </div>
        <div class="detail-radar">${radarHTML(stats, true)}<div class="detail-statlist">${detailStatRows(stats)}</div></div>
        ${player.bio ? `<p class="detail-bio">${player.bio}</p>` : ''}
        <section class="detail-section"><h3>主要荣誉</h3><ul>${player.titles.map((t) => `<li>${t}</li>`).join('') || '<li>暂无记录</li>'}</ul></section>
        <section class="detail-section"><h3>招牌英雄</h3><div class="champ-row">${player.champs.map((c) => `<span>${c}</span>`).join('')}</div></section>
        <section class="detail-section"><h3>相关阵容</h3><div class="lineup-links">${lineups.map((l) => `<span>${l.name}</span>`).join('') || '<span class="muted">暂无</span>'}</div></section>
        <div class="detail-tags">${tagsFor(player).map((t) => `<span>${t}</span>`).join('')}</div>
        <p class="detail-foot">持有 ${entry?.count ?? 1} 张 · 首次获得 ${entry ? new Date(entry.firstAt).toLocaleDateString('zh-CN') : '—'} · 数据截至 2024 赛季</p>
      </div>
    </div>
  </div>`, { wide: true });
}

/* ───────────────────────────── 卡片交互 ───────────────────────────── */

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/** 全局委托：返回 true 表示这次点击已被卡片动作消费 */
export function handleCardAction(target: HTMLElement): boolean {
  const act = target.closest<HTMLElement>('[data-act]');
  if (!act) return false;
  const playerId = act.dataset.player ?? act.closest<HTMLElement>('[data-player]')?.dataset.player;
  if (!playerId) return false;
  const player = getPlayer(playerId);
  if (!player) return false;
  const kind = act.dataset.act;

  if (kind === 'wiki') {
    const slug = encodeURIComponent(player.name.replace(/ /g, '_'));
    window.open(`https://lol.fandom.com/wiki/${slug}`, '_blank', 'noopener');
    return true;
  }

  if (kind === 'fav') {
    const on = toggleFavorite(playerId);
    document.querySelectorAll<HTMLElement>(`[data-act="fav"][data-player="${playerId}"]`).forEach((btn) => {
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', String(on));
      if (btn.classList.contains('btn')) {
        btn.innerHTML = `${icon('heart', 'w-4 h-4')}${on ? '已收藏' : '收藏'}`;
        btn.classList.toggle('primary', on);
        btn.classList.toggle('ghost', !on);
      }
    });
    toast(on ? `已收藏 ${player.name}` : `已取消收藏 ${player.name}`, 'success');
    return true;
  }

  if (kind === 'share') {
    const text = `我在 RiftGacha 收藏了 ${player.name}（${player.rarity} · ${player.ovr} OVR）！峡谷抽卡，收集 114 位职业选手。`;
    void copyText(text).then((ok) => {
      if (ok) {
        patchSave((s) => { s.stats.shares += 1; });
        toast('分享文案已复制', 'success');
      } else {
        toast('复制失败，请手动复制', 'error');
      }
    });
    return true;
  }
  return false;
}

export { closeOverlay };
