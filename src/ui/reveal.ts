import { effectiveOdds, openPack, type OpenOutcome } from '../core/engine';
import { getSave } from '../core/persistence';
import { sfx } from '../core/sounds';
import { PACK_BY_ID } from '../data/packs';
import { ERA_META, RARITY_META, RARITY_ORDER, ROLE_META, flagEmoji } from '../data/meta';
import { PLAYER_NUMBER, getStats } from '../data/players';
import type { PackId, Player, PlayerStats, PullResult, Rarity } from '../data/types';
import { icon } from './icons';
import { handleCardAction, radarHTML, rankText, teamMeta } from './card';
import { toast } from './shell';

interface RevealOptions {
  onFinish?: () => void;
  /** 结算后的“再开一包”动作；不传则隐藏按钮 */
  onAgain?: () => void;
  /** 一次连开几包，1-10，默认 1 */
  count?: number;
}

interface StatLabel {
  key: keyof PlayerStats;
  label: string;
}

const STATS: StatLabel[] = [
  { key: 'honor', label: '荣誉' },
  { key: 'major', label: '大赛' },
  { key: 'lane', label: '对线' },
  { key: 'team', label: '团战' },
  { key: 'intl', label: '国际' },
  { key: 'exp', label: '资历' },
];

const RARITY_RANK: Record<Rarity, number> = { N: 0, R: 1, SR: 2, SSR: 3, UR: 4 };

let cleanupActive: (() => void) | null = null;

