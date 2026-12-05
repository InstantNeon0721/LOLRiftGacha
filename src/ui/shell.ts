import { icon } from './icons';
import { getSave, MAIL_ID, xpNeeded } from '../core/persistence';
import { PLAYERS } from '../data/players';
import { PLAYER_VERSION_COUNT } from '../data/versions';

/** 底部 Dock：主页 / 图鉴 / 奖杯 / 市场 */
export const NAV_ITEMS = [
  { route: 'home', label: '主页', icon: 'home' },
  { route: 'dex', label: '图鉴', icon: 'album' },
  { route: 'trophies', label: '奖杯', icon: 'trophy' },
  { route: 'market', label: '市场', icon: 'store' },
] as const;

export type RouteName = (typeof NAV_ITEMS)[number]['route'];

/** 应用外框：居中手机栏 + 顶栏 + 底部 Dock */
export function renderShell(): void {
  const app = document.getElementById('app');
  if (!app) return;

  const dock = NAV_ITEMS.map(
    (item) =>
      `<a class="dock-item" href="#/${item.route}" data-route="${item.route}">
         ${icon(item.icon, 'w-5 h-5')}<span>${item.label}</span>
       </a>`,
  ).join('');

  const xpSegments = Array.from({ length: 10 }, (_, i) => `<i data-xp-seg="${i}"></i>`).join('');

  app.innerHTML = `
    <div class="app-frame">
      <header class="topbar">
        <button class="icon-btn mail-btn" data-mail aria-label="公告与更新日志">
          ${icon('mail', 'w-5 h-5')}<i class="mail-dot" data-shell="mail-dot" hidden></i>
        </button>
        <div class="brand-block">
          <div class="wordmark">RIFT<span>GACHA</span></div>
          <small>选手卡收藏 · FAN PROJECT</small>
        </div>
        <div class="top-actions">
          <button class="icon-btn" data-action="toggle-sound" aria-label="音效开关" title="音效开关">${icon('volume', 'w-5 h-5')}</button>
          <button class="icon-btn" data-settings aria-label="设置与关于" title="设置与关于">${icon('settings', 'w-5 h-5')}</button>
        </div>
      </header>

      <div class="page-heading">
        <h1>峡谷抽卡</h1>
        <p data-shell="summary">${PLAYERS.length} 位职业选手 · ${PLAYER_VERSION_COUNT} 张选手卡 · 已开 0 包</p>
      </div>

      <div class="level-row">
        <span class="level-chip" data-shell="level">Lv.1</span>
        <button class="icon-btn tiny odds-btn" data-odds aria-label="掉率与保底说明" title="掉率与保底说明">${icon('info', 'w-3.5 h-3.5')}</button>
        <div class="xp-segs" data-shell="xp" aria-label="经验进度">${xpSegments}</div>
        <button class="chest-btn" data-chest hidden>${icon('gift', 'w-3.5 h-3.5')}<span data-shell="chest-text">宝箱</span></button>
      </div>

      <div class="wallet-row">
        <span class="wallet-chip gold">${icon('coins', 'w-3.5 h-3.5')}<b data-shell="gold">0</b><i>金币</i></span>
        <span class="wallet-chip">${icon('cards', 'w-3.5 h-3.5')}<b data-shell="dupes">0</b><i>重复卡</i></span>
        <span class="wallet-chip">${icon('heart', 'w-3.5 h-3.5')}<b data-shell="favs">0</b><i>收藏</i></span>
      </div>

      <main class="view" id="view" tabindex="-1"></main>
    </div>

    <div class="pack-dock" id="pack-dock" hidden></div>

    <nav class="dock" aria-label="底部导航">${dock}</nav>
  `;
}

/** 高亮当前路由 */
export function setActiveRoute(route: RouteName): void {
  document.querySelectorAll<HTMLElement>('[data-route]').forEach((el) => {
    el.classList.toggle('active', el.dataset.route === route);
  });
}

