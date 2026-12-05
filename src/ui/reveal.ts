import { RARITY_META, RARITY_ORDER } from '../data/meta';
import { PACK_BY_ID } from '../data/packs';
import { PLAYERS } from '../data/players';
import type { PackId, PullResult } from '../data/types';
import { getSave } from '../core/persistence';
import { openPack, type OpenOutcome } from '../core/engine';
import { sfx } from '../core/sounds';
import { cardHTML } from './card';
import { icon } from './icons';
import { toast } from './shell';

interface RevealOptions {
  onFinish?: () => void;
}

/** 开包流程：拖拽撕包 → 逐张翻牌 → 汇总 */
export function startPackOpening(packId: PackId, opts: RevealOptions = {}): void {
  const pack = PACK_BY_ID.get(packId);
  if (!pack) return;
  const save = getSave();

  if (save.gold < pack.price) {
    toast(`金币不足，还差 ${pack.price - save.gold} 金币`, 'error');
    sfx.error();
    return;
  }

  document.querySelector('#reveal-screen')?.remove();

  const root = document.createElement('div');
  root.className = 'reveal-screen';
  root.id = 'reveal-screen';
  root.innerHTML = `
    <div class="reveal-top">
      <span class="rt-title">${pack.name} · ${pack.subtitle}</span>
      <div class="rt-actions">
        <button class="btn small ghost" data-reveal-skip style="display:none">跳过翻牌</button>
        <button class="icon-btn" data-reveal-close title="关闭" aria-label="关闭" style="background:rgba(244,241,231,.08);border-color:rgba(244,241,231,.4);color:#fff;box-shadow:none">${icon('x', 'w-4 h-4')}</button>
      </div>
    </div>
    <div data-reveal-body style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;width:100%">
      <div class="pack-stage">
        <div class="burst"></div>
        <div class="burst b2"></div>
        <div class="pack-3d" style="--pack-color:${pack.color}" data-pack>
          <div class="pack-emblem">${icon(pack.cover, 'w-12 h-12')}</div>
          <div class="tear-line"></div>
          <div class="drag-knob">${icon('arrow-right', 'w-5 h-5')}</div>
          <div class="tear-hint">→ 向右拖拽撕开</div>
          <span class="pack-star">${pack.cards} 张</span>
        </div>
      </div>
      <div class="tear-instruction">
        <span>按住卡包，向右滑动撕开</span>
        <kbd>或直接点击卡包</kbd>
      </div>
    </div>
  `;
  document.body.appendChild(root);
  document.body.style.overflow = 'hidden';

  const cleanup = (): void => {
    root.remove();
    document.body.style.overflow = '';
    document.removeEventListener('keydown', onKey);
    opts.onFinish?.();
    window.dispatchEvent(new CustomEvent('rg:refresh'));
  };

  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') cleanup();
  };
  document.addEventListener('keydown', onKey);

  root.querySelector<HTMLElement>('[data-reveal-close]')?.addEventListener('click', cleanup);

  const packEl = root.querySelector<HTMLElement>('[data-pack]');
  if (!packEl) return;

  let dragging = false;
  let startX = 0;
  let progress = 0;
  let opened = false;

  const resetPack = (): void => {
    dragging = false;
    progress = 0;
    packEl.classList.remove('dragging');
    packEl.style.transform = '';
    const hint = packEl.querySelector<HTMLElement>('.tear-hint');
    if (hint) hint.textContent = '→ 向右拖拽撕开';
  };

  const open = (): void => {
    if (opened) return;
    opened = true;
    dragging = false;
    packEl.classList.remove('dragging');
    packEl.style.transform = '';
    sfx.tear();
    setTimeout(() => sfx.open(), 120);
    const result = openPack(packId);
    if (!result.ok) {
      toast(result.error, 'error');
      sfx.error();
      cleanup();
      return;
    }
    packEl.classList.add('opened');
    setTimeout(() => showCards(result.outcome), 420);
  };

  packEl.addEventListener('pointerdown', (e) => {
    if (opened) return;
    dragging = true;
    startX = e.clientX;
    packEl.setPointerCapture(e.pointerId);
    packEl.classList.add('dragging');
    e.preventDefault();
  });

  packEl.addEventListener('pointermove', (e) => {
    if (!dragging || opened) return;
    const dx = Math.max(0, e.clientX - startX);
    progress = Math.min(1, dx / 130);
    packEl.style.transform = `translateX(${progress * 26}px) rotate(${progress * 4}deg)`;
    packEl.style.filter = `brightness(${1 + progress * 0.18})`;
    const hit = packEl.querySelector<HTMLElement>('.tear-hint');
    if (hit) hit.textContent = progress >= 1 ? '撕开！' : `继续拖拽 ${Math.round(progress * 100)}%`;
    if (progress >= 1) open();
  });

  const endDrag = (): void => {
    if (!dragging || opened) return;
    resetPack();
    packEl.style.filter = '';
  };
  packEl.addEventListener('pointerup', endDrag);
  packEl.addEventListener('pointercancel', endDrag);
  packEl.addEventListener('click', () => {
    if (opened) return;
    open();
  });

  function showCards(outcome: OpenOutcome): void {
    const { opening } = outcome;
    const body = root.querySelector<HTMLElement>('[data-reveal-body]');
    if (!body) return;
    const skipBtn = root.querySelector<HTMLButtonElement>('[data-reveal-skip]');
    if (skipBtn) skipBtn.style.display = '';

    const bestRarity = opening.cards.reduce(
      (best, c) => (RARITY_ORDER.indexOf(c.rarity) > RARITY_ORDER.indexOf(best) ? c.rarity : best),
      'N' as PullResult['rarity'],
    );

    body.innerHTML = `
      <div class="reveal-pack-label">${PACK_BY_ID.get(packId)?.name ?? ''} · ${opening.cards.length} 张</div>
      <div class="reveal-cards">
        ${opening.cards
          .map(
            (card, i) => `
          <div class="reveal-card-slot" data-slot="${i}">
            <div class="flip-face flip-back">${icon('logo', 'w-10 h-10')}</div>
            ${cardHTML(card.player, { size: 'big', showNumber: false })}
            ${card.isNew ? '<span class="reveal-new-badge">NEW</span>' : ''}
            ${card.essence > 0 ? `<span class="reveal-card-essence">+${card.essence} 精粹</span>` : ''}
          </div>`,
          )
          .join('')}
      </div>
      <div class="reveal-summary" data-summary></div>
    `;

    const slots = Array.from(body.querySelectorAll<HTMLElement>('[data-slot]'));
    let revealed = 0;
    let summaryShown = false;

    const showSummary = (): void => {
      if (summaryShown) return;
      summaryShown = true;
      if (skipBtn) skipBtn.style.display = 'none';
      const summary = body.querySelector<HTMLElement>('[data-summary]');
      if (!summary) return;

      const newCount = opening.cards.filter((c) => c.isNew).length;
      const essence = opening.cards.reduce((sum, c) => sum + c.essence, 0);
      const urCount = opening.cards.filter((c) => c.rarity === 'UR').length;
      const ssrCount = opening.cards.filter((c) => c.rarity === 'SSR').length;

      const achChips = outcome.newAchievements
        .map((a) => `<span class="badge" style="border-color:#c8a24a;color:#c8a24a">${icon('trophy', 'w-3 h-3')} ${a.name} +${a.gold} 金币</span>`)
        .join(' ');
      const lineupChips = outcome.newLineups
        .map((l) => `<span class="badge" style="border-color:#37c07a;color:#37c07a">${icon('users', 'w-3 h-3')} 羁绊激活：${l.name} +${l.gold} 金币</span>`)
        .join(' ');
      const levelLine = outcome.leveledTo
        ? `<div class="rs-line" style="color:#c8a24a">${icon('bolt', 'w-4 h-4')} 升级！当前等级 Lv.${outcome.leveledTo}</div>`
        : '';

      outcome.newAchievements.forEach((a, i) => setTimeout(() => { toast(`成就解锁：${a.name}`, 'gold'); sfx.achievement(); }, 300 + i * 220));
      outcome.newLineups.forEach((l, i) => setTimeout(() => { toast(`阵容羁绊激活：${l.name}`, 'success'); sfx.lineup(); }, 500 + i * 260));

      summary.innerHTML = `
        ${levelLine}
        <div class="rs-line">
          ${newCount > 0 ? `新增 <b style="color:#c8a24a">${newCount}</b> 位选手` : '全部是重复卡'}${essence > 0 ? ` · 重复卡转化 <b style="color:#c8a24a">${essence}</b> 精粹` : ''}
          ${urCount > 0 ? ` · <b style="color:#ff6b5e">UR ×${urCount}</b>` : ssrCount > 0 ? ` · <b style="color:#ffb347">SSR ×${ssrCount}</b>` : ''}
        </div>
        ${achChips || lineupChips ? `<div class="rs-line" style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center">${achChips}${lineupChips}</div>` : ''}
        <div class="rs-actions">
          <button class="btn primary" data-again>${icon('repeat', 'w-4 h-4')} 再开一包（${(PACK_BY_ID.get(packId)?.price ?? 0).toLocaleString()} 金币）</button>
          <button class="btn ghost" data-goto-dex>${icon('album', 'w-4 h-4')} 去图鉴</button>
          <button class="btn ghost" data-finish>收下</button>
        </div>
        <div class="rs-line" style="font-size:10px;opacity:.5">最高稀有度 ${RARITY_META[bestRarity].en} · 卡池 ${PACK_BY_ID.get(packId)?.subtitle ?? ''}</div>
      `;
      requestAnimationFrame(() => summary.classList.add('show'));

      summary.querySelector<HTMLButtonElement>('[data-again]')?.addEventListener('click', () => {
        const current = getSave();
        const price = PACK_BY_ID.get(packId)?.price ?? 0;
        if (current.gold < price) {
          toast('金币不足，去商店领取补给吧', 'error');
          sfx.error();
          return;
        }
        cleanup();
        startPackOpening(packId, opts);
      });
      summary.querySelector<HTMLButtonElement>('[data-goto-dex]')?.addEventListener('click', () => {
        cleanup();
        location.hash = '#/dex';
      });
      summary.querySelector<HTMLButtonElement>('[data-finish]')?.addEventListener('click', cleanup);
    };

    const revealNext = (): void => {
      const slot = slots[revealed];
      if (!slot) {
        showSummary();
        return;
      }
      slot.classList.add('shown');
      const card = opening.cards[revealed];
      if (card) sfx.reveal(card.rarity);
      revealed += 1;
      if (revealed >= slots.length) {
        setTimeout(showSummary, 520);
      } else {
        setTimeout(revealNext, 200);
      }
    };

    skipBtn?.addEventListener('click', () => {
      slots.forEach((s) => s.classList.add('shown'));
      revealed = slots.length;
      setTimeout(showSummary, 200);
    });

    setTimeout(revealNext, 260);
  }
}

/** 仅供调试/分享：找到某张卡的持有数量 */
export function ownedCount(playerId: string): number {
  const p = PLAYERS.find((x) => x.id === playerId);
  if (!p) return 0;
  return getSave().dex[playerId]?.count ?? 0;
}
