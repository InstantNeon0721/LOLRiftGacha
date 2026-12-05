import { RARITY_META } from '../data/meta';
import { PLAYERS, PLAYER_NUMBER, getPlayer } from '../data/players';
import { PACKS } from '../data/packs';
import type { Rarity } from '../data/types';
import { getSave } from '../core/persistence';
import {
  CRAFT_COST,
  EXCHANGE_ESSENCE,
  EXCHANGE_GOLD,
  canClaimDaily,
  claimDaily,
  collectionSummary,
  craft,
  dustDuplicates,
  exchangeGoldToEssence,
} from '../core/engine';
import { startPackOpening } from '../ui/reveal';
import { cardHTML } from '../ui/card';
import { icon } from '../ui/icons';
import { fmt, toast } from '../ui/shell';
import { sfx } from '../core/sounds';

type CraftRarity = Exclude<Rarity, 'N'>;
let craftRarity: CraftRarity = 'SR';
let craftId = '';

const FEATURED: string[] = ['worlds', 'allstar', 'mythic'];

function craftCandidates(rarity: CraftRarity): typeof PLAYERS {
  return PLAYERS.filter((p) => p.rarity === rarity).sort((a, b) => (PLAYER_NUMBER.get(a.id) ?? 0) - (PLAYER_NUMBER.get(b.id) ?? 0));
}

function ensureCraftSelection(): void {
  const list = craftCandidates(craftRarity);
  if (!list.some((p) => p.id === craftId)) craftId = list[0]?.id ?? '';
}

function craftPanelHTML(): string {
  ensureCraftSelection();
  const save = getSave();
  const list = craftCandidates(craftRarity);
  const cost = CRAFT_COST[craftRarity];
  const selected = getPlayer(craftId);
  const owned = selected ? save.dex[selected.id]?.count ?? 0 : 0;
  const affordable = save.essence >= cost;

  return `
  <div class="market-panel">
    <div>
      <div class="mp-kicker">Targeted Craft</div>
      <h3>${icon('target', 'w-5 h-5')} 定向合成</h3>
    </div>
    <p>用精粹直接合成指定稀有度的选手。合成同样会计入图鉴，并可能激活阵容羁绊与成就。</p>
    <div class="filter-group">
      ${(['R', 'SR', 'SSR', 'UR'] as CraftRarity[])
        .map((r) => `<button class="chip ${craftRarity === r ? 'on' : ''}" data-craft-rarity="${r}" style="${craftRarity === r ? '' : `color:${RARITY_META[r].color};border-color:${RARITY_META[r].color}55`}">${r} · ${CRAFT_COST[r]} 精粹</button>`)
        .join('')}
    </div>
    <div class="craft-select">
      <select data-craft-player aria-label="选择合成选手">
        ${list
          .map((p) => {
            const n = save.dex[p.id]?.count ?? 0;
            return `<option value="${p.id}" ${p.id === craftId ? 'selected' : ''}>${p.name} · ${p.team}${n > 0 ? `（已拥有 ×${n}）` : ''}</option>`;
          })
          .join('')}
      </select>
      <div class="craft-cost">
        <span>合成花费</span>
        <span style="color:${affordable ? 'var(--ink)' : 'var(--red)'}">${icon('gem', 'w-3 h-3')} ${cost}（持有 ${fmt(save.essence)}）</span>
      </div>
      <button class="btn primary block" data-craft ${affordable && selected ? '' : 'disabled'}>
        ${selected ? `合成 ${selected.name}${owned > 0 ? `（第 ${owned + 1} 张）` : ''}` : '请选择选手'}
      </button>
    </div>
  </div>`;
}

function packRowHTML(packId: string): string {
  const pack = PACKS.find((p) => p.id === packId);
  if (!pack) return '';
  const save = getSave();
  const affordable = save.gold >= pack.price;
  return `<div class="market-pack-row">
    <div class="mp-art" style="background:${pack.color}">${icon(pack.cover, 'w-4 h-4')}</div>
    <div class="mp-info">
      <b>${pack.name}</b>
      <span>${pack.cards} 张 · ${pack.subtitle}</span>
    </div>
    <div style="display:flex;align-items:center;gap:8px">
      <span class="market-price">${icon('coins', 'w-3 h-3')} ${fmt(pack.price)}</span>
      <button class="btn small ${affordable ? 'primary' : ''}" data-market-pack="${pack.id}" ${affordable ? '' : 'disabled'}>开</button>
    </div>
  </div>`;
}