/** 刷新顶栏：等级、经验、宝箱、开包数、邮件红点 */
export function updateShell(): void {
  const save = getSave();
  const set = (key: string, text: string): void => {
    document.querySelectorAll<HTMLElement>(`[data-shell="${key}"]`).forEach((el) => { el.textContent = text; });
  };
  set('level', `Lv.${save.level}`);
  set('summary', `${PLAYERS.length} 位职业选手 · ${PLAYER_VERSION_COUNT} 张选手卡 · 已开 ${save.stats.packsOpened} 包`);
  set('gold', fmt(save.gold));
  const dupes = Object.values(save.dex).reduce((sum, d) => sum + Math.max(0, d.count - 1), 0);
  set('dupes', String(dupes));
  set('favs', String(save.favorites.length));

  const target = xpNeeded(save.level);
  const ratio = Math.max(0, Math.min(1, save.xp / target));
  const filled = Math.round(ratio * 10);
  document.querySelectorAll<HTMLElement>('[data-xp-seg]').forEach((seg, i) => {
    seg.classList.toggle('on', i < filled);
  });

  const chest = document.querySelector<HTMLElement>('[data-chest]');
  if (chest) {
    chest.hidden = save.chests < 1;
    set('chest-text', `宝箱 ×${save.chests}`);
  }

  const dot = document.querySelector<HTMLElement>('[data-shell="mail-dot"]');
  if (dot) dot.hidden = save.mailRead === MAIL_ID;

  const soundBtn = document.querySelector<HTMLElement>('[data-action="toggle-sound"]');
  if (soundBtn) soundBtn.innerHTML = icon(save.settings.sound ? 'volume' : 'volume-off', 'w-5 h-5');
}

/** 兼容旧调用名 */
export const refreshShell = updateShell;

/** 主页卡包 Dock 的内容（其他路由传 null 隐藏） */
export function setPackDock(html: string | null): void {
  const dock = document.getElementById('pack-dock');
  if (!dock) return;
  dock.innerHTML = html ?? '';
  dock.hidden = !html;
}

export function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${(n / 1000).toFixed(1)}K`;
  return String(n);
}

/* ───────────────────────────── 浮层 & Toast ───────────────────────────── */

export function openOverlay(html: string, opts: { onClose?: () => void; wide?: boolean; className?: string } = {}): void {
  const root = document.getElementById('overlay-root');
  if (!root) return;
  root.innerHTML = `<div class="overlay-backdrop" data-close="1"><div class="overlay-panel ${opts.wide ? 'wide' : ''} ${opts.className ?? ''}" role="dialog" aria-modal="true">${html}</div></div>`;
  root.style.pointerEvents = 'auto';
  root.classList.add('open');
  const backdrop = root.querySelector<HTMLElement>('.overlay-backdrop');
  const close = (): void => {
    root.classList.remove('open');
    root.style.pointerEvents = 'none';
    opts.onClose?.();
  };
  backdrop?.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  root.querySelectorAll('[data-close]').forEach((b) => {
    if (b !== backdrop) b.addEventListener('click', close);
  });
}

export function closeOverlay(): void {
  const root = document.getElementById('overlay-root');
  if (!root) return;
  root.classList.remove('open');
  root.style.pointerEvents = 'none';
  root.innerHTML = '';
}

export function confirmDialog(title: string, message: string, confirmText = '确认', danger = false): Promise<boolean> {
  return new Promise((resolve) => {
    openOverlay(
      `<div class="modal">
         <h3 class="modal-title">${title}</h3>
         <p class="modal-text">${message}</p>
         <div class="modal-actions">
           <button class="btn ghost" data-close>取消</button>
           <button class="btn ${danger ? 'danger' : 'primary'}" data-confirm>${confirmText}</button>
         </div>
       </div>`,
      { onClose: () => resolve(false) },
    );
    document.querySelector<HTMLButtonElement>('[data-confirm]')?.addEventListener('click', () => {
      closeOverlay();
      resolve(true);
    });
  });
}

export type ToastKind = 'info' | 'success' | 'error' | 'gold';
export function toast(message: string, kind: ToastKind = 'info'): void {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.innerHTML = `<span class="toast-dot"></span><span>${message}</span>`;
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 260);
  }, 2600);
}
