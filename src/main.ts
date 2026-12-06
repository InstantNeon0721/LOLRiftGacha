import './styles.css';
import { loadSave, getSave, onSaveChange, patchSave } from './core/persistence';
import { claimLevelChest, settle } from './core/engine';
import { setSoundEnabled, sfx } from './core/sounds';
import { renderShell, setActiveRoute, setPackDock, toast, updateShell, type RouteName } from './ui/shell';
import { handleCardAction, openPlayerDetail } from './ui/card';
import { openMail, openOdds, openSettings } from './ui/panels';
import { homeView } from './views/home';
import { dexView } from './views/dex';
import { trophiesView } from './views/trophies';
import { marketView } from './views/market';

const ROUTES: Record<RouteName, { view: { render(): string; mount(root: HTMLElement): void }; title: string }> = {
  home: { view: homeView, title: '峡谷抽卡' },
  dex: { view: dexView, title: '选手图鉴' },
  trophies: { view: trophiesView, title: '成就与羁绊' },
  market: { view: marketView, title: '峡谷市场' },
};

function parseRoute(): RouteName {
  const raw = location.hash.replace(/^#\/?/, '').split('?')[0] ?? '';
  return (Object.keys(ROUTES) as RouteName[]).includes(raw as RouteName) ? (raw as RouteName) : 'home';
}

function renderRoute(): void {
  const route = parseRoute();
  const entry = ROUTES[route];
  const view = document.getElementById('view');
  if (!view) return;
  document.body.dataset.route = route;
  setActiveRoute(route);
  if (route !== 'home') setPackDock(null);
  view.innerHTML = entry.view.render();
  entry.view.mount(view);
  updateShell();
  document.title = `${entry.title} · RiftGacha`;
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function toggleSound(): void {
  const on = !getSave().settings.sound;
  setSoundEnabled(on);
  patchSave((s) => { s.settings.sound = on; });
  updateShell();
  if (on) sfx.click();
}

function onClick(e: MouseEvent): void {
  const target = e.target as HTMLElement;
  if (!target) return;

  if (target.closest('[data-action="toggle-sound"]')) {
    toggleSound();
    return;
  }
  if (target.closest('[data-mail]')) {
    openMail();
    return;
  }
  if (target.closest('[data-settings]')) {
    openSettings();
    return;
  }
  if (target.closest('[data-odds]')) {
    openOdds();
    return;
  }
  if (target.closest('[data-chest]')) {
    const res = claimLevelChest();
    toast(res.msg, res.ok ? 'success' : 'info');
    updateShell();
    return;
  }

  // 开包动画内部自行处理，不触发详情/音效
  if (target.closest('#reveal-screen')) return;

  if (target.closest('[data-act]')) {
    if (handleCardAction(target)) return;
  }

  const version = target.closest<HTMLElement>('[data-version]');
  if (version?.dataset.version) {
    openPlayerDetail(version.dataset.version);
    return;
  }
  const card = target.closest<HTMLElement>('[data-player]');
  if (card?.dataset.player) {
    openPlayerDetail(card.dataset.player);
    return;
  }

  const interactive = target.closest('.btn, .seg, .dock-item, .dock-pack, .market-pack, .pack-3d, .recent-card, .recipe, .ach-card, .lineup-card, .dcard');
  if (interactive && !target.closest('[data-close]')) sfx.click();
}

function boot(): void {
  loadSave();
  const save = getSave();
  document.body.classList.toggle('reduce-motion', save.settings.reduceMotion);
  setSoundEnabled(save.settings.sound);
  const settled = settle();
  renderShell();
  renderRoute();
  if (settled.lineups.length) {
    toast(`新羁绊解锁 ×${settled.lineups.length}，奖励已发放`, 'gold');
  }

  window.addEventListener('hashchange', renderRoute);
  document.addEventListener('click', onClick);
  onSaveChange(() => updateShell());
  window.addEventListener('rg:refresh', () => {
    updateShell();
    if (!document.getElementById('reveal-screen')) renderRoute();
  });
}

boot();
