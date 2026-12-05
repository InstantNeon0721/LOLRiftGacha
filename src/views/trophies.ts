import {
  ACHIEVEMENTS,
  ACHIEVEMENT_CATEGORY_LABELS,
  achievementCategory,
  achievementProgress,
  achievementXp,
  type AchievementCategory,
  type AchievementCtx,
} from '../data/achievements';
import { LINEUPS } from '../data/lineups';
import { getPlayer } from '../data/players';
import { ownsPlayer } from '../data/versions';
import { getSave } from '../core/persistence';
import { icon } from '../ui/icons';
import { updateShell } from '../ui/shell';

type TrophyFilter = 'all' | 'near' | AchievementCategory;

const FILTERS: { id: TrophyFilter; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'near', label: '快达成' },
  ...Object.entries(ACHIEVEMENT_CATEGORY_LABELS).map(([id, label]) => ({ id: id as AchievementCategory, label })),
];

let filter: TrophyFilter = 'all';

function ctx(): AchievementCtx {
  const save = getSave();
  return { save, dexCount: Object.keys(save.dex).length, activeLineups: save.lineups.length };
}

function nearRatio(id: string): number {
  return achievementProgress(ACHIEVEMENTS.find((a) => a.id === id)!, ctx()).cur /
    Math.max(1, achievementProgress(ACHIEVEMENTS.find((a) => a.id === id)!, ctx()).total);
}

function achHTML(): string {
  const c = ctx();
  const save = c.save;
  let list = ACHIEVEMENTS.slice();
  if (filter === 'near') {
    list = list.filter((a) => !save.achievements[a.id] && (a.progress ? nearRatio(a.id) >= 0.5 : false));
  } else if (filter !== 'all') {
    list = list.filter((a) => achievementCategory(a) === filter);
  }
  if (filter === 'lineup') return lineupHTML();
  if (!list.length) {
    return `<div class="empty-state">${icon('check', 'w-6 h-6')}<b>这一类已经全部完成</b><span>去开包或看看其他分类。</span></div>`;
  }
  return `<div class="ach-list">${list.map((a) => {
    const done = !!save.achievements[a.id];
    const p = achievementProgress(a, c);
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

function lineupHTML(): string {
  const save = getSave();
  const list = LINEUPS.filter((l) => {
    if (filter !== 'near') return true;
    const owned = l.requires.filter((id) => ownsPlayer(save.dex, id)).length;
    return !save.lineups.includes(l.id) && owned >= 3;
  });
  if (!list.length) return `<div class="empty-state">${icon('trophy', 'w-6 h-6')}<b>暂无接近完成的阵容</b><span>先收集同一套阵容的 3 位以上选手。</span></div>`;
  return `<div class="lineup-list">${list.map((l) => {
    const owned = l.requires.filter((id) => ownsPlayer(save.dex, id)).length;
    const done = save.lineups.includes(l.id);
    return `<article class="lineup-card ${done ? 'done' : ''}" style="--lineup:${l.color}">
      <div class="lineup-top"><span class="lineup-tag">${l.tag}</span><span class="lineup-state">${done ? '已激活' : `${owned}/${l.requires.length}`}</span></div>
      <b>${l.name}</b>
      <small>${l.subtitle}</small>
      <div class="lineup-members">
        ${l.requires.map((id) => {
          const p = getPlayer(id);
          const has = ownsPlayer(save.dex, id);
          return `<button class="lu-member ${has ? 'owned' : ''}" ${has ? `data-player="${id}"` : 'disabled'} title="${p?.name ?? id}">
            <span>${has ? (p?.name.slice(0, 2).toUpperCase() ?? '??') : '?'}</span>
            <i>${p?.role ?? ''}</i>
            ${has ? `<em>${icon('check', 'w-3 h-3')}</em>` : ''}
          </button>`;
        }).join('')}
      </div>
      <div class="progress"><i style="width:${(owned / l.requires.length) * 100}%"></i></div>
      <p class="lineup-reward">${icon('coins', 'w-3.5 h-3.5')}${l.gold} 金币 · ${icon('spark', 'w-3.5 h-3.5')}200 XP${done ? ' · 已发放' : ''}</p>
    </article>`;
  }).join('')}</div>`;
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
      <div data-trophy-list>${achHTML()}</div>
    </div>`;
  },

  mount(root: HTMLElement): void {
    const list = root.querySelector<HTMLElement>('[data-trophy-list]');
    root.addEventListener('click', (e) => {
      const tab = (e.target as HTMLElement).closest<HTMLElement>('[data-trophy-filter]');
      if (!tab?.dataset.trophyFilter) return;
      filter = tab.dataset.trophyFilter as TrophyFilter;
      root.querySelectorAll<HTMLElement>('[data-trophy-filter]').forEach((el) => el.classList.toggle('active', el.dataset.trophyFilter === filter));
      if (list) list.innerHTML = achHTML();
      updateShell();
    });
  },
};
