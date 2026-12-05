import { getPlayer } from '../data/players';
import { ERA_META, RARITY_META, RARITY_ORDER, REGION_META, ROLE_META } from '../data/meta';
import { CRAFT_RECIPES } from '../data/packs';
import type { Era, Rarity, Region, Role } from '../data/types';
import { PLAYER_VERSIONS, VERSION_NUMBER } from '../data/versions';
import { collectionSummary, craftPack, duplicateCounts } from '../core/engine';
import { getSave } from '../core/persistence';
import { miniCardHTML } from '../ui/card';
import { icon } from '../ui/icons';
import { toast, updateShell } from '../ui/shell';

type DexTab = 'owned' | 'favorites' | 'all';
type SortKey = 'number' | 'rarity' | 'ovr';

const YEARS = Array.from({ length: 2026 - 2011 + 1 }, (_, i) => 2011 + i);

const state: {
  tab: DexTab;
  q: string;
  region: Region | '';
  role: Role | '';
  rarity: Rarity | '';
  era: Era | '';
  year: number;
  sort: SortKey;
  limit: number;
} = { tab: 'owned', q: '', region: '', role: '', rarity: '', era: '', year: 0, sort: 'number', limit: 30 };

const TABS: { id: DexTab; label: string }[] = [
  { id: 'owned', label: '已收录' },
  { id: 'favorites', label: '已收藏' },
  { id: 'all', label: '全库图鉴' },
];

