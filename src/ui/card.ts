import { RARITY_META, ROLE_META, TEAMS, flagEmoji } from '../data/meta';
import { LINEUPS } from '../data/lineups';
import { getPlayer } from '../data/players';
import type { PlayerStats, PlayerVersion, Rarity } from '../data/types';
import {
  PLAYER_VERSION_COUNT,
  VERSION_BY_ID,
  getVersion,
  latestVersion,
  peakVersion,
  versionNo,
  versionRank,
  versionsOf,
} from '../data/versions';
import { getSave, patchSave } from '../core/persistence';
import { isFavorite, toggleFavorite } from '../core/engine';
import { closeOverlay, openOverlay, toast } from './shell';
import { icon } from './icons';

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

const TEAM_COLORS = ['#3f5f9f', '#a8433e', '#2f7d62', '#8a5a2b', '#6b4f9e', '#b8860b', '#2f6d8a', '#7a3f5f'];

function shortTeam(team: string): string {
  const words = team.split(/[\s._-]+/).filter(Boolean);
  if (words.length >= 2) {
    const acronym = words.map((w) => w[0]).join('').toUpperCase();
    if (acronym.length >= 2) return acronym.slice(0, 4);
  }
  return (team.replace(/[^A-Za-z0-9]/g, '').slice(0, 3) || team.slice(0, 3)).toUpperCase();
}

function teamColor(team: string): string {
  let h = 0;
  for (const ch of team) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TEAM_COLORS[h % TEAM_COLORS.length] ?? '#3f3a2f';
}

export function teamMeta(team: string): { short: string; name: string; color: string } {
  return TEAMS[team] ?? { short: shortTeam(team), name: team, color: teamColor(team) };
}

export function rankText(versionId: string): string {
  const rank = versionRank(versionId) || PLAYER_VERSION_COUNT;
  const pct = (rank / PLAYER_VERSION_COUNT) * 100;
  return `#${rank} · Top ${pct < 0.1 ? '0.1' : pct.toFixed(1)}%`;
}

