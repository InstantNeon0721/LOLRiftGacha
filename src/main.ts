import './styles.css';
import { renderShell, setActiveRoute, updateShellStats, toast, type RouteName } from './ui/shell';
import { getSave, loadSave, patchSave, onSaveChange } from './core/persistence';
import { collectionSummary } from './core/engine';
import { setSoundEnabled, isSoundEnabled, sfx } from './core/sounds';
import { openPlayerDetail } from './ui/card';
import { icon } from './ui/icons';
import { homeView } from './views/home';
import { dexView } from './views/dex';
import { lineupsView } from './views/lineups';
import { marketView } from './views/market';
import { statsView } from './views/stats';
import { settingsView } from './views/settings';

interface ViewModule {
  render(): string;
  mount(root: HTMLElement): void;
}

const ROUTES: Record<RouteName, { view: ViewModule; title: string }> = {
  home: { view: homeView, title: '开包' },
  dex: { view: dexView, title: '图鉴' },
  lineups: { view: lineupsView, title: '羁绊' },
  market: { view: marketView, title: '市场' },
  stats: { view: statsView, title: '战绩' },
  settings: { view: settingsView, title: '设置' },
};

function parseRoute(): RouteName {
  const raw = location.hash.replace(/^#\/?/, '').split('?')[0] ?? '';
  return raw in ROUTES ? (raw as RouteName) : 'home';
}

function paintStats(): void {
  const save = getSave();
  const summary = collectionSummary();
  updateShellStats({
    level: save.level,
    gold: save.gold,
    essence: save.essence,
    collected: summary.owned,
    total: summary.total,
  });
}

function renderRoute(): void {
  const name = parseRoute();
  const entry = ROUTES[name];
  const view = document.querySelector<HTMLElement>('#view');
  setActiveRoute(name);
  document.title = `${entry.title} · RiftGacha`;
  if (!view) return;
  view.innerHTML = entry.view.render();
  entry.view.mount(view);
  paintStats();
  window.scrollTo(0, 0);
}

function toggleSound(): void {
  const next = !(getSave().settings.sound && isSoundEnabled());
  setSoundEnabled(next);
  patchSave((s) => {
    s.settings.sound = next;
  });
  document.querySelectorAll<HTMLElement>('[data-action="toggle-sound"]').forEach((btn) => {
    btn.innerHTML = icon(next ? 'volume' : 'volume-off', 'w-5 h-5');
    btn.classList.toggle('muted', !next);
    btn.setAttribute('aria-pressed', String(next));
  });
  document.querySelectorAll<HTMLElement>('[data-setting="sound"]').forEach((btn) => {
    btn.classList.toggle('on', next);
    btn.setAttribute('aria-checked', String(next));
  });
  if (next) sfx.click();
  toast(next ? '音效已开启' : '音效已关闭', 'info');
}

function onGlobalClick(event: MouseEvent): void {
  const target = event.target as HTMLElement | null;
  if (!target) return;

  const soundBtn = target.closest<HTMLElement>('[data-action="toggle-sound"]');
  if (soundBtn) {
    event.preventDefault();
    toggleSound();
    return;
  }

  const playerEl = target.closest<HTMLElement>('[data-player]');
  if (playerEl) {
    if (playerEl.closest('.reveal-screen') || playerEl.closest('.overlay-backdrop')) return;
    const id = playerEl.dataset.player;
    if (id) {
      event.preventDefault();
      openPlayerDetail(id);
    }
    return;
  }

  if (target.closest<HTMLElement>('.btn, .nav-item, .pack-card, .chip, .rarity-pill, .switch')) {
    sfx.click();
  }
}

function boot(): void {
  loadSave();
  const save = getSave();
  document.body.classList.toggle('reduce-motion', !!save.settings.reduceMotion);
  setSoundEnabled(save.settings.sound);

  if (!document.querySelector('#app')) throw new Error('#app not found');
  renderShell();

  renderRoute();
  paintStats();

  window.addEventListener('hashchange', renderRoute);
  onSaveChange(() => paintStats());
  document.addEventListener('click', onGlobalClick);

  // 抽卡覆盖层关闭后刷新当前页面，保证持有数、金币等即时同步
  window.addEventListener('rg:refresh', () => {
    if (!document.querySelector('.reveal-screen')) renderRoute();
  });

  // 首次交互解锁 AudioContext
  const unlock = (): void => {
    setSoundEnabled(getSave().settings.sound);
    window.removeEventListener('pointerdown', unlock);
  };
  window.addEventListener('pointerdown', unlock, { once: true });
}

boot();
