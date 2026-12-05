import { icon } from './icons';

/** 侧边导航条目 */
export const NAV_ITEMS = [
  { route: 'home', label: '卡包', icon: 'box' },
  { route: 'dex', label: '图鉴', icon: 'album' },
  { route: 'lineups', label: '阵容', icon: 'users' },
  { route: 'market', label: '商店', icon: 'store' },
  { route: 'stats', label: '战绩', icon: 'chart' },
  { route: 'settings', label: '设置', icon: 'settings' },
] as const;

export type RouteName = (typeof NAV_ITEMS)[number]['route'];

/** 应用外框：侧栏 + 主舞台 + 浮层/提示根节点 */
export function renderShell(): void {
  const app = document.getElementById('app');
  if (!app) return;

  const nav = NAV_ITEMS.map(
    (item) =>
      `<a class="nav-item" href="#/${item.route}" data-route="${item.route}">
         ${icon(item.icon, 'w-5 h-5')}<span>${item.label}</span>
       </a>`,
  ).join('');

  app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <a class="brand" href="#/home" aria-label="RiftGacha 首页">
          <span class="brand-mark">${icon('logo', 'w-6 h-6')}</span>
          <span class="brand-text"><strong>RiftGacha</strong><small>峡谷抽卡 · 选手图鉴</small></span>
        </a>
        <nav class="nav" aria-label="主导航">${nav}</nav>
        <div class="sidebar-foot">
          <div class="mini-meter" title="收集进度">
            <span class="mini-meter-label">图鉴进度</span>
            <div class="meter"><i data-shell="progress"></i></div>
            <span class="mini-meter-value" data-shell="progress-text">0%</span>
          </div>
          <p class="sidebar-tip">开源项目 · 数据截至 2024 赛季</p>
        </div>
      </aside>

      <div class="stage">
        <header class="topbar">
          <div class="topbar-left">
            <span class="topbar-chip" data-shell="level">Lv.1</span>
            <span class="topbar-chip gold" data-shell="gold">0 金币</span>
            <span class="topbar-chip violet" data-shell="essence">0 精粹</span>
          </div>
          <div class="topbar-right">
            <button class="icon-btn" data-action="toggle-sound" title="音效开关" aria-label="音效开关">${icon('volume', 'w-5 h-5')}</button>
            <a class="btn small" href="#/stats" aria-label="查看战绩">${icon('trophy', 'w-4 h-4')}<span>我的战绩</span></a>
          </div>
        </header>
        <main class="view" id="view" tabindex="-1"></main>
      </div>
    </div>

    <div class="mobile-nav" role="navigation" aria-label="底部导航">
      ${NAV_ITEMS.map((i) => `<a class="mobile-nav-item" href="#/${i.route}" data-route="${i.route}">${icon(i.icon, 'w-5 h-5')}<span>${i.label}</span></a>`).join('')}
    </div>
  `;
}

/** 高亮当前路由 */
export function setActiveRoute(route: RouteName): void {
  document.querySelectorAll<HTMLElement>('[data-route]').forEach((el) => {
    el.classList.toggle('active', el.dataset.route === route);
  });
}

/** 顶栏与侧栏的实时数据 */
export function updateShellStats(data: { level: number; gold: number; essence: number; collected: number; total: number }): void {
  const set = (key: string, text: string) => {
    const el = document.querySelector<HTMLElement>(`[data-shell="${key}"]`);
    if (el) el.textContent = text;
  };
  set('level', `Lv.${data.level}`);
  set('gold', `${fmt(data.gold)} 金币`);
  set('essence', `${fmt(data.essence)} 精粹`);
  const pct = data.total > 0 ? Math.round((data.collected / data.total) * 100) : 0;
  set('progress-text', `${pct}%`);
  const bar = document.querySelector<HTMLElement>('[data-shell="progress"]');
  if (bar) bar.style.width = `${pct}%`;
}

export function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${(n / 1000).toFixed(1)}K`;
  return String(n);
}

/* ───────────────────────────── 浮层 & Toast ───────────────────────────── */

export function openOverlay(html: string, opts: { onClose?: () => void } = {}): void {
  const root = document.getElementById('overlay-root');
  if (!root) return;
  root.innerHTML = `<div class="overlay-backdrop" data-close="1"><div class="overlay-panel" role="dialog" aria-modal="true">${html}</div></div>`;
  root.style.pointerEvents = 'auto';
  root.classList.add('open');
  const backdrop = root.querySelector<HTMLElement>('.overlay-backdrop');
  const close = () => {
    root.classList.remove('open');
    root.style.pointerEvents = 'none';
    opts.onClose?.();
  };
  backdrop?.addEventListener('click', (e) => {
    if (e.target === backdrop || (e.target as HTMLElement).closest('[data-close]') && !(e.target as HTMLElement).closest('.overlay-panel')) close();
  });
  root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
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
  }, 2400);
}