/** 打开一个卡包（库存需已存在），先撕包，再一张张翻牌 */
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
  screen.innerHTML = tearHTML(pack.name, pack.subtitle, pack.color, pack.cover, pack.tag ?? 'SUPPLY', pack.cards, count);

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
    if (e.key === 'ArrowRight') screen.querySelector<HTMLElement>('[data-one-next]')?.click();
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

  /* ── 单张翻牌 ── */
  function renderCards(outcome: OpenOutcome): void {
    const cards = outcome.opening.cards;
    const packed = Math.max(1, Math.floor(cards.length / pack!.cards));
    let index = 0;
    let ended = false;

    screen.classList.add('cards-mode');
    screen.innerHTML = `
      <div class="reveal-head">
        <div class="rh-left">
          <span class="rh-pack">${pack!.name}${packed > 1 ? ` ×${packed}` : ''}</span>
          <div class="rh-dots" data-reveal-dots>${dotsHTML(cards, 0)}</div>
        </div>
        <span class="rh-xp">${icon('bolt', 'w-3 h-3')}经验 +${outcome.xpGained} 格</span>
        <button class="rh-skip" data-reveal-skip>跳过</button>
        <button class="icon-btn tiny" data-reveal-close aria-label="关闭">${icon('x', 'w-4 h-4')}</button>
      </div>
      <div class="one-stage" data-one-stage></div>`;

    screen.querySelector('[data-reveal-close]')?.addEventListener('click', finish);
    screen.querySelector('[data-reveal-skip]')?.addEventListener('click', () => {
      if (ended) return;
      ended = true;
      endCards(outcome);
    });

    screen.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (handleCardAction(target)) return;
      const next = target.closest<HTMLElement>('[data-one-next]');
      if (next) {
        if (ended) return;
        if (index >= cards.length - 1) {
          ended = true;
          endCards(outcome);
        } else {
          index += 1;
          renderStage();
        }
        return;
      }
      if (target.closest('.one-card') && !target.closest('.one-tool')) {
        screen.querySelector('.one-card')?.classList.add('revealed');
      }
    });

    function renderStage(): void {
      const card = cards[index]!;
      const stage = screen.querySelector<HTMLElement>('[data-one-stage]');
      if (!stage) return;
      const dots = screen.querySelector<HTMLElement>('[data-reveal-dots]');
      if (dots) dots.innerHTML = dotsHTML(cards, index);
      stage.innerHTML = `
        <div class="one-count"><b>${String(index + 1).padStart(2, '0')}</b><span>/ ${String(cards.length).padStart(2, '0')}</span></div>
        <div class="one-card r-${card.player.rarity}" data-one-card>
          <div class="one-back">
            <span class="ob-kicker">RIFT GACHA · SCOUT FILE</span>
            <b>NO.${String(index + 1).padStart(2, '0')}</b>
            <i>${icon('sparkles', 'w-8 h-8')}</i>
            <small>点击翻开</small>
          </div>
          <div class="one-front">${oneCardHTML(card)}</div>
        </div>
        <button class="one-next" data-one-next>
          <span>${index === cards.length - 1 ? '收下全部' : '下一张'}</span>
          <small>${index + 1} / ${cards.length}</small>
          <i>${icon('chevron-right', 'w-4 h-4')}</i>
        </button>`;
      const cardEl = screen.querySelector<HTMLElement>('.one-card');
      later(() => {
        cardEl?.classList.add('revealed');
        if (RARITY_RANK[card.rarity] >= 2) sfx.reveal(card.rarity);
      }, 260);
    }

    function endCards(current: OpenOutcome): void {
      if (current.leveledTo && current.leveledFrom) {
        showLevelUp(current, showEnd);
      } else {
        showEnd(current);
      }
    }

    function showLevelUp(current: OpenOutcome, after: (o: OpenOutcome) => void): void {
      const from = current.leveledFrom!;
      const to = current.leveledTo!;
      const oldOdds = effectiveOdds(packId, from);
      const newOdds = effectiveOdds(packId, to);
      const layer = document.createElement('div');
      layer.className = 'levelup-layer';
      layer.innerHTML = `
        <div class="levelup-card">
          <div class="lu-rays"></div>
          <span class="lu-kicker">LEVEL UP</span>
          <div class="lu-levels"><span>${from}</span><i>→</i><b>${to}</b><em>级</em></div>
          <span class="lu-chest">${icon('gift', 'w-4 h-4')}升级宝箱 ×${Math.max(1, to - from)}</span>
          <div class="lu-rows">
            ${RARITY_ORDER.map((r) => `
              <div class="lu-row">
                <span class="lu-pill" style="background:${RARITY_META[r].color}">${r}</span>
                <span class="lu-old">${fmtPct(oldOdds[r])}</span>
                <i>→</i>
                <span class="lu-new">${fmtPct(newOdds[r])}</span>
              </div>`).join('')}
          </div>
          <button class="lu-btn" data-lu-close>太棒了！</button>
        </div>`;
      screen.appendChild(layer);
      sfx.achievement();
      requestAnimationFrame(() => layer.classList.add('show'));
      layer.querySelector('[data-lu-close]')?.addEventListener('click', () => {
        layer.remove();
        after(current);
      });
    }

    function showEnd(current: OpenOutcome): void {
      screen.classList.add('ended');
      const cards = current.opening.cards;
      const fresh = cards.filter((c) => c.isNew).length;
      const ur = cards.filter((c) => c.rarity === 'UR').length;
      const ssr = cards.filter((c) => c.rarity === 'SSR').length;
      const best = bestOf(cards);
      const canAgain = Boolean(opts.onAgain) && (getSave().inventory[packId] ?? 0) >= 1;
      const sheet = document.createElement('div');
      sheet.className = 'end-sheet';
      sheet.innerHTML = `
        <span class="es-kicker">PACK COMPLETE</span>
        <h2>${cards.length} 张卡</h2>
        <p class="es-line">新卡 ${fresh} · UR ${ur} · SSR ${ssr} · 最高 ${RARITY_META[best].name}</p>
        ${current.newAchievements.length || current.newLineups.length ? `<div class="es-chips">
          ${current.newAchievements.map((a) => `<span class="rs-chip gold">${icon(a.icon, 'w-3 h-3')}${a.name} +${a.gold} 金币</span>`).join('')}
          ${current.newLineups.map((l) => `<span class="rs-chip">${icon('trophy', 'w-3 h-3')}${l.name}</span>`).join('')}
        </div>` : ''}
        <div class="es-actions">
          ${canAgain ? `<button class="btn primary" data-es-again>${icon('repeat', 'w-4 h-4')}再开一包</button>` : ''}
          <a class="btn ghost" href="#/dex" data-es-close>去图鉴</a>
          <button class="btn ghost" data-es-close>收下</button>
        </div>
        <small class="es-note">剩余库存 ${getSave().inventory[packId] ?? 0} 包</small>`;
      screen.appendChild(sheet);
      requestAnimationFrame(() => sheet.classList.add('show'));
      sheet.querySelectorAll('[data-es-close]').forEach((el) => el.addEventListener('click', finish));
      sheet.querySelector('[data-es-again]')?.addEventListener('click', () => {
        cleanup();
        opts.onAgain?.();
      });
      if (current.newAchievements.length) later(() => sfx.achievement(), 160);
    }

    renderStage();
  }
}