function champText(version: PlayerVersion): string {
  const champs = version.champs.filter((c) => c && !c.includes('待补充')).slice(0, 3);
  return champs.length ? `招牌 · ${champs.join(' / ')}` : '招牌英雄待补充';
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

function tagsFor(version: PlayerVersion): string[] {
  const tags = [
    `[${version.rarity}] ${ROLE_META[version.role].label}`,
    `[${version.rarity}] ${version.region}`,
  ];
  const first = version.titles[0];
  if (first) tags.push(first.replace(/S\d+\s*\/?\s*/g, '').replace(/冠军|亚军/, '').trim() || '选手卡');
  return tags.slice(0, 3);
}

function statRarity(value: number): Rarity {
  if (value >= 90) return 'UR';
  if (value >= 82) return 'SSR';
  if (value >= 72) return 'SR';
  if (value >= 62) return 'R';
  return 'N';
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
export function cardHTML(version: PlayerVersion, opts: CardOptions = {}): string {
  const player = getPlayer(version.playerId);
  if (!player) return '';
  const save = getSave();
  const owned = opts.owned ?? !!save.dex[version.id];
  const count = opts.count ?? save.dex[version.id]?.count ?? 0;
  const meta = RARITY_META[version.rarity];
  const team = teamMeta(version.team);
  const num = versionNo(version.id);
  const interactive = opts.interactive !== false;
  const style = `--accent:${meta.color};--soft:${meta.soft};--team:${team.color}`;
  const attr = interactive ? ` data-version="${version.id}" data-player="${player.id}"` : '';

  if (!owned) {
    return `<article class="pcard is-locked ${opts.big ? 'is-big' : ''}"${attr} style="${style}">
      <div class="scout-top"><span>NO.${num}</span><span>SCOUT DRAFT</span></div>
      <div class="scout-mark">${icon('lock', 'w-6 h-6')}</div>
      <div class="scout-body">
        <span class="scout-rar">${version.rarity} · ${version.year}</span>
        <strong>未解锁</strong>
        <span>${version.region} / ${ROLE_META[version.role].label}</span>
        <span>${rankText(version.id)}</span>
      </div>
      <div class="scout-foot"><span>开包或合成后解锁</span><span>NO.${num}</span></div>
    </article>`;
  }

  const stats = version.stats;
  const fav = isFavorite(version.id);
  const actions = opts.showActions === false
    ? ''
    : `<div class="pcard-tools">
        <button class="pc-tool" data-act="wiki" data-player="${player.id}" title="Leaguepedia 词条" aria-label="Leaguepedia 词条">${icon('book', 'w-3.5 h-3.5')}</button>
        <button class="pc-tool" data-act="share" data-version="${version.id}" data-player="${player.id}" title="分享这张卡" aria-label="分享这张卡">${icon('share', 'w-3.5 h-3.5')}</button>
        <button class="pc-tool ${fav ? 'on' : ''}" data-act="fav" data-version="${version.id}" data-player="${player.id}" aria-pressed="${fav}" title="收藏" aria-label="收藏">${icon('heart', 'w-3.5 h-3.5')}</button>
      </div>`;

  return `<article class="pcard r-${version.rarity} ${opts.big ? 'is-big' : ''} ${opts.compact ? 'is-compact' : ''}"${attr} style="${style}">
    <header class="pcard-top">
      <span class="pcard-no">NO.${num}</span>
      ${opts.isNew ? '<span class="pcard-new">NEW!</span>' : ''}
      ${actions}
    </header>

    <div class="pcard-rating">
      <span class="pcard-ovr">${version.ovr}<small>OVR</small></span>
      <span class="pcard-stars" style="color:${meta.color}">${'★'.repeat(meta.stars)}<i>${'★'.repeat(5 - meta.stars)}</i></span>
      <span class="pcard-rar">${version.rarity}</span>
    </div>

    <div class="pcard-ident">
      <div class="pcard-mono" style="--mono:${team.color}">${monogram(player.name)}</div>
      <div class="pcard-name"><strong>${player.name}</strong><span>${player.realName}</span></div>
      ${player.country ? `<span class="pcard-flag" title="${player.country}">${flagEmoji(player.country)}</span>` : ''}
    </div>

    <div class="pcard-meta">
      <span class="pc-team">${team.short}</span>
      <span>${version.region}</span>
      <span>${ROLE_META[version.role].label}</span>
      <span class="pc-year">${version.year}</span>
    </div>

    <div class="pcard-radar">${radarHTML(stats)}</div>

    <div class="pcard-tags">${tagsFor(version).map((t) => `<span>${t}</span>`).join('')}</div>
    <div class="pcard-champs">${champText(version)}</div>

    <footer class="pcard-foot">
      <span>${rankText(version.id)}</span>
      <span>${version.titles.length} 项荣誉${count > 1 ? ` · ×${count}` : ''}</span>
    </footer>
  </article>`;
}

/** 图鉴三列小卡：满色稀有度底、OVR、星级、年份、姓名与三项数据 */
export function miniCardHTML(version: PlayerVersion, owned: boolean): string {
  const player = getPlayer(version.playerId);
  if (!player) return '';
  const meta = RARITY_META[version.rarity];
  const team = teamMeta(version.team);
  const stats = version.stats;
  const num = versionNo(version.id);
  const stars = '★'.repeat(meta.stars);
  if (!owned) {
    return `<button class="dcard is-locked r-${version.rarity}" data-version="${version.id}" data-player="${player.id}" style="--accent:${meta.color}" aria-label="未解锁的 ${version.year} ${player.name}">
      <div class="dc-top"><span>NO.${num}</span><span class="dc-rar">${version.rarity}</span></div>
      <span class="dc-lock">${icon('lock', 'w-5 h-5')}</span>
      <div class="dc-locked-info"><b>${version.year}</b><span>${version.region} · ${ROLE_META[version.role].label}</span><small>SCOUT DRAFT</small></div>
    </button>`;
  }
  return `<button class="dcard r-${version.rarity}" data-version="${version.id}" data-player="${player.id}" style="--accent:${meta.color}" aria-label="${version.year} ${player.name}，${version.ovr} OVR">
    <div class="dc-top"><span>NO.${num}</span><span class="dc-rar">${version.rarity}</span></div>
    <div class="dc-rating"><b>${version.ovr}</b><span>OVR</span></div>
    <div class="dc-stars">${stars}</div>
    <div class="dc-era">${version.year} · 生涯</div>
    <h4>${player.name}</h4>
    <p>${team.short} · ${player.country}</p>
    <div class="dc-stats">
      <span><i>线</i>${stats.lane}</span>
      <span><i>赛</i>${stats.major}</span>
      <span><i>团</i>${stats.team}</span>
    </div>
  </button>`;
}

/** 大号展示卡：翻牌页与详情页共用 */
export function showcaseHTML(version: PlayerVersion, opts: { isNew?: boolean } = {}): string {
  const player = getPlayer(version.playerId);
  if (!player) return '';
  const meta = RARITY_META[version.rarity];
  const team = teamMeta(version.team);
  const stats = version.stats;
  const num = versionNo(version.id);
  const stars = `${'★'.repeat(meta.stars)}<i>${'★'.repeat(5 - meta.stars)}</i>`;
  const orbit = STAT_LABELS.map((s, i) => {
    const value = stats[s.key];
    const rar = statRarity(value);
    return `<div class="orbit-item o${i}"><span>${s.label}</span><b>${value}</b><em class="mini-rar r-${rar}">${rar}</em></div>`;
  }).join('');
  const tags = [
    `[${version.rarity}] ${ROLE_META[version.role].label}`,
    `[${version.rarity}] ${version.region}`,
    ...(player.country ? [`[${version.rarity}] ${player.country}`] : []),
  ];
  return `<article class="one-card-inner r-${version.rarity}" style="--accent:${meta.color};--soft:${meta.soft};--team:${team.color}">
    ${version.rarity === 'UR' ? '<span class="one-holo" aria-hidden="true"></span><span class="one-glare" aria-hidden="true"></span>' : version.rarity === 'SSR' ? '<span class="one-gold" aria-hidden="true"></span>' : ''}
    <header class="one-top">
      <div class="one-toprow">
        <div class="one-topl"><span>NO.${num}</span>${opts.isNew ? '<span class="one-new">NEW!</span>' : ''}</div>
        <div class="one-tools">
          <button class="one-tool" data-act="wiki" data-player="${player.id}" title="Leaguepedia 词条" aria-label="Leaguepedia 词条">${icon('book', 'w-3 h-3')}</button>
          <button class="one-tool" data-act="share" data-version="${version.id}" data-player="${player.id}" title="分享这张卡" aria-label="分享这张卡">${icon('share', 'w-3 h-3')}</button>
          <button class="one-tool ${isFavorite(version.id) ? 'on' : ''}" data-act="fav" data-version="${version.id}" data-player="${player.id}" title="收藏" aria-label="收藏">${icon('heart', 'w-3 h-3')}</button>
        </div>
      </div>
      <div class="one-headline">
        <span class="one-ovr">${version.ovr}<small>OVR</small></span>
        <div class="one-name"><strong>${player.name}</strong><span title="${team.name}">${team.short}${player.country ? ` · ${player.country}` : ''}</span></div>
        ${player.country ? `<span class="one-flag">${flagEmoji(player.country)}</span>` : ''}
      </div>
      <div class="one-subline">
        <span class="one-rar">${version.rarity}</span>
        <span class="one-stars">${stars}</span>
        <span class="one-era">${version.year} · 生涯</span>
      </div>
    </header>
    <div class="one-body">
      <div class="one-ident">${player.realName} · ${version.region} · ${ROLE_META[version.role].label}</div>
      <div class="one-boxes">
        <div><span>主要荣誉</span><b>${version.titles.length}</b></div>
        <div><span>全池排名</span><b>${rankText(version.id)}</b></div>
        <div><span>当前状态</span><b>${version.status === 'active' ? '现役' : '退役'}</b></div>
      </div>
      <div class="one-radar">
        <div class="one-radar-svg">${radarHTML(stats)}</div>
        ${orbit}
      </div>
      <div class="one-tags">${tags.map((t) => `<span>${t}</span>`).join('')}</div>
      <div class="one-champs">${champText(version)}</div>
      ${version.comment ? `<div class="one-comment"><span>传奇评语</span><p>${version.comment}</p></div>` : ''}
    </div>
  </article>`;
}

/* ───────────────────────────── 详情 ───────────────────────────── */

function resolveVersion(id: string): PlayerVersion | undefined {
  return VERSION_BY_ID.get(id) ?? latestVersion(id) ?? peakVersion(id);
}

/** 详情大卡：UR 随鼠标/触控做轻微 3D 视差，流光层跟随指针反光。 */
function enableCardTilt(card: HTMLElement): void {
  if (document.body.classList.contains('reduce-motion')) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let raf = 0;
  const reset = (): void => {
    card.classList.remove('tilting');
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
    card.style.setProperty('--mx', '50%');
    card.style.setProperty('--my', '30%');
  };
  const move = (e: PointerEvent): void => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5));
      const py = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5));
      card.classList.add('tilting');
      card.style.setProperty('--ry', `${(px * 14).toFixed(2)}deg`);
      card.style.setProperty('--rx', `${(-py * 10).toFixed(2)}deg`);
      card.style.setProperty('--mx', `${((px + 0.5) * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${((py + 0.5) * 100).toFixed(1)}%`);
    });
  };
  card.addEventListener('pointermove', move);
  card.addEventListener('pointerleave', reset);
  card.addEventListener('pointercancel', reset);
}

