import { RARITY_META, RARITY_ORDER, ROLE_META, REGION_META, ERA_META } from '../data/meta';
import { PLAYERS, PLAYER_NUMBER } from '../data/players';
import type { Player, Rarity, Role } from '../data/types';
import { getSave } from '../core/persistence';
import { collectionSummary } from '../core/engine';
import { cardHTML } from '../ui/card';
import { icon } from '../ui/icons';
import { sfx } from '../core/sounds';

type OwnedFilter = 'all' | 'yes' | 'no';
type SortMode = 'number' | 'ovr' | 'rarity' | 'name' | 'count';

const state = {
  q: '',
  rarities: new Set<Rarity>(),
  role: '' as Role | '',
  region: '',
  era: '',
  owned: 'all' as OwnedFilter,
  sort: 'number' as SortMode,
  limit: 30,
};

const SORTS: [SortMode, string][] = [
  ['number', '图鉴编号'],
  ['ovr', '评分从高到低'],
  ['rarity', '稀有度从高到低'],
  ['name', '名字 A-Z'],
  ['count', '持有数量最多'],
];

function filtered(): Player[] {
  const save = getSave();
  const q = state.q.trim().toLowerCase();
  const list = PLAYERS.filter((p) => {
    if (state.rarities.size > 0 && !state.rarities.has(p.rarity)) return false;
    if (state.role && p.role !== state.role) return false;
    if (state.region && p.region !== state.region) return false;
    if (state.era && p.era !== state.era) return false;
    const entry = save.dex[p.id];
    if (state.owned === 'yes' && !entry) return false;
    if (state.owned === 'no' && entry) return false;
    if (q) {
      const hay = [p.name, p.realName, p.id, p.team, p.region, p.role, ...p.tags, ...p.champs].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const order = (p: Player): number => PLAYER_NUMBER.get(p.id) ?? 999;
  list.sort((a, b) => {
    switch (state.sort) {
      case 'ovr':
        return b.ovr - a.ovr || order(a) - order(b);
      case 'rarity':
        return RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity) || order(a) - order(b);
      case 'name':
        return a.name.localeCompare(b.name, 'en');
      case 'count':
        return (save.dex[b.id]?.count ?? 0) - (save.dex[a.id]?.count ?? 0) || order(a) - order(b);
      default:
        return order(a) - order(b);
    }
  });
  return list;
}

function toolbarHTML(): string {
  const save = getSave();
  const summary = collectionSummary();

  const rarityChips = RARITY_ORDER.map((r) => {
    const on = state.rarities.has(r);
    const item = summary.byRarity[r];
    return `<button class="chip count ${on ? 'on' : ''}" data-rarity="${r}" style="${on ? '' : `border-color:${RARITY_META[r].color}55;color:${RARITY_META[r].color}`}">
      ${r} ${item.owned}/${item.total}
    </button>`;
  }).join('');

  const roleChips = (Object.keys(ROLE_META) as Role[])
    .map((r) => `<button class="chip ${state.role === r ? 'on' : ''}" data-role="${r}">${ROLE_META[r].label}</button>`)
    .join('');

  const ownedChips: [OwnedFilter, string][] = [
    ['all', '全部'],
    ['yes', '已拥有'],
    ['no', '未拥有'],
  ];

  return `
  <div class="dex-toolbar">
    <label class="search-box" style="flex:1 1 240px">
      ${icon('search', 'w-4 h-4')}
      <input type="search" placeholder="搜索选手、战队、英雄或标签…" value="${state.q.replace(/"/g, '&quot;')}" data-search aria-label="搜索选手" />
    </label>
    <div class="filter-group"><span class="label">稀有度</span>${rarityChips}</div>
    <div class="filter-group"><span class="label">位置</span>
      <button class="chip ${state.role === '' ? 'on' : ''}" data-role="">全部</button>${roleChips}
    </div>
    <div class="filter-group"><span class="label">赛区</span>
      <select data-region style="font-family:inherit;font-size:11px;padding:5px 8px;border:1.5px solid rgba(23,22,15,.35);background:var(--paper)">
        <option value="">全部赛区</option>
        ${(Object.keys(REGION_META) as (keyof typeof REGION_META)[])
          .map((r) => `<option value="${r}" ${state.region === r ? 'selected' : ''}>${REGION_META[r].label}</option>`)
          .join('')}
      </select>
    </div>
    <div class="filter-group"><span class="label">年代</span>
      <select data-era style="font-family:inherit;font-size:11px;padding:5px 8px;border:1.5px solid rgba(23,22,15,.35);background:var(--paper)">
        <option value="">全部年代</option>
        ${(Object.keys(ERA_META) as (keyof typeof ERA_META)[])
          .map((e) => `<option value="${e}" ${state.era === e ? 'selected' : ''}>${ERA_META[e].label}</option>`)
          .join('')}
      </select>
    </div>
    <div class="filter-group"><span class="label">持有</span>
      ${ownedChips.map(([v, label]) => `<button class="chip ${state.owned === v ? 'on gold' : ''}" data-owned="${v}">${label}</button>`).join('')}
    </div>
    <div class="filter-group"><span class="label">排序</span>
      <select data-sort style="font-family:inherit;font-size:11px;padding:5px 8px;border:1.5px solid rgba(23,22,15,.35);background:var(--paper)">
        ${SORTS.map(([v, label]) => `<option value="${v}" ${state.sort === v ? 'selected' : ''}>${label}</option>`).join('')}
      </select>
    </div>
    <button class="chip" data-reset>重置筛选</button>
    <span style="font-family:var(--font-mono);font-size:10px;color:var(--ink-faint);margin-left:auto">存档 ${save.dex && Object.keys(save.dex).length} 张已收录</span>
  </div>
  <div class="dex-meta">
    <span>当前显示 <b data-count>0</b> / ${PLAYERS.length}</span>
    <span>已收集 <b>${summary.owned}</b> · ${summary.pct}%</span>
    <span>重复卡 <b>${summary.duplicates}</b> 张</span>
    <span>非卖品 · 数据截至 2024 赛季</span>
  </div>
  <div class="dex-rarity-row">
    ${RARITY_ORDER.map((r) => {
      const item = summary.byRarity[r];
      const pct = item.total ? Math.round((item.owned / item.total) * 100) : 0;
      return `<div class="rarity-pill">
        <div class="rp-top"><span style="color:${RARITY_META[r].color}">${r} · ${RARITY_META[r].name}</span><span class="rp-num">${item.owned}<small style="font-size:9px;color:var(--ink-faint)">/${item.total}</small></span></div>
        <i><b style="width:${pct}%;background:${RARITY_META[r].color}"></b></i>
      </div>`;
    }).join('')}
  </div>`;
}

function gridHTML(): string {
  const list = filtered();
  const save = getSave();
  const slice = list.slice(0, state.limit);
  const real = slice
    .map((p) => cardHTML(p, { locked: !save.dex[p.id], count: save.dex[p.id]?.count ?? 0 }))
    .join('');
  const more = list.length > state.limit
    ? `<div class="load-more"><button class="btn small ghost" data-more>加载更多（剩余 ${list.length - state.limit}）</button></div>`
    : list.length > 0
      ? `<div class="load-more" style="font-family:var(--font-mono);font-size:10px;color:var(--ink-faint)">已显示全部 ${list.length} 位选手</div>`
      : '';
  return (real || `<div class="empty" style="grid-column:1/-1"><span>${icon('search', 'w-8 h-8')}</span><strong>没有匹配的选手</strong><p>试试重置筛选，或者换一个关键词。</p></div>`) + more;
}

export const dexView = {
  render(): string {
    return `
    <div class="view-head">
      <div class="view-title">
        <span class="view-kicker">COLLECTION / 图鉴</span>
        <h1>选手图鉴</h1>
        <p>114 位来自 LCK、LPL、LEC、LCS、PCS、VCS 的传奇选手。未获得的选手以剪影显示，开包或合成即可点亮。</p>
      </div>
      <div class="view-actions">
        <a class="btn small" href="#/home">${icon('box', 'w-4 h-4')} 去开包</a>
        <a class="btn small ghost" href="#/market">${icon('store', 'w-4 h-4')} 商店合成</a>
      </div>
    </div>
    ${toolbarHTML()}
    <div class="card-grid" id="dex-grid">${gridHTML()}</div>
    <div data-more-wrap></div>`;
  },

  mount(root: HTMLElement): void {
    const grid = root.querySelector<HTMLElement>('#dex-grid');
    const countEl = root.querySelector<HTMLElement>('[data-count]');
    const moreWrap = root.querySelector<HTMLElement>('[data-more-wrap]');
    if (!grid) return;

    const update = (): void => {
      grid.innerHTML = gridHTML();
      const total = filtered().length;
      if (countEl) countEl.textContent = String(total);
      if (moreWrap) moreWrap.innerHTML = '';
      grid.querySelector('[data-more]')?.addEventListener('click', () => {
        state.limit += 30;
        update();
        sfx.click();
      });
    };

    root.querySelector<HTMLInputElement>('[data-search]')?.addEventListener('input', (e) => {
      state.q = (e.target as HTMLInputElement).value;
      state.limit = 30;
      update();
    });

    root.querySelectorAll<HTMLElement>('[data-rarity]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const r = chip.dataset.rarity as Rarity;
        if (state.rarities.has(r)) state.rarities.delete(r);
        else state.rarities.add(r);
        state.limit = 30;
        chip.classList.toggle('on');
        const meta = RARITY_META[r];
        chip.style.color = chip.classList.contains('on') ? '' : meta.color;
        chip.style.borderColor = chip.classList.contains('on') ? '' : `${meta.color}55`;
        update();
        sfx.click();
      });
    });

    root.querySelectorAll<HTMLElement>('[data-role]').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.role = (chip.dataset.role ?? '') as Role | '';
        root.querySelectorAll('[data-role]').forEach((c) => c.classList.toggle('on', c === chip));
        state.limit = 30;
        update();
        sfx.click();
      });
    });

    root.querySelectorAll<HTMLElement>('[data-owned]').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.owned = (chip.dataset.owned ?? 'all') as OwnedFilter;
        root.querySelectorAll('[data-owned]').forEach((c) => c.classList.toggle('on', c === chip));
        state.limit = 30;
        update();
        sfx.click();
      });
    });

    root.querySelector<HTMLSelectElement>('[data-region]')?.addEventListener('change', (e) => {
      state.region = (e.target as HTMLSelectElement).value;
      state.limit = 30;
      update();
    });
    root.querySelector<HTMLSelectElement>('[data-era]')?.addEventListener('change', (e) => {
      state.era = (e.target as HTMLSelectElement).value;
      state.limit = 30;
      update();
    });
    root.querySelector<HTMLSelectElement>('[data-sort]')?.addEventListener('change', (e) => {
      state.sort = (e.target as HTMLSelectElement).value as SortMode;
      state.limit = 30;
      update();
    });

    root.querySelector('[data-reset]')?.addEventListener('click', () => {
      state.q = '';
      state.rarities.clear();
      state.role = '';
      state.region = '';
      state.era = '';
      state.owned = 'all';
      state.sort = 'number';
      state.limit = 30;
      // 重新渲染整个视图，重置所有控件状态
      const view = root.closest<HTMLElement>('.view');
      if (view) {
        view.innerHTML = dexView.render();
        dexView.mount(view);
      }
      sfx.click();
    });

    update();
  },
};