function tearHTML(name: string, subtitle: string, color: string, cover: string, tag: string, cards: number, count: number): string {
  return `
    <div class="reveal-top">
      <div class="reveal-title">
        <span>OPENING / ${name}${count > 1 ? ` ×${count}` : ''}</span>
        <h2>${subtitle}</h2>
      </div>
      <button class="icon-btn" data-reveal-close aria-label="关闭">${icon('x', 'w-5 h-5')}</button>
    </div>
    <div class="tear-stage">
      <div class="tear-pack" data-tear-pack style="--pack:${color}">
        <div class="tear-pack-face">
          <span class="tp-kicker">RIFT GACHA · ${tag}</span>
          <span class="tp-count">${count > 1 ? `×${count} 包` : `${cards} 张`}</span>
          <div class="tp-emblem">${icon(cover, 'w-10 h-10')}</div>
          <strong>${name}</strong>
          <small>${subtitle}</small>
        </div>
        <div class="tear-line"><span>TEAR ▸</span></div>
        <div class="tear-knob" data-tear-knob>${icon('chevron-right', 'w-4 h-4')}</div>
      </div>
      <p class="tear-hint">按住卡包，向右滑动撕开</p>
      <button class="btn ghost small" data-reveal-open>直接撕开</button>
    </div>`;
}

function dotsHTML(cards: PullResult[], active: number): string {
  return cards
    .map((c, i) => `<i class="${i < active ? 'done' : ''} ${i === active ? 'cur' : ''}" style="--dot:${RARITY_META[c.rarity].color}" title="${c.player.name} · ${c.rarity}"></i>`)
    .join('');
}

function fmtPct(value: number): string {
  return `${(value * 100).toFixed(4)}%`;
}

function statRarity(value: number): Rarity {
  if (value >= 90) return 'UR';
  if (value >= 82) return 'SSR';
  if (value >= 72) return 'SR';
  if (value >= 62) return 'R';
  return 'N';
}

function tagList(player: Player): string[] {
  return [
    `[${player.rarity}] ${ROLE_META[player.role].label}`,
    `[${player.rarity}] ${player.region}`,
    `[${player.rarity}] ${player.country}`,
  ];
}

function oneCardHTML(card: PullResult): string {
  const p = card.player;
  const meta = RARITY_META[p.rarity];
  const team = teamMeta(p.team);
  const stats = getStats(p.id);
  const num = String(PLAYER_NUMBER.get(p.id) ?? 0).padStart(3, '0');
  const stars = `${'★'.repeat(meta.stars)}<i>${'★'.repeat(5 - meta.stars)}</i>`;
  const orbit = STATS.map((s, i) => {
    const value = stats[s.key];
    const rar = statRarity(value);
    return `<div class="orbit-item o${i}">
      <span>${s.label}</span>
      <b>${value}</b>
      <em class="mini-rar r-${rar}">${rar}</em>
    </div>`;
  }).join('');

  return `<article class="one-card-inner r-${p.rarity}" style="--accent:${meta.color};--soft:${meta.soft};--team:${team.color}">
    <header class="one-top">
      <div class="one-toprow">
        <div class="one-topl"><span>NO.${num}</span>${card.isNew ? '<span class="one-new">NEW!</span>' : ''}</div>
        <div class="one-tools">
          <button class="one-tool" data-act="wiki" data-player="${p.id}" title="Leaguepedia 词条" aria-label="Leaguepedia 词条">${icon('book', 'w-3 h-3')}</button>
          <button class="one-tool" data-act="share" data-player="${p.id}" title="分享这张卡" aria-label="分享这张卡">${icon('share', 'w-3 h-3')}</button>
          <button class="one-tool" data-act="fav" data-player="${p.id}" title="收藏" aria-label="收藏">${icon('heart', 'w-3 h-3')}</button>
        </div>
      </div>
      <div class="one-headline">
        <span class="one-ovr">${p.ovr}<small>OVR</small></span>
        <div class="one-name">
          <strong>${p.name}</strong>
          <span>${team.short} · ${p.country}</span>
        </div>
        <span class="one-flag">${flagEmoji(p.country)}</span>
      </div>
      <div class="one-subline">
        <span class="one-rar">${p.rarity}</span>
        <span class="one-stars">${stars}</span>
        <span class="one-era">${ERA_META[p.era].label}</span>
      </div>
    </header>
    <div class="one-body">
      <div class="one-ident">${p.realName} · ${p.region} · ${ROLE_META[p.role].label}</div>
      <div class="one-boxes">
        <div><span>主要荣誉</span><b>${p.titles.length}</b></div>
        <div><span>全池排名</span><b>${rankText(p.id)}</b></div>
        <div><span>当前状态</span><b>${p.status === 'active' ? '现役' : '退役'}</b></div>
      </div>
      <div class="one-radar">
        <div class="one-radar-svg">${radarHTML(stats)}</div>
        ${orbit}
      </div>
      <div class="one-tags">${tagList(p).map((t) => `<span>${t}</span>`).join('')}</div>
      <div class="one-champs">招牌 · ${p.champs.slice(0, 3).join(' / ')}</div>
    </div>
  </article>`;
}

function bestOf(cards: PullResult[]): Rarity {
  return cards.reduce<Rarity>((best, c) => (RARITY_RANK[c.rarity] > RARITY_RANK[best] ? c.rarity : best), 'N');
}