export function openPlayerDetail(idOrVersionId: string): void {
  const current = resolveVersion(idOrVersionId);
  if (!current) return;
  const player = getPlayer(current.playerId);
  if (!player) return;
  const save = getSave();
  const versions = versionsOf(player.id).sort((a, b) => a.year - b.year);
  const ownedVersions = versions.filter((v) => !!save.dex[v.id]);
  if (ownedVersions.length === 0) {
    openOverlay(`<div class="detail">
      <div class="detail-head"><span>PLAYER FILE / NO.${versionNo(current.id)}</span><button class="icon-btn tiny" data-close aria-label="关闭">${icon('x', 'w-4 h-4')}</button></div>
      <div class="detail-locked-wrap">
        <div class="detail-card">${cardHTML(current, { big: true, owned: false, interactive: false })}</div>
        <div class="detail-main">
          <h2>未解锁选手</h2>
          <p class="detail-sub">${current.region} · ${ROLE_META[current.role].label} · ${current.team}</p>
          <div class="detail-lockbox">${icon('lock', 'w-4 h-4')}<span>这张卡还没有加入图鉴。开包，或用重复卡合成卡包后，就能看到完整赛季档案。</span></div>
          <div class="detail-actions"><a class="btn primary" href="#/home" data-close>去开包</a><a class="btn ghost" href="#/dex" data-close>去图鉴</a></div>
        </div>
      </div>
    </div>`);
    return;
  }

  const version = ownedVersions.some((v) => v.id === current.id) ? current : ownedVersions[ownedVersions.length - 1]!;
  const entry = save.dex[version.id];
  const lineups = LINEUPS.filter((l) => l.requiredPlayers.includes(player.id));
  const tabs = versions.map((v) => {
    const owned = !!save.dex[v.id];
    return `<button class="sv-tab ${v.id === version.id ? 'on' : ''}" ${owned ? `data-version-jump="${v.id}"` : 'disabled'} title="${v.year} ${owned ? '' : '未拥有'}">${v.year}</button>`;
  }).join('');
  openOverlay(`<div class="showcase-detail">
    <div class="showcase-head"><span>PLAYER FILE / NO.${versionNo(version.id)}</span><button class="icon-btn tiny" data-close aria-label="关闭">${icon('x', 'w-4 h-4')}</button></div>
    <div class="showcase-scroll">
      <div class="showcase-card">${showcaseHTML(version)}</div>
      ${versions.length > 1 ? `<div class="showcase-versions">${tabs}</div>` : ''}
      <div class="showcase-tabs">
        <span class="active">生涯 · ${version.team}</span>
        <span>${version.titles.length} 项荣誉</span>
        <span>持有 ×${entry?.count ?? 1}</span>
      </div>
      <button class="showcase-titles-btn" data-show-titles>${icon('list', 'w-4 h-4')}主要赛事前三战绩</button>
    </div>
    <button class="showcase-close" data-close>关闭</button>
    <div class="showcase-titles" hidden>
      <div class="st-head"><b>${player.name} · 选手档案</b><button class="icon-btn tiny" data-close-titles aria-label="关闭">${icon('x', 'w-4 h-4')}</button></div>
      <ol>${(version.titles.length ? version.titles.slice(0, 3) : ['该赛季暂无主要冠军记录']).map((t, i) => `<li><span class="st-medal">${icon(i === 0 ? 'trophy' : 'medal', 'w-4 h-4')}</span><b>${t}</b><em>${teamMeta(version.team).short}</em></li>`).join('')}</ol>
      ${player.bio ? `<p class="st-quote">「${player.bio}」</p>` : ''}
      <div class="st-lineups"><span>相关阵容</span>${lineups.map((l) => `<em>${l.name}</em>`).join('') || '<em>暂无</em>'}</div>
    </div>
  </div>`, { wide: true, className: 'showcase-panel' });

  const root = document.getElementById('overlay-root');
  if (version.rarity === 'UR') {
    const bigCard = root?.querySelector<HTMLElement>('.showcase-card .one-card-inner');
    if (bigCard) enableCardTilt(bigCard);
  }
  const pop = root?.querySelector<HTMLElement>('.showcase-titles');
  root?.querySelector('[data-show-titles]')?.addEventListener('click', () => pop?.removeAttribute('hidden'));
  root?.querySelector('[data-close-titles]')?.addEventListener('click', () => pop?.setAttribute('hidden', ''));
  root?.querySelectorAll<HTMLElement>('[data-version-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.versionJump;
      if (id) {
        closeOverlay();
        openPlayerDetail(id);
      }
    });
  });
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
  const holder = act.closest<HTMLElement>('[data-version]');
  const playerId = act.dataset.player ?? holder?.dataset.player;
  const versionId = act.dataset.version ?? holder?.dataset.version;
  if (!playerId) return false;
  const player = getPlayer(playerId);
  if (!player) return false;
  const version = versionId ? getVersion(versionId) : latestVersion(playerId);
  const kind = act.dataset.act;

  if (kind === 'wiki') {
    const url = player.wikiUrl || `https://lol.fandom.com/wiki/${encodeURIComponent(player.name.replace(/ /g, '_'))}`;
    window.open(url, '_blank', 'noopener');
    return true;
  }

  if (kind === 'fav') {
    if (!version) return false;
    const on = toggleFavorite(version.id);
    document.querySelectorAll<HTMLElement>(`[data-act="fav"][data-version="${version.id}"]`).forEach((btn) => {
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', String(on));
      if (btn.classList.contains('btn')) {
        btn.innerHTML = `${icon('heart', 'w-4 h-4')}${on ? '已收藏' : '收藏'}`;
        btn.classList.toggle('primary', on);
        btn.classList.toggle('ghost', !on);
      }
    });
    toast(on ? `已收藏 ${player.name} · ${version.year}` : `已取消收藏 ${player.name} · ${version.year}`, 'success');
    return true;
  }

  if (kind === 'share') {
    if (!version) return false;
    const text = `我在 RiftGacha 收藏了 ${player.name}（${version.rarity} · ${version.ovr} OVR）！峡谷抽卡，收集每一位职业选手。`;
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
