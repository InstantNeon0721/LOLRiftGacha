import { PACKS, PACK_BY_ID, type PackDef } from '../data/packs';
import { PLAYER_VERSION_COUNT, getVersion, latestVersion } from '../data/versions';
import { getPlayer } from '../data/players';
import { RARITY_META, RARITY_ORDER } from '../data/meta';
import type { PackId } from '../data/types';
import { buyPack, canClaimDaily, claimDaily, collectionSummary, effectiveOdds } from '../core/engine';
import { getSave, xpNeeded } from '../core/persistence';
import { startPackOpening } from '../ui/reveal';
import { icon } from '../ui/icons';
import { fmt, setPackDock, toast, updateShell } from '../ui/shell';

let selected: PackId | null = null;

function ownedPacks(): PackDef[] {
  const save = getSave();
  return PACKS.filter((p) => (save.inventory[p.id] ?? 0) > 0);
}

function currentPack(): PackDef {
  const list = ownedPacks();
  const found = list.find((p) => p.id === selected);
  return found ?? list[0] ?? PACK_BY_ID.get('basic')!;
}

function oddsRows(pack: PackDef): string {
  const odds = effectiveOdds(pack.id);
  const keys = RARITY_ORDER.filter((r) => (odds[r] ?? 0) > 0);
  return keys
    .map((r) => `<div class="pb-row r-${r}"><span>${r}</span><b>${(odds[r] * 100).toFixed(r === 'UR' || r === 'SSR' ? 2 : 1)}%</b></div>`)
    .join('');
}

function stageHTML(): string {
  const save = getSave();
  const pack = currentPack();
  const stock = save.inventory[pack.id] ?? 0;
  const odds = effectiveOdds(pack.id);
  const top = RARITY_ORDER.filter((r) => (odds[r] ?? 0) > 0).pop() ?? 'N';
  return `<div class="stage-grid">
    <div class="pack-3d" data-pack-card>
      <div class="pack-3d-inner">
        <div class="pack-face pack-front" style="--pack:${pack.color}">
          <div class="pf-top"><span>${pack.tag ?? 'SUPPLY'} / ${String(pack.cards).padStart(2, '0')} CARDS</span><b>库存 ${stock}</b></div>
          <div class="pf-emblem">${icon(pack.cover, 'w-12 h-12')}</div>
          <div class="pf-title"><strong>${pack.name}</strong><small>${pack.subtitle}</small></div>
          <div class="pf-foot"><span>${pack.cards} 张 · ${top} 最高</span><span>${fmt(pack.price)} 金</span></div>
          <div class="pf-stripes"></div>
        </div>
        <div class="pack-face pack-back">
          <div class="pb-head"><b>卡池掉率</b><small>Lv.${save.level} 加成</small></div>
          <div class="pb-rows">${oddsRows(pack)}</div>
          <div class="pb-note">
            <span>${pack.guarantee ? `保底 ${RARITY_META[pack.guarantee].label}` : '无额外保底'}</span>
            <span>跨包共享保底 ${save.pity.r}/10 · ${save.pity.sr}/30</span>
          </div>
          <small class="pb-tip">点击 ↻ 翻回正面</small>
        </div>
      </div>
      <button class="flip-btn" data-flip aria-label="翻转卡包">${icon('rotate', 'w-4 h-4')}</button>
    </div>

    <div class="stage-info">
      <span class="eyebrow">SELECTED / 卡包</span>
      <h2>${pack.name}</h2>
      <p class="stage-desc">${pack.desc}</p>
      <div class="stage-actions">
        ${stock > 0
          ? `<button class="btn primary block" data-pull="${pack.id}">${icon('bolt', 'w-4 h-4')}撕开一包 · 库存 ${stock}</button>`
          : `<a class="btn primary block" href="#/market">${icon('store', 'w-4 h-4')}去市场补充卡包</a>`}
        ${stock >= 10 ? `<button class="btn ghost block" data-ten="${pack.id}">${icon('layers', 'w-4 h-4')}十连开 ×10 · 库存 ${stock}</button>` : ''}
        ${pack.source === 'market' ? `<button class="btn ghost small block" data-buy="${pack.id}">购买一包 · ${fmt(pack.price)} 金币</button>` : ''}
      </div>
      <div class="stage-meta">
        <span>${pack.cards} 张 / 包</span>
        <span>${pack.guarantee ? `保底 ${pack.guarantee}` : '共享保底'}</span>
        <span>${PLAYER_VERSION_COUNT} 张赛季卡共享卡池</span>
      </div>
    </div>
  </div>`;
}

function dockHTML(): string {
  const save = getSave();
  const list = ownedPacks();
  if (!list.length) return '';
  const active = currentPack();
  return `<div class="pack-dock-inner">
    ${list.map((p) => `<button class="dock-pack ${p.id === active.id ? 'active' : ''}" data-pack-select="${p.id}" style="--pack:${p.color}">
      <i>${icon(p.cover, 'w-4 h-4')}</i>
      <span>${p.name}</span>
      <b>×${save.inventory[p.id] ?? 0}</b>
    </button>`).join('')}
    <a class="dock-pack market-link" href="#/market"><i>${icon('plus', 'w-4 h-4')}</i><span>补充</span></a>
  </div>`;
}

function dailyHTML(): string {
  const save = getSave();
  const can = canClaimDaily();
  return `<div class="daily-card">
    <div class="daily-head"><span class="eyebrow">DAILY / 补给</span><span class="daily-status">${can ? '可领取' : '今日已领'}</span></div>
    <b>峡谷每日补给</b>
    <p>每天一次，300 金币。连签与任务不在本期范围。</p>
    <button class="btn ${can ? 'primary' : 'ghost'} small block" data-claim-daily ${can ? '' : 'disabled'}>${icon('gift', 'w-4 h-4')}${can ? '领取 300 金币' : '明天再来'}</button>
    <small class="hint">等级 ${save.level} · 经验 ${save.xp}/${xpNeeded(save.level)}</small>
  </div>`;
}