export const marketView = {
  render(): string {
    const save = getSave();
    const summary = collectionSummary();
    const dailyReady = canClaimDaily();
    const exchangeTimes = [1, 5];
    const packRows = FEATURED.map((id) => packRowHTML(id)).join('');

    return `
    <div class="view-head">
      <div class="view-title">
        <span class="view-kicker">STORE / 商店</span>
        <h1>峡谷商店</h1>
        <p>用每日补给、金币兑换与重复卡分解来支撑你的收藏计划。所有交易只影响本地存档，没有内购，也没有概率付费墙。</p>
      </div>
      <div class="view-actions">
        <span class="badge" style="border-color:#c8a24a;color:#9a7b2f">${icon('coins', 'w-3 h-3')} ${fmt(save.gold)}</span>
        <span class="badge" style="border-color:#6d3f9e;color:#6d3f9e">${icon('gem', 'w-3 h-3')} ${fmt(save.essence)}</span>
      </div>
    </div>

    <div class="market-grid">
      <div class="market-panel">
        <div>
          <div class="mp-kicker">Daily Supply</div>
          <h3>${icon('gift', 'w-5 h-5')} 每日补给</h3>
        </div>
        <p>每天 00:00（本地时间）刷新。金币可用于开包；精粹用于定向合成。</p>
        <div class="market-row" style="border-top:none">
          <div class="mr-label">
            <b>峡谷补给包</b>
            <span>300 金币 + 40 精粹</span>
          </div>
          ${dailyReady ? `<button class="btn small gold" data-market-daily>领取</button>` : `<span class="badge" style="border-color:#8b8674;color:#8b8674">已领取</span>`}
        </div>
        <div class="market-row">
          <div class="mr-label">
            <b>今日概率状态</b>
            <span>等级 Lv.${save.level} · 距上次 UR 已 ${save.pity} 抽</span>
          </div>
          <span style="font-family:var(--font-mono);font-size:10px;color:var(--ink-faint)">${save.pity}/40 保底</span>
        </div>
      </div>

      <div class="market-panel">
        <div>
          <div class="mp-kicker">Exchange</div>
          <h3>${icon('repeat', 'w-5 h-5')} 金币兑换精粹</h3>
        </div>
        <p>把用不完的金币换成精粹，用于合成心仪选手。兑换比例固定，没有浮动汇率。</p>
        ${exchangeTimes
          .map(
            (times) => `<div class="market-row">
              <div class="mr-label">
                <b>${fmt(EXCHANGE_GOLD * times)} 金币 → ${EXCHANGE_ESSENCE * times} 精粹</b>
                <span>${times === 1 ? '单次兑换' : '批量兑换 · 更省点击'}</span>
              </div>
              <button class="btn small" data-exchange="${times}" ${save.gold >= EXCHANGE_GOLD * times ? '' : 'disabled'}>兑换</button>
            </div>`,
          )
          .join('')}
      </div>

      <div class="market-panel">
        <div>
          <div class="mp-kicker">Dust Duplicates</div>
          <h3>${icon('layers', 'w-5 h-5')} 重复卡分解</h3>
        </div>
        <p>分解所有重复卡（每张仅保留 1 张），按稀有度返还精粹。这个操作不可撤销，适合图鉴后期。</p>
        <div class="market-row" style="border-top:none">
          <div class="mr-label">
            <b>当前重复卡</b>
            <span>共 ${summary.duplicates} 张可分解</span>
          </div>
          <button class="btn small ${summary.duplicates > 0 ? '' : ''}" data-dust ${summary.duplicates > 0 ? '' : 'disabled'}>全部分解</button>
        </div>
        <div class="market-row">
          <div class="mr-label">
            <b>预计获得</b>
            <span>按重复卡稀有度折算</span>
          </div>
          <span class="market-price">${icon('gem', 'w-3 h-3')} ${summary.duplicates > 0 ? '按卡计算' : '暂无'}</span>
        </div>
      </div>

      ${craftPanelHTML()}

      <div class="market-panel" style="grid-column:span 1">
        <div>
          <div class="mp-kicker">Quick Open</div>
          <h3>${icon('box', 'w-5 h-5')} 热门卡包</h3>
        </div>
        <p>不想回首页？这里可以直接开限定卡包。价格与首页一致。</p>
        <div style="display:flex;flex-direction:column;gap:8px">${packRows}</div>
      </div>
    </div>

    <div class="panel" style="margin-top:22px;display:flex;gap:14px;align-items:center;flex-wrap:wrap">
      ${cardHTML(getPlayer('faker')!, {
        size: 'mini',
        showNumber: false,
        count: save.dex.faker?.count ?? 0,
        locked: !save.dex.faker,
      })}
      <div style="flex:1;min-width:240px">
        <strong style="font-size:13px">收藏小贴士</strong>
        <p style="font-size:11.5px;color:var(--ink-soft);line-height:1.6;margin-top:4px">UR 与 SSR 的重复卡返还精粹最多。若想定向补齐某个阵容，优先在图鉴里筛选“未拥有”，再对比商店合成价格与开包期望。</p>
        <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
          <a class="btn tiny" href="#/dex">打开图鉴</a>
          <a class="btn tiny ghost" href="#/lineups">查看阵容</a>
        </div>
      </div>
    </div>`;
  },

  mount(root: HTMLElement): void {
    const paint = (): void => {
      root.innerHTML = marketView.render();
      marketView.mount(root);
    };

    root.querySelector('[data-market-daily]')?.addEventListener('click', () => {
      const r = claimDaily();
      if (r.ok) {
        sfx.coin();
        toast(`补给到账：${r.gold} 金币 + ${r.essence} 精粹`, 'success');
        paint();
      } else {
        toast(r.msg, 'error');
      }
    });

    root.querySelectorAll<HTMLElement>('[data-exchange]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const times = Number(btn.dataset.exchange ?? '1');
        const r = exchangeGoldToEssence(times);
        if (r.ok) {
          sfx.coin();
          toast(r.msg, 'success');
          paint();
        } else {
          toast(r.msg, 'error');
        }
      });
    });

    root.querySelector('[data-dust]')?.addEventListener('click', () => {
      const result = dustDuplicates();
      if (result.count > 0) {
        sfx.coin();
        toast(`分解 ${result.count} 张重复卡，获得 ${result.essence} 精粹`, 'success');
      } else {
        toast('没有可分解的重复卡', 'info');
      }
      paint();
    });

    root.querySelectorAll<HTMLElement>('[data-craft-rarity]').forEach((chip) => {
      chip.addEventListener('click', () => {
        craftRarity = (chip.dataset.craftRarity ?? 'SR') as CraftRarity;
        craftId = '';
        paint();
        sfx.click();
      });
    });

    root.querySelector<HTMLSelectElement>('[data-craft-player]')?.addEventListener('change', (e) => {
      craftId = (e.target as HTMLSelectElement).value;
      const btn = root.querySelector<HTMLButtonElement>('[data-craft]');
      const p = getPlayer(craftId);
      if (btn && p) {
        const owned = getSave().dex[p.id]?.count ?? 0;
        btn.textContent = `合成 ${p.name}${owned > 0 ? `（第 ${owned + 1} 张）` : ''}`;
      }
    });

    root.querySelector('[data-craft]')?.addEventListener('click', () => {
      if (!craftId) return;
      const r = craft(craftId);
      if (r.ok) {
        sfx.achievement();
        toast(r.msg, 'success');
        paint();
      } else {
        sfx.error();
        toast(r.msg, 'error');
      }
    });

    root.querySelectorAll<HTMLElement>('[data-market-pack]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const packId = btn.dataset.marketPack;
        if (!packId) return;
        startPackOpening(packId as never, { onFinish: paint });
      });
    });
  },
};