function matches(versionId: string): boolean {
  const save = getSave();
  const version = PLAYER_VERSIONS.find((v) => v.id === versionId);
  if (!version) return false;
  const player = getPlayer(version.playerId);
  if (!player) return false;
  if (state.tab === 'owned' && !save.dex[version.id]) return false;
  if (state.tab === 'favorites' && !save.favorites.includes(version.id)) return false;
  if (state.region && version.region !== state.region) return false;
  if (state.role && version.role !== state.role) return false;
  if (state.rarity && version.rarity !== state.rarity) return false;
  if (state.era && version.era !== state.era) return false;
  if (state.year && version.year !== state.year) return false;
  if (state.q) {
    const q = state.q.toLowerCase();
    const hay = `${player.name} ${player.realName} ${version.team} ${version.year} ${version.titles.join(' ')} ${player.tags.join(' ')} ${version.champs.join(' ')}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

function filtered() {
  const list = PLAYER_VERSIONS.filter((v) => matches(v.id));
  const rank = new Map(RARITY_ORDER.map((r, i) => [r, i]));
  return list.sort((a, b) => {
    if (state.sort === 'rarity') return (rank.get(b.rarity) ?? 0) - (rank.get(a.rarity) ?? 0) || b.ovr - a.ovr;
    if (state.sort === 'ovr') return b.ovr - a.ovr;
    return (VERSION_NUMBER.get(a.id) ?? 0) - (VERSION_NUMBER.get(b.id) ?? 0);
  });
}

let workshopOpen = false;

function workshopHTML(): string {
  const dup = duplicateCounts();
  return `<section class="workshop ${workshopOpen ? 'open' : ''}" data-workshop>
    <div class="section-head tight">
      <div><span class="eyebrow">WORKSHOP / 工坊</span><h2>重复卡合成</h2></div>
      <div class="workshop-side">
        <span class="workshop-count">${Object.values(dup).reduce((a, b) => a + b, 0)} 张重复</span>
        <button class="text-link" data-workshop-toggle>${workshopOpen ? '收起' : '展开'} ${icon(workshopOpen ? 'chevron-up' : 'chevron-down', 'w-3 h-3')}</button>
      </div>
    </div>
    <div class="workshop-body" ${workshopOpen ? '' : 'hidden'}>
      <div class="recipe-grid">
        ${CRAFT_RECIPES.map((r) => {
          const have = dup[r.rarity];
          const ok = have >= r.cost;
          return `<button class="recipe ${ok ? 'ready' : ''}" data-craft="${r.id}" ${ok ? '' : 'disabled'} style="--pack:${r.color}">
            <span class="recipe-rar r-${r.rarity}">${r.rarity}</span>
            <b>${r.name}</b>
            <small>${r.desc}</small>
            <i>${Math.min(have, r.cost)}/${r.cost} ${ok ? '可合成' : '重复卡'}</i>
          </button>`;
        }).join('')}
      </div>
    </div>
  </section>`;
}

function gridHTML(): string {
  const list = filtered();
  const slice = list.slice(0, state.limit);
  const save = getSave();
  if (!slice.length) {
    return `<div class="empty-state">${icon('search', 'w-6 h-6')}<b>没有匹配的选手卡</b><span>换个关键词或年份，或点“重置筛选”。</span><button class="btn ghost small" data-dex-reset>重置筛选</button></div>`;
  }
  return `<div class="card-grid dex-grid">${slice.map((v) => miniCardHTML(v, !!save.dex[v.id])).join('')}</div>
    ${list.length > state.limit ? `<button class="btn ghost block more-btn" data-dex-more>加载更多（剩余 ${list.length - state.limit}）</button>` : ''}`;
}

export const dexView = {
  render(): string {
    const save = getSave();
    const sum = collectionSummary();
    const dup = duplicateCounts();
    const totalDup = Object.values(dup).reduce((a, b) => a + b, 0);
    return `<div class="dex">
      <header class="dex-head">
        <div class="section-head tight">
          <div><span class="eyebrow">COLLECTION / 图鉴</span><h1>选手图鉴</h1></div>
          <span class="dex-pct">${sum.pct}%</span>
        </div>
        <div class="progress big"><i style="width:${sum.pct}%"></i></div>
        <p class="dex-sub">已收录 <b>${sum.owned}</b> / ${sum.total} 张选手卡 · 收藏 ${save.favorites.length} 张 · 重复卡 ${totalDup} 张</p>
      </header>

      <div class="seg-tabs" role="tablist">
        ${TABS.map((t) => `<button class="seg ${state.tab === t.id ? 'active' : ''}" data-dex-tab="${t.id}" role="tab">${t.label}<i>${t.id === 'owned' ? sum.owned : t.id === 'favorites' ? save.favorites.length : sum.total}</i></button>`).join('')}
      </div>

      <div class="dex-tools">
        <label class="search-box">${icon('search', 'w-4 h-4')}<input data-dex-q value="${state.q}" placeholder="搜索选手 / 战队 / 年份 / 荣誉" /></label>
        <div class="filter-row">
          <select data-dex-region aria-label="赛区"><option value="">全部赛区</option>${Object.entries(REGION_META).map(([k, v]) => `<option value="${k}" ${state.region === k ? 'selected' : ''}>${k} · ${v.label}</option>`).join('')}</select>
          <select data-dex-role aria-label="位置"><option value="">全部位置</option>${Object.entries(ROLE_META).map(([k, v]) => `<option value="${k}" ${state.role === k ? 'selected' : ''}>${k} · ${v.label}</option>`).join('')}</select>
        </div>
        <div class="filter-row">
          <select data-dex-rarity aria-label="稀有度"><option value="">全部稀有度</option>${RARITY_ORDER.map((r) => `<option value="${r}" ${state.rarity === r ? 'selected' : ''}>${r} · ${RARITY_META[r].name}</option>`).join('')}</select>
          <select data-dex-era aria-label="系列"><option value="">全部系列</option>${Object.entries(ERA_META).map(([k, v]) => `<option value="${k}" ${state.era === k ? 'selected' : ''}>${v.short} · ${v.label}</option>`).join('')}</select>
          <select data-dex-year aria-label="年份"><option value="0">全部年份</option>${YEARS.map((y) => `<option value="${y}" ${state.year === y ? 'selected' : ''}>${y} 赛季</option>`).join('')}</select>
          <select data-dex-sort aria-label="排序"><option value="number" ${state.sort === 'number' ? 'selected' : ''}>图鉴编号</option><option value="rarity" ${state.sort === 'rarity' ? 'selected' : ''}>稀有度</option><option value="ovr" ${state.sort === 'ovr' ? 'selected' : ''}>OVR</option></select>
        </div>
        <div class="dex-meta"><span data-dex-count>显示 ${filtered().length} 张</span><button class="text-link" data-dex-reset>重置筛选</button></div>
      </div>

      ${workshopHTML()}

      <div data-dex-grid>${gridHTML()}</div>
    </div>`;
  },

  mount(root: HTMLElement): void {
    const paint = (): void => {
      const grid = root.querySelector<HTMLElement>('[data-dex-grid]');
      if (grid) grid.innerHTML = gridHTML();
      const count = root.querySelector<HTMLElement>('[data-dex-count]');
      if (count) count.textContent = `显示 ${filtered().length} 张`;
      const pct = root.querySelector<HTMLElement>('.dex-pct');
      const sum = collectionSummary();
      if (pct) pct.textContent = `${sum.pct}%`;
      root.querySelectorAll<HTMLElement>('[data-dex-tab]').forEach((t) => t.classList.toggle('active', t.dataset.dexTab === state.tab));
      const bar = root.querySelector<HTMLElement>('.progress.big i');
      if (bar) bar.style.width = `${sum.pct}%`;
      const sub = root.querySelector<HTMLElement>('.dex-sub');
      const dup = duplicateCounts();
      if (sub) sub.innerHTML = `已收录 <b>${sum.owned}</b> / ${sum.total} 张选手卡 · 收藏 ${getSave().favorites.length} 张 · 重复卡 ${Object.values(dup).reduce((a, b) => a + b, 0)} 张`;
      const ws = root.querySelector<HTMLElement>('[data-workshop]');
      if (ws) ws.outerHTML = workshopHTML();
      const tabs = root.querySelectorAll<HTMLElement>('[data-dex-tab]');
      tabs.forEach((t) => {
        const id = t.dataset.dexTab;
        const badge = t.querySelector('i');
        if (!badge) return;
        badge.textContent = String(id === 'owned' ? sum.owned : id === 'favorites' ? getSave().favorites.length : sum.total);
      });
    };

    root.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      const tab = t.closest<HTMLElement>('[data-dex-tab]');
      if (tab?.dataset.dexTab) {
        state.tab = tab.dataset.dexTab as DexTab;
        state.limit = 30;
        paint();
        return;
      }
      if (t.closest('[data-dex-reset]')) {
        Object.assign(state, { tab: 'all', q: '', region: '', role: '', rarity: '', era: '', year: 0, sort: 'number', limit: 30 });
        const q = root.querySelector<HTMLInputElement>('[data-dex-q]');
        if (q) q.value = '';
        root.querySelectorAll<HTMLSelectElement>('select').forEach((s) => { s.value = ''; });
        const year = root.querySelector<HTMLSelectElement>('[data-dex-year]');
        if (year) year.value = '0';
        const sort = root.querySelector<HTMLSelectElement>('[data-dex-sort]');
        if (sort) sort.value = 'number';
        paint();
        return;
      }
      if (t.closest('[data-dex-more]')) {
        state.limit += 30;
        paint();
        return;
      }
      if (t.closest('[data-workshop-toggle]')) {
        workshopOpen = !workshopOpen;
        const ws = root.querySelector<HTMLElement>('[data-workshop]');
        if (ws) ws.outerHTML = workshopHTML();
        return;
      }
      const craft = t.closest<HTMLElement>('[data-craft]');
      if (craft?.dataset.craft) {
        const res = craftPack(craft.dataset.craft);
        toast(res.msg, res.ok ? 'success' : 'error');
        paint();
        updateShell();
      }
    });

    root.querySelector<HTMLInputElement>('[data-dex-q]')?.addEventListener('input', (e) => {
      state.q = (e.target as HTMLInputElement).value.trim();
      state.limit = 30;
      paint();
    });

    const onSelect = (key: 'region' | 'role' | 'rarity' | 'era' | 'sort' | 'year', sel: HTMLSelectElement): void => {
      if (key === 'sort') state.sort = (sel.value || 'number') as SortKey;
      else if (key === 'year') state.year = Number(sel.value) || 0;
      else state[key] = sel.value as never;
      state.limit = 30;
      paint();
    };
    root.querySelector('[data-dex-region]')?.addEventListener('change', (e) => onSelect('region', e.target as HTMLSelectElement));
    root.querySelector('[data-dex-role]')?.addEventListener('change', (e) => onSelect('role', e.target as HTMLSelectElement));
    root.querySelector('[data-dex-rarity]')?.addEventListener('change', (e) => onSelect('rarity', e.target as HTMLSelectElement));
    root.querySelector('[data-dex-era]')?.addEventListener('change', (e) => onSelect('era', e.target as HTMLSelectElement));
    root.querySelector('[data-dex-year]')?.addEventListener('change', (e) => onSelect('year', e.target as HTMLSelectElement));
    root.querySelector('[data-dex-sort]')?.addEventListener('change', (e) => onSelect('sort', e.target as HTMLSelectElement));
  },
};