function collectionHTML(): string {
  const sum = collectionSummary();
  return `<div class="collection-card">
    <div class="daily-head"><span class="eyebrow">COLLECTION / 图鉴</span><span class="daily-status">${sum.pct}%</span></div>
    <b>${sum.owned} / ${sum.total} 张赛季卡</b>
    <div class="progress"><i style="width:${sum.pct}%"></i></div>
    <div class="collection-mini">
      ${RARITY_ORDER.map((r) => `<span class="r-${r}"><i>${r}</i>${sum.byRarity[r].owned}/${sum.byRarity[r].total}</span>`).join('')}
    </div>
    <a class="btn ghost small block" href="#/dex">打开图鉴</a>
  </div>`;
}

function recentHTML(): string {
  const save = getSave();
  if (!save.recent.length) {
    return `<div class="recent-empty">${icon('box', 'w-6 h-6')}<b>还没有抽卡记录</b><span>从上面的卡包开始你的第一次撕包。</span></div>`;
  }
  return `<div class="recent-strip">
    ${save.recent.slice(0, 10).map((r) => {
      const version = getVersion(r.versionId) ?? latestVersion(r.playerId);
      if (!version) return '';
      const player = getPlayer(version.playerId);
      if (!player) return '';
      return `<button class="recent-card r-${r.rarity}" data-version="${version.id}" style="--accent:${RARITY_META[r.rarity].color}">
        <span>${r.rarity}</span>
        <div class="rc-mono">${player.name.slice(0, 2).toUpperCase()}</div>
        <b>${player.name}</b>
        <small>${version.team} · ${version.year}</small>
        ${r.isNew ? '<i class="rc-new">NEW</i>' : ''}
      </button>`;
    }).join('')}
  </div>`;
}

export const homeView = {
  render(): string {
    return `<div class="home">
      <section class="pack-stage" data-stage>${stageHTML()}</section>
      <section class="home-cards">${dailyHTML()}${collectionHTML()}</section>
      <section class="section-head"><div><span class="eyebrow">RECENT / 最近抽到</span><h2>今日手气</h2></div><a href="#/dex" class="text-link">全部图鉴 ${icon('chevron-right', 'w-3.5 h-3.5')}</a></section>
      ${recentHTML()}
      <p class="footnote">卡面与评分由程序生成 · 数据截至 S16 总决赛 · 本作与 Riot Games 无隶属关系</p>
    </div>`;
  },

  mount(root: HTMLElement): void {
    const list = ownedPacks();
    selected = list.find((p) => p.id === selected)?.id ?? list[0]?.id ?? 'basic';
    setPackDock(dockHTML());

    const dock = document.querySelector<HTMLElement>('#pack-dock');
    if (dock) {
      dock.onclick = (e) => {
        const pick = (e.target as HTMLElement).closest<HTMLElement>('[data-pack-select]');
        if (!pick?.dataset.packSelect) return;
        selected = pick.dataset.packSelect as PackId;
        const stage = root.querySelector<HTMLElement>('[data-stage]');
        if (stage) stage.innerHTML = stageHTML();
        setPackDock(dockHTML());
      };
    }

    const repaint = (): void => {
      const stage = root.querySelector<HTMLElement>('[data-stage]');
      if (stage) stage.innerHTML = stageHTML();
      setPackDock(dockHTML());
      updateShell();
    };

    root.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      const pick = t.closest<HTMLElement>('[data-pack-select]');
      if (pick?.dataset.packSelect) {
        selected = pick.dataset.packSelect as PackId;
        repaint();
        return;
      }
      if (t.closest('[data-flip]')) {
        root.querySelector('[data-pack-card]')?.classList.toggle('flipped');
        return;
      }
      const pull = t.closest<HTMLElement>('[data-pull]');
      if (pull?.dataset.pull) {
        openPackFlow(pull.dataset.pull as PackId, 1, repaint);
        return;
      }
      const ten = t.closest<HTMLElement>('[data-ten]');
      if (ten?.dataset.ten) {
        openPackFlow(ten.dataset.ten as PackId, 10, repaint);
        return;
      }
      const buy = t.closest<HTMLElement>('[data-buy]');
      if (buy?.dataset.buy) {
        const id = buy.dataset.buy as PackId;
        const res = buyPack(id, 1);
        toast(res.msg, res.ok ? 'success' : 'error');
        repaint();
        return;
      }
      if (t.closest('[data-claim-daily]')) {
        const res = claimDaily();
        toast(res.msg, res.ok ? 'gold' : 'info');
        repaint();
      }
    });
  },
};

function openPackFlow(packId: PackId, count: number, repaint: () => void): void {
  const save = getSave();
  const stock = save.inventory[packId] ?? 0;
  if (stock < count) {
    toast(`库存不足（剩 ${stock} 包）`, 'error');
    return;
  }
  const marketPack = PACK_BY_ID.get(packId)?.source === 'market';
  const start = (n: number): void => {
    startPackOpening(packId, {
      count: n,
      onFinish: repaint,
      onAgain: marketPack ? () => {
        const now = getSave();
        if ((now.inventory[packId] ?? 0) < n) {
          const res = buyPack(packId, n);
          if (!res.ok) {
            toast(res.msg, 'error');
            return;
          }
        }
        start(n);
      } : undefined,
    });
  };
  start(count);
}

export function recentCount(): number {
  return getSave().recent.length;
}
