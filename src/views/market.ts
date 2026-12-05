import { MARKET_PACKS, PACK_BY_ID, type PackDef } from '../data/packs';
import {
  buyLevelPack,
  buyPack,
  canClaimFreePack,
  claimFreePacks,
  freePackRemaining,
  refreshShelf,
  shelfRemaining,
} from '../core/engine';
import { getSave } from '../core/persistence';
import { startPackOpening } from '../ui/reveal';
import { icon } from '../ui/icons';
import { fmt, toast, updateShell } from '../ui/shell';

let timer: number | null = null;

function remain(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function packCard(pack: PackDef): string {
  const save = getSave();
  const stock = save.inventory[pack.id] ?? 0;
  const locked = Boolean(pack.level && save.level < pack.level);
  const canBuy = !locked && save.gold >= pack.price;
  return `<article class="market-pack" style="--pack:${pack.color}">
    <div class="mp-art">
      ${icon(pack.cover, 'w-6 h-6')}
      <span class="mp-tag">${pack.tag ?? 'SUPPLY'}</span>
      ${stock > 0 ? `<b class="mp-stock">×${stock}</b>` : ''}
    </div>
    <div class="mp-info">
      <b>${pack.name}</b>
      <small>${pack.cards} 张 · ${pack.guarantee ? `保底 ${pack.guarantee}` : '共享保底'}</small>
      <div class="mp-buy">
        <span class="price">${icon('coins', 'w-3.5 h-3.5')}${fmt(pack.price)}</span>
        <button class="btn small ${canBuy ? 'primary' : 'ghost'}" data-buy-pack="${pack.id}" ${canBuy ? '' : 'disabled'}>购买</button>
      </div>
      ${stock > 0 ? `<button class="btn ghost small block" data-open-pack="${pack.id}">开一包</button>` : ''}
    </div>
  </article>`;
}

function shelfHTML(): string {
  const save = getSave();
  const free = canClaimFreePack();
  const levelReady = save.level >= 10 && save.levelPackClaimed === 0;
  return `<section class="shelf">
    <div class="shelf-head">
      <div><span class="eyebrow">SHELF / 货架</span><h2>本周期补给</h2></div>
      <span class="shelf-timer">${icon('clock', 'w-3.5 h-3.5')}<b data-market-timer>${remain(shelfRemaining())}</b></span>
    </div>
    <div class="shelf-grid">
      <div class="shelf-item ${free ? 'ready' : ''}">
        <span class="si-icon">${icon('box', 'w-5 h-5')}</span>
        <b>基础包 ×5</b>
        <small>${free ? '免费补给已刷新' : `下次刷新 ${remain(freePackRemaining())}`}</small>
        <button class="btn small ${free ? 'primary' : 'ghost'} block" data-free-pack ${free ? '' : 'disabled'}>${free ? '免费领取' : '已领取'}</button>
      </div>
      <div class="shelf-item ${levelReady ? 'ready' : ''}">
        <span class="si-icon">${icon('medal', 'w-5 h-5')}</span>
        <b>等级限定包</b>
        <small>${save.level < 10 ? 'Lv.10 解锁' : save.levelPackClaimed ? '已购买' : '保底 SSR · 一次性'}</small>
        <button class="btn small ${levelReady && save.gold >= 3000 ? 'primary' : 'ghost'} block" data-level-pack ${levelReady && save.gold >= 3000 ? '' : 'disabled'}>${save.level < 10 ? '未解锁' : save.levelPackClaimed ? '已购买' : `购买 · 3000 金`}</button>
      </div>
    </div>
  </section>`;
}

export const marketView = {
  render(): string {
    const save = getSave();
    refreshShelf();
    const packs = MARKET_PACKS.map((id) => PACK_BY_ID.get(id)).filter((p): p is PackDef => Boolean(p));
    return `<div class="market">
      <header class="market-head">
        <span class="eyebrow">MARKET / 市场</span>
        <h1>峡谷市场</h1>
        <p>金币购买卡包；每个周期可免费领取基础包。所有交易只影响本地存档，没有内购。</p>
        <div class="wallet-line"><span>${icon('coins', 'w-4 h-4')}${fmt(save.gold)} 金币</span><span>${icon('cards', 'w-4 h-4')}库存 ${Object.values(save.inventory).reduce((a, b) => a + (b ?? 0), 0)} 包</span></div>
      </header>
      ${shelfHTML()}
      <div class="section-head"><div><span class="eyebrow">SHELF / 主题货架</span><h2>全部卡包</h2></div><span class="muted">${packs.length} 种</span></div>
      <div class="market-grid">${packs.map(packCard).join('')}</div>
      <p class="footnote">价格与掉率为设计值 · 无概率付费墙 · 保底跨卡包共享</p>
    </div>`;
  },

  mount(root: HTMLElement): void {
    if (timer) window.clearInterval(timer);
    timer = window.setInterval(() => {
      root.querySelectorAll<HTMLElement>('[data-market-timer]').forEach((el) => { el.textContent = remain(shelfRemaining()); });
    }, 1000);

    const repaint = (): void => {
      const host = root.closest<HTMLElement>('#view');
      if (!host) return;
      updateShell();
      const scroll = window.scrollY;
      window.dispatchEvent(new CustomEvent('rg:refresh'));
      window.scrollTo({ top: scroll });
    };

    root.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t.closest('[data-free-pack]')) {
        const res = claimFreePacks();
        toast(res.msg, res.ok ? 'success' : 'info');
        repaint();
        return;
      }
      if (t.closest('[data-level-pack]')) {
        const res = buyLevelPack();
        toast(res.msg, res.ok ? 'success' : 'error');
        repaint();
        return;
      }
      const buy = t.closest<HTMLElement>('[data-buy-pack]');
      if (buy?.dataset.buyPack) {
        const res = buyPack(buy.dataset.buyPack as never, 1);
        toast(res.msg, res.ok ? 'success' : 'error');
        repaint();
        return;
      }
      const open = t.closest<HTMLElement>('[data-open-pack]');
      if (open?.dataset.openPack) {
        const id = open.dataset.openPack as never;
        const stock = getSave().inventory[id] ?? 0;
        if (stock < 1) {
          toast('库存不足，请先购买', 'error');
          return;
        }
        startPackOpening(id, { count: 1, onFinish: repaint });
      }
    });
  },
};
