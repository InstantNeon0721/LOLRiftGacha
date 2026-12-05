import { openPack, type OpenOutcome } from '../core/engine';
import { getSave } from '../core/persistence';
import { sfx } from '../core/sounds';
import { PACK_BY_ID } from '../data/packs';
import type { PackId, PullResult, Rarity } from '../data/types';
import { RARITY_META } from '../data/meta';
import { icon } from './icons';
import { cardHTML } from './card';
import { toast } from './shell';

interface RevealOptions {
  onFinish?: () => void;
  /** 结算后的“再开一包”动作；不传则隐藏按钮 */
  onAgain?: () => void;
  /** 一次连开几包，1-10，默认 1 */
  count?: number;
}

let cleanupActive: (() => void) | null = null;

const RARITY_RANK: Record<Rarity, number> = { N: 0, R: 1, SR: 2, SSR: 3, UR: 4 };

/** 打开一个卡包（库存需已存在），先撕包再逐张翻牌 */
export function startPackOpening(packId: PackId, opts: RevealOptions = {}): void {
  cleanupActive?.();
  const pack = PACK_BY_ID.get(packId);
  const save = getSave();
  const stock = save.inventory[packId] ?? 0;
  const count = Math.max(1, Math.min(10, Math.floor(opts.count ?? 1)));
  if (!pack) return;
  if (stock < count) {
    toast('这个卡包库存为 0，去市场补充吧', 'error');
    opts.onFinish?.();
    return;
  }

  const screen = document.createElement('div');
  screen.className = 'reveal-screen';
  screen.id = 'reveal-screen';
  screen.innerHTML = `
    <div class="reveal-top">
      <div class="reveal-title">
        <span>OPENING / ${pack.name}${count > 1 ? ` ×${count}` : ''}</span>
        <h2>${pack.subtitle}</h2>
      </div>
      <button class="icon-btn" data-reveal-close aria-label="关闭">${icon('x', 'w-5 h-5')}</button>
    </div>
    <div class="tear-stage">
      <div class="tear-pack" data-tear-pack style="--pack:${pack.color}">
        <div class="tear-pack-face">
          <span class="tp-kicker">RIFT GACHA · ${pack.tag ?? 'SUPPLY'}</span>
          <span class="tp-count">${count > 1 ? `×${count} 包` : `${pack.cards} 张`}</span>
          <div class="tp-emblem">${icon(pack.cover, 'w-10 h-10')}</div>
          <strong>${pack.name}</strong>
          <small>${pack.subtitle}</small>
        </div>
        <div class="tear-line"><span>TEAR ▸</span></div>
        <div class="tear-knob" data-tear-knob>${icon('chevron-right', 'w-4 h-4')}</div>
      </div>
      <p class="tear-hint">按住卡包，向右滑动撕开</p>
      <button class="btn ghost small" data-reveal-open>直接撕开</button>
    </div>`;

  document.body.appendChild(screen);
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => screen.classList.add('show'));

  const timers = new Set<number>();
  const later = (fn: () => void, ms: number): void => {
    const id = window.setTimeout(() => { timers.delete(id); fn(); }, ms);
    timers.add(id);
  };

  const cleanup = (): void => {
    timers.forEach((id) => window.clearTimeout(id));
    timers.clear();
    document.removeEventListener('keydown', onKey);
    screen.remove();
    document.body.classList.remove('no-scroll');
    cleanupActive = null;
  };
  cleanupActive = cleanup;

  const finish = (): void => {
    cleanup();
    opts.onFinish?.();
    window.dispatchEvent(new CustomEvent('rg:refresh'));
  };

  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') finish();
  };
  document.addEventListener('keydown', onKey);
  screen.querySelector('[data-reveal-close]')?.addEventListener('click', finish);

  /* ── 撕包拖拽 ── */
  const packEl = screen.querySelector<HTMLElement>('[data-tear-pack]');
  let dragging = false;
  let startX = 0;
  let dx = 0;
  let opened = false;

  const open = (): void => {
    if (opened) return;
    opened = true;
    sfx.tear();
    packEl?.classList.add('torn');
    later(() => {
      const res = openPack(packId, count);
      if (!res.ok) {
        toast(res.error, 'error');
        finish();
        return;
      }
      sfx.open();
      renderCards(res.outcome);
    }, 320);
  };

  packEl?.addEventListener('pointerdown', (e) => {
    if (opened) return;
    dragging = true;
    startX = e.clientX;
    dx = 0;
    packEl.setPointerCapture(e.pointerId);
    packEl.classList.add('dragging');
  });
  packEl?.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    dx = Math.max(0, Math.min(170, e.clientX - startX));
    packEl.style.setProperty('--dx', `${dx}px`);
    if (dx > 118) {
      dragging = false;
      packEl.classList.remove('dragging');
      open();
    }
  });
  const endDrag = (): void => {
    if (!dragging) return;
    dragging = false;
    packEl?.classList.remove('dragging');
    packEl?.style.setProperty('--dx', '0px');
  };
  packEl?.addEventListener('pointerup', endDrag);
  packEl?.addEventListener('pointercancel', endDrag);
  screen.querySelector('[data-reveal-open]')?.addEventListener('click', open);

  /* ── 翻牌 ── */
  function renderCards(outcome: OpenOutcome): void {
    const cards = outcome.opening.cards;
    const many = cards.length > 5;
    const packs = Math.floor(cards.length / pack!.cards);
    screen.innerHTML = `
      <div class="reveal-top">
        <div class="reveal-title">
          <span>REVEAL / ${packs} 包 · ${cards.length} 张</span>
          <h2>${pack!.name}</h2>
        </div>
        <button class="btn ghost small" data-reveal-skip>全部翻开</button>
        <button class="icon-btn" data-reveal-close aria-label="关闭">${icon('x', 'w-5 h-5')}</button>
      </div>
      <div class="reveal-grid ${many ? 'many' : 'few'}" data-reveal-grid>
        ${cards.map((c, i) => revealSlot(c, i, many)).join('')}
      </div>`;
    screen.querySelector('[data-reveal-close]')?.addEventListener('click', finish);

    const grid = screen.querySelector<HTMLElement>('[data-reveal-grid]');
    const slots = Array.from(grid?.querySelectorAll<HTMLElement>('[data-slot]') ?? []);
    let index = 0;
    let summaryShown = false;

    const flip = (slot: HTMLElement): void => {
      if (slot.classList.contains('flipped')) return;
      slot.classList.add('flipped');
      const rarity = (slot.dataset.rarity ?? 'N') as Rarity;
      if (RARITY_RANK[rarity] >= 2) sfx.reveal(rarity);
    };

    const showSummary = (): void => {
      if (summaryShown) return;
      summaryShown = true;
      slots.forEach(flip);
      const ur = cards.filter((c) => c.rarity === 'UR').length;
      const ssr = cards.filter((c) => c.rarity === 'SSR').length;
      const fresh = cards.filter((c) => c.isNew).length;
      const ach = outcome.newAchievements;
      const lineups = outcome.newLineups;
      const canAgain = Boolean(opts.onAgain) && (getSave().inventory[packId] ?? 0) >= 1;
      const summary = document.createElement('div');
      summary.className = 'reveal-summary';
      summary.innerHTML = `
        <div class="rs-head">
          <div><b>${cards.length} 张卡</b><span>新卡 ${fresh} · UR ${ur} · SSR ${ssr}</span></div>
          ${outcome.leveledTo ? `<span class="rs-level">升级 Lv.${outcome.leveledTo}</span>` : ''}
        </div>
        ${ach.length || lineups.length ? `<div class="rs-chips">
          ${ach.map((a) => `<span class="rs-chip gold">${icon(a.icon, 'w-3 h-3')}${a.name} +${a.gold} 金币</span>`).join('')}
          ${lineups.map((l) => `<span class="rs-chip">${icon('trophy', 'w-3 h-3')}${l.name}</span>`).join('')}
        </div>` : ''}
        <div class="rs-actions">
          ${canAgain ? `<button class="btn primary" data-reveal-again>${icon('repeat', 'w-4 h-4')}${packs > 1 ? `再开 ${packs} 包` : '再开一包'}</button>` : ''}
          <a class="btn ghost" href="#/dex" data-close-reveal>去图鉴</a>
          <button class="btn ghost" data-close-reveal>收下</button>
        </div>
        <small class="rs-note">最高稀有度 ${RARITY_META[bestOf(cards)].name} · 剩余库存 ${getSave().inventory[packId] ?? 0} 包</small>`;
      screen.appendChild(summary);
      requestAnimationFrame(() => summary.classList.add('show'));
      summary.querySelectorAll('[data-close-reveal]').forEach((el) => el.addEventListener('click', finish));
      summary.querySelector('[data-reveal-again]')?.addEventListener('click', () => {
        cleanup();
        opts.onAgain?.();
      });
      if (ach.length) later(() => sfx.achievement(), 120);
    };

    const step = (): void => {
      if (index >= slots.length) {
        later(showSummary, many ? 260 : 340);
        return;
      }
      flip(slots[index]!);
      index += 1;
      later(step, many ? 95 : 230);
    };

    slots.forEach((slot) => slot.addEventListener('click', () => flip(slot)));
    screen.querySelector('[data-reveal-skip]')?.addEventListener('click', showSummary);
    later(step, 260);
  }
}

function bestOf(cards: PullResult[]): Rarity {
  return cards.reduce<Rarity>((best, c) => (RARITY_RANK[c.rarity] > RARITY_RANK[best] ? c.rarity : best), 'N');
}

function revealSlot(card: PullResult, index: number, many: boolean): string {
  const p = card.player;
  const num = String(index + 1).padStart(2, '0');
  return `<div class="reveal-card r-${p.rarity} ${many ? 'small' : ''}" data-slot="${index}" data-rarity="${p.rarity}" style="--accent:${RARITY_META[p.rarity].color};--soft:${RARITY_META[p.rarity].soft}">
    <div class="reveal-back">
      <span>RIFT GACHA</span>
      <b>NO.${num}</b>
      <i>${icon('sparkles', 'w-6 h-6')}</i>
      <small>点击翻开</small>
    </div>
    <div class="reveal-front">
      ${cardHTML(p, { owned: true, count: 0, isNew: card.isNew, showActions: false, interactive: false, compact: many })}
      ${card.isNew ? '<span class="reveal-new">NEW</span>' : ''}
    </div>
  </div>`;
}
