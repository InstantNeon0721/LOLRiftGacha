import {
  ACHIEVEMENTS,
  ACHIEVEMENT_CATEGORY_LABELS,
  achievementCategory,
  achievementProgress,
  achievementXp,
  type AchievementCategory,
  type AchievementCtx,
} from '../data/achievements';
import {
  LINEUPS,
  LINEUP_CATEGORY_META,
  LINEUP_CATEGORY_ORDER,
  type LineupDef,
} from '../data/lineups';
import { getPlayer } from '../data/players';
import { ownsPlayer } from '../data/versions';
import { getSave } from '../core/persistence';
import { icon } from '../ui/icons';
import { updateShell } from '../ui/shell';

type TrophyFilter =
  | 'all'
  | 'near'
  | 'done'
  | 'todo'
  | 'lineup'
  | AchievementCategory;

const FILTERS: { id: TrophyFilter; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'near', label: '快达成' },
  { id: 'done', label: '已达成' },
  { id: 'todo', label: '未达成' },
  { id: 'lineup', label: '阵容羁绊' },
  ...Object.entries(ACHIEVEMENT_CATEGORY_LABELS)
    .filter(([id]) => id !== 'lineup')
    .map(([id, label]) => ({ id: id as AchievementCategory, label })),
];

let filter: TrophyFilter = 'all';

function ctx(): AchievementCtx {
  const save = getSave();
  return { save, dexCount: Object.keys(save.dex).length, activeLineups: save.lineups.length };
}

function achievementRatio(id: string): number {
  const def = ACHIEVEMENTS.find((a) => a.id === id);
  if (!def) return 0;
  const p = achievementProgress(def, ctx());
  return p.cur / Math.max(1, p.total);
}

function achievementsFor(): typeof ACHIEVEMENTS {
  const save = getSave();
  if (filter === 'lineup') return [];
  if (filter === 'near') {
    return ACHIEVEMENTS.filter((a) => !save.achievements[a.id] && (a.progress ? achievementRatio(a.id) >= 0.5 : false));
  }
  if (filter === 'done') return ACHIEVEMENTS.filter((a) => !!save.achievements[a.id]);
  if (filter === 'todo') return ACHIEVEMENTS.filter((a) => !save.achievements[a.id]);
  if (filter === 'all') return ACHIEVEMENTS.slice();
  return ACHIEVEMENTS.filter((a) => achievementCategory(a) === filter);
}

function ownedCount(l: LineupDef): number {
  const dex = getSave().dex;
  return l.requiredPlayers.filter((id) => ownsPlayer(dex, id)).length;
}

function lineupsFor(): LineupDef[] {
  const save = getSave();
  let list = LINEUPS.slice();
  if (filter === 'done') list = list.filter((l) => save.lineups.includes(l.id));
  else if (filter === 'todo') list = list.filter((l) => !save.lineups.includes(l.id));
  else if (filter === 'near') {
    list = list.filter((l) => {
      const total = l.requiredPlayers.length;
      const owned = ownedCount(l);
      return !save.lineups.includes(l.id) && owned < total && owned >= Math.max(2, Math.ceil(total * 0.6));
    });
  } else if (filter !== 'lineup' && filter !== 'all') {
    list = [];
  }
  return list;
}

function isCategoryFilter(): boolean {
  return filter !== 'all' && filter !== 'near' && filter !== 'done' && filter !== 'todo' && filter !== 'lineup';
}

function achSectionHtml(): string {
  const list = achievementsFor();
  if (!list.length) {
    return `<div class="empty-state">${icon('check', 'w-6 h-6')}<b>这一类已经全部完成</b><span>去开包或看看其他分类。</span></div>`;
  }
  const save = getSave();
  return `<div class="ach-list">${list.map((a) => {
    const done = !!save.achievements[a.id];
    const p = achievementProgress(a, ctx());
    const pct = done ? 100 : Math.round((p.cur / Math.max(1, p.total)) * 100);
    return `<article class="ach-card ${done ? 'done' : ''}">
      <span class="ach-icon">${icon(a.icon, 'w-6 h-6')}</span>
      <div class="ach-body">
        <div class="ach-title"><b>${a.name}</b><span class="ach-xp">${icon('spark', 'w-3 h-3')}经验 +${achievementXp(a)} 格</span></div>
        <p>${a.desc}</p>
        <div class="progress thin"><i style="width:${pct}%"></i></div>
        <div class="ach-meta"><span>${icon('coins', 'w-3 h-3')}${a.gold} 金币</span></div>
      </div>
      <span class="ach-state">${done ? icon('check', 'w-4 h-4') : `${p.cur}/${p.total}`}</span>
    </article>`;
  }).join('')}</div>`;
}

