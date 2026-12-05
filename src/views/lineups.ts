import { LINEUPS } from '../data/lineups';
import { getPlayer } from '../data/players';
import { ROLE_META } from '../data/meta';
import type { LineupDef } from '../data/lineups';
import type { Player } from '../data/types';
import { getSave } from '../core/persistence';
import { monogram } from '../ui/card';
import { icon } from '../ui/icons';
import { fmt, toast } from '../ui/shell';

type Filter = 'all' | 'on' | 'off';
let filter: Filter = 'all';

function lineupHTML(lineup: LineupDef, active: boolean, dex: Record<string, unknown>): string {
  const members = lineup.requires
    .map((id) => getPlayer(id))
    .filter((p): p is Player => !!p);
  const ownedCount = members.filter((p) => !!dex[p.id]).length;

  return `
  <article class="lineup-card ${active ? 'completed' : ''}" style="--lu-color:${lineup.color}">
    <div class="lu-banner"></div>
    <div class="lineup-head">
      <div>
        <h3>${lineup.name}</h3>
        <div class="lu-sub">${lineup.subtitle}</div>
      </div>
      <span class="lineup-status ${active ? 'on' : 'off'}">${active ? '已激活' : '未激活'}</span>
    </div>
    <p class="lineup-desc">${lineup.desc}</p>
    <div class="lineup-members">
      ${members
        .map((p) => {
          const owned = !!dex[p.id];
          return `<button class="lu-member ${owned ? 'owned' : ''}" data-player="${p.id}" title="${owned ? p.name : '未拥有'}">
            ${owned ? `<span class="lm-check">${icon('check', 'w-2.5 h-2.5')}</span>` : ''}
            <span class="lm-role">${ROLE_META[p.role].en}</span>
            <span class="lm-avatar">${owned ? monogram(p.name) : '?'}</span>
            <span class="lm-name ${owned ? '' : 'missing'}">${owned ? p.name : '未拥有'}</span>
          </button>`;
        })
        .join('')}
    </div>
    <div class="lineup-foot">
      <div class="lineup-reward">
        <span>${icon('coins', 'w-3 h-3')} ${fmt(lineup.gold)}</span>
        <span>${icon('gem', 'w-3 h-3')} ${lineup.essence}</span>
      </div>
      <span class="lineup-progress">${ownedCount}/${members.length} 位 · ${active ? '奖励已发放' : '集齐自动发放'}</span>
    </div>
  </article>`;
}

export const lineupsView = {
  render(): string {
    const save = getSave();
    const totalGold = LINEUPS.reduce((sum, l) => sum + l.gold, 0);
    const totalEssence = LINEUPS.reduce((sum, l) => sum + l.essence, 0);
    const list = LINEUPS.filter((l) => {
      const active = save.lineups.includes(l.id);
      if (filter === 'on') return active;
      if (filter === 'off') return !active;
      return true;
    });

    return `
    <div class="view-head">
      <div class="view-title">
        <span class="view-kicker">LINEUPS / 阵容羁绊</span>
        <h1>历史阵容</h1>
        <p>集齐同一套阵容的核心选手，即可激活羁绊并领取金币与精粹。共有 ${LINEUPS.length} 套阵容，全部集齐可获得 ${fmt(totalGold)} 金币与 ${totalEssence} 精粹。</p>
      </div>
      <div class="view-actions">
        <span class="badge" style="border-color:#1e7a56;color:#1e7a56">${save.lineups.length} / ${LINEUPS.length} 已激活</span>
        <a class="btn small" href="#/dex">${icon('album', 'w-4 h-4')} 查看图鉴</a>
      </div>
    </div>

    <div class="dex-toolbar" style="margin-bottom:18px">
      <div class="filter-group">
        <span class="label">状态</span>
        ${(
          [
            ['all', '全部阵容'],
            ['on', '已激活'],
            ['off', '未完成'],
          ] as [Filter, string][]
        )
          .map(([v, label]) => `<button class="chip ${filter === v ? 'on' : ''}" data-lineup-filter="${v}">${label}</button>`)
          .join('')}
      </div>
      <div style="margin-left:auto;display:flex;gap:8px;align-items:center;font-family:var(--font-mono);font-size:10px;color:var(--ink-faint)">
        ${icon('info', 'w-3 h-3')} 点击头像可查看选手详情
      </div>
    </div>

    <div class="lineup-grid">
      ${list.length > 0 ? list.map((l) => lineupHTML(l, save.lineups.includes(l.id), save.dex)).join('') : `<div class="empty" style="grid-column:1/-1"><span>${icon('users', 'w-8 h-8')}</span><strong>这里还没有阵容</strong><p>切换筛选，或去开包收集更多选手。</p></div>`}
    </div>`;
  },

  mount(root: HTMLElement): void {
    root.querySelectorAll<HTMLElement>('[data-lineup-filter]').forEach((chip) => {
      chip.addEventListener('click', () => {
        filter = (chip.dataset.lineupFilter ?? 'all') as Filter;
        const view = root.closest<HTMLElement>('.view');
        if (view) {
          view.innerHTML = lineupsView.render();
          lineupsView.mount(view);
        }
        if (filter === 'off') toast('未完成的阵容会显示缺少的选手', 'info');
      });
    });
  },
};