function lineupCardHtml(l: LineupDef): string {
  const save = getSave();
  const owned = ownedCount(l);
  const done = save.lineups.includes(l.id);
  const missing = l.requiredPlayers.length - owned;
  const cat = LINEUP_CATEGORY_META[l.category];
  const chips = l.requiredPlayers.map((id) => {
    const p = getPlayer(id);
    const name = p?.name ?? id;
    const role = p?.role ?? '';
    const has = ownsPlayer(save.dex, id);
    const inner = `<i>${role}</i>${name}${has ? icon('check', 'w-2.5 h-2.5') : ''}`;
    return has
      ? `<button type="button" class="lu-chip owned" data-player="${id}" title="${name} · 已拥有">${inner}</button>`
      : `<span class="lu-chip missing" title="${name} · 未拥有">${inner}</span>`;
  }).join('');
  return `<article class="lineup-card ${done ? 'done' : ''}" style="--lineup:${l.color};--cat:${cat.color}">
    <div class="lineup-top">
      <span class="lineup-cat">${cat.label}</span>
      <span class="lineup-tag">${l.tag}</span>
      <span class="lineup-state">${done ? '已达成' : `${owned} / ${l.requiredPlayers.length}`}</span>
    </div>
    <div class="lineup-title"><b>${l.name}</b><small>${l.subtitle}</small></div>
    <p class="lineup-desc">${l.desc}</p>
    <div class="lineup-members">${chips}</div>
    <div class="lineup-progress">
      <div class="progress"><i style="width:${(owned / l.requiredPlayers.length) * 100}%"></i></div>
      <span>${done ? '已集齐' : `还差 ${missing} 人`}</span>
    </div>
    <p class="lineup-reward">
      ${icon('coins', 'w-3.5 h-3.5')}${l.gold} 金币
      · ${icon('gem', 'w-3.5 h-3.5')}${l.essence} 精粹
      · ${icon('spark', 'w-3.5 h-3.5')}${l.xp} XP
      ${done ? ' · 奖励已发放' : ''}
    </p>
  </article>`;
}

function lineupsSectionHtml(): string {
  const list = lineupsFor();
  if (!list.length) {
    return `<div class="empty-state">${icon('trophy', 'w-6 h-6')}<b>暂时没有符合条件的阵容</b><span>去开包，把同一套阵容的选手凑齐。</span></div>`;
  }
  const save = getSave();
  const groups = LINEUP_CATEGORY_ORDER.map((cat) => ({
    cat,
    defs: list.filter((l) => l.category === cat && (filter !== 'near' || true)),
  })).filter((g) => g.defs.length);
  return groups.map((g) => {
    const meta = LINEUP_CATEGORY_META[g.cat];
    const done = g.defs.filter((l) => save.lineups.includes(l.id)).length;
    return `<section class="lineup-group">
      <div class="lineup-group-head">
        <span class="lineup-cat">${meta.label}</span>
        <b>${g.defs.length} 套</b>
        <small>${done} / ${g.defs.length} 已达成</small>
      </div>
      <div class="lineup-list">${g.defs.map(lineupCardHtml).join('')}</div>
    </section>`;
  }).join('');
}

function bodyHtml(): string {
  const isCategory = isCategoryFilter();
  const showAch = filter !== 'lineup';
  const showLineups = !isCategory;
  const achCount = achievementsFor().length;
  const lineupCount = lineupsFor().length;
  return `
    ${showAch ? `
      <section class="trophy-section">
        <div class="section-head tight"><div><span class="eyebrow">ACHIEVEMENTS</span><h2>成就</h2></div><span class="dex-pct">${achCount} 项</span></div>
        ${achSectionHtml()}
      </section>` : ''}
    ${showLineups ? `
      <section class="trophy-section">
        <div class="section-head tight"><div><span class="eyebrow">LINEUPS</span><h2>阵容羁绊</h2></div><span class="dex-pct">${lineupCount} 套</span></div>
        ${lineupsSectionHtml()}
      </section>` : ''}`;
}

export const trophiesView = {
  render(): string {
    const save = getSave();
    const done = Object.keys(save.achievements).length;
    const pct = Math.round((done / ACHIEVEMENTS.length) * 100);
    return `<div class="trophies">
      <header class="trophy-head">
        <div class="section-head tight">
          <div><span class="eyebrow">TROPHIES / 奖杯</span><div class="trophy-title"><h1>奖杯</h1><b>${done} / ${ACHIEVEMENTS.length}</b></div></div>
          <span class="dex-pct">${pct}%</span>
        </div>
        <p class="dex-sub">每条奖杯分好几档，越往后越难；达成即自动加经验，每升一级送一个宝箱。</p>
        <div class="progress big"><i style="width:${pct}%"></i></div>
        <p class="dex-sub">已解锁 <b>${done}</b> / ${ACHIEVEMENTS.length} 项成就 · 已激活 ${save.lineups.length} / ${LINEUPS.length} 套阵容</p>
      </header>
      <div class="seg-tabs scroll" role="tablist">
        ${FILTERS.map((f) => `<button class="seg ${filter === f.id ? 'active' : ''}" data-trophy-filter="${f.id}">${f.label}</button>`).join('')}
      </div>
      <div data-trophy-list>${bodyHtml()}</div>
    </div>`;
  },

  mount(root: HTMLElement): void {
    if (root.dataset.trophyBound === '1') return;
    root.dataset.trophyBound = '1';
    root.addEventListener('click', (e) => {
      const tab = (e.target as HTMLElement).closest<HTMLElement>('[data-trophy-filter]');
      if (!tab?.dataset.trophyFilter) return;
      filter = tab.dataset.trophyFilter as TrophyFilter;
      root.querySelectorAll<HTMLElement>('[data-trophy-filter]').forEach((el) => el.classList.toggle('active', el.dataset.trophyFilter === filter));
      const list = root.querySelector<HTMLElement>('[data-trophy-list]');
      if (list) list.innerHTML = bodyHtml();
      updateShell();
    });
  },
};
