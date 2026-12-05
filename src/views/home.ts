import { RARITY_META, RARITY_ORDER } from '../data/meta';
import { PACKS } from '../data/packs';
import { PLAYERS, getPlayer } from '../data/players';
import { getSave, xpNeeded } from '../core/persistence';
import { canClaimDaily, claimDaily, collectionSummary, effectiveOdds } from '../core/engine';
import { sfx } from '../core/sounds';
import { startPackOpening } from '../ui/reveal';
import { fmt, toast } from '../ui/shell';
import { icon } from '../ui/icons';

const PACK_GROUP_A = ['worlds', 'lpl', 'lck', 'lec', 'lcs', 'legends'];
const PACK_GROUP_B = ['top', 'jug', 'mid', 'adc', 'sup'];
const PACK_GROUP_C = ['allstar', 'mythic'];

function packCardHTML(packId: string): string {
  const save = getSave();
  const pack = PACKS.find((p) => p.id === packId);
  if (!pack) return '';
  const odds = effectiveOdds(pack.id, save.level);
  const srPlus = (odds.SR + odds.SSR + odds.UR) * 100;
  const ur = odds.UR * 100;
  const affordable = save.gold >= pack.price;
  const times = save.packs[pack.id] ?? 0;

  return `
  <article class="pack-card" style="--pack-color:${pack.color}">
    <div class="pack-art" data-label="${pack.id.toUpperCase()}" style="--pack-color:${pack.color}">
      <div class="pack-emblem">${icon(pack.cover, 'w-8 h-8')}</div>
      <span class="pack-star">${pack.cards} 张</span>
    </div>
    <div class="pack-meta">
      <div class="pack-name">${pack.name}<span class="badge r-${ur >= 100 ? 'UR' : 'SSR'}" style="border-color:${ur >= 100 ? '#d92d20' : '#d97706'};color:${ur >= 100 ? '#d92d20' : '#d97706'}">${ur >= 100 ? '必出UR' : `UR ${ur.toFixed(1)}%`}</span></div>
      <div class="pack-sub">${pack.subtitle}</div>
      <div class="pack-desc">${pack.desc}</div>
      <div class="pack-odds">
        <span>SR+ <b>${srPlus.toFixed(0)}%</b></span>
        <span>·</span>
        <span>${pack.filter ? '精选卡池' : '全卡池'}</span>
        ${times > 0 ? `<span>· 已开 ${times} 次</span>` : ''}
      </div>
    </div>
    <div class="pack-foot">
      <span class="pack-price"><span class="coin"></span>${fmt(pack.price)}</span>
      <button class="btn small ${affordable ? 'primary' : ''}" data-open-pack="${pack.id}" ${affordable ? '' : 'disabled'}>
        ${affordable ? '开包' : '金币不足'}
      </button>
    </div>
  </article>`;
}

function recentHTML(): string {
  const save = getSave();
  if (save.recent.length === 0) {
    return `<div class="empty"><span>${icon('box', 'w-8 h-8')}</span><strong>还没有抽卡记录</strong><p>从下方选一个卡包，撕开你的第一包，开启峡谷收藏之旅。</p></div>`;
  }
  return `<div class="recent-strip">${save.recent
    .slice(0, 10)
    .map((rec) => {
      const p = getPlayer(rec.playerId);
      if (!p) return '';
      const meta = RARITY_META[rec.rarity];
      return `<button class="recent-item" data-player="${p.id}" style="border-top:4px solid ${meta.color}">
        <div class="rn"><span style="color:${meta.color}">${meta.en}</span><span>${new Date(rec.at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</span></div>
        <div class="rname">${p.name}${rec.isNew ? '<span class="tl-new">NEW</span>' : ''}</div>
        <div class="rteam">${p.role} · ${p.team}</div>
      </button>`;
    })
    .join('')}</div>`;
}

function render(): string {
  const save = getSave();
  const summary = collectionSummary();
  const dailyReady = canClaimDaily();
  const xpTarget = xpNeeded(save.level);
  const xpPct = Math.min(100, Math.round((save.xp / xpTarget) * 100));
  const urOwned = summary.byRarity.UR.owned;
  const bestCalc = RARITY_ORDER.filter((r) => summary.byRarity[r].owned > 0).pop() ?? 'N';
  const groups: [string, string, string[]][] = [
    ['赛季卡包', '跟着版本走，抽历史最强的那一面', PACK_GROUP_A],
    ['位置卡包', '只想要一个位置？按角色定向开包', PACK_GROUP_B],
    ['典藏卡包', '全明星与神话，为收藏家准备', PACK_GROUP_C],
  ];

  return `
  <section class="hero">
    <div class="hero-main">
      <span class="hero-eyebrow">RIFTGACHA · OPEN SOURCE · 2024 DATA</span>
      <h1 class="hero-title">撕开卡包，<br>收集<em>整个峡谷</em>。</h1>
      <p class="hero-desc">114 位传奇选手、12 套历史阵容、22 项成就。每一次撕包，都是与一段电竞记忆的重新相遇。</p>
      <div class="hero-actions">
        <button class="btn primary" data-scroll-packs>${icon('box', 'w-4 h-4')} 开第一包</button>
        <a class="btn ghost" href="#/dex">${icon('album', 'w-4 h-4')} 查看图鉴</a>
      </div>
    </div>
    <div class="hero-stats">
      <div class="hero-stat highlight"><b>${summary.owned}<small style="font-size:13px">/114</small></b><span>已收集选手</span></div>
      <div class="hero-stat"><b>${save.stats.packsOpened}</b><span>开包次数</span></div>
      <div class="hero-stat"><b>${urOwned}</b><span>UR 收藏</span></div>
      <div class="hero-stat"><b>${save.level}<small style="font-size:12px"> 级</small></b><span>收藏家等级</span></div>
    </div>
  </section>

  <div class="section-head">
    <h2>卡包商店</h2>
    <span class="sub">共 ${PACKS.length} 种卡包 · 每级提升高稀有度概率</span>
  </div>
  ${groups
    .map(
      ([title, desc, ids]) => `
    <div style="margin-bottom:22px">
      <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:10px">
        <strong style="font-size:13px">${title}</strong>
        <span style="font-family:var(--font-mono);font-size:10px;color:var(--ink-faint)">${desc}</span>
      </div>
      <div class="pack-grid">${ids.map((id) => packCardHTML(id)).join('')}</div>
    </div>`,
    )
    .join('')}

  <div class="home-cols" style="margin-top:26px">
    <div>
      <div class="section-head" style="margin-top:0">
        <h2>最近抽到</h2>
        <span class="sub">RECENT PULLS</span>
      </div>
      ${recentHTML()}
      <div class="panel" style="margin-top:18px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
          <strong style="font-size:13px">收藏家等级</strong>
          <span style="font-family:var(--font-mono);font-size:10px;color:var(--ink-faint)">Lv.${save.level} · ${save.xp}/${xpTarget} XP</span>
        </div>
        <div class="meter gold"><i style="width:${xpPct}%"></i></div>
        <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:10.5px;color:var(--ink-soft)">
          <span>每级提升 SR / SSR / UR 掉率，最高 +58%</span>
          <span style="font-family:var(--font-mono)">${xpPct}%</span>
        </div>
      </div>
    </div>

    <div style="display:flex;flex-direction:column;gap:18px">
      <div class="daily-panel">
        <h3>${icon('gift', 'w-5 h-5')} 每日峡谷补给</h3>
        <p>每天登录可领取 300 金币 + 40 精粹，用于开包或定向合成心仪选手。</p>
        <div class="daily-row">
          <span class="daily-reward">${icon('coins', 'w-4 h-4')} 300 · ${icon('gem', 'w-4 h-4')} 40</span>
          ${
            dailyReady
              ? `<button class="btn small gold" data-claim-daily>领取补给</button>`
              : `<span class="badge" style="border-color:#8b8674;color:#8b8674">今日已领取</span>`
          }
        </div>
      </div>

      <div class="panel">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
          <strong style="font-size:13px">图鉴完成度</strong>
          <span style="font-family:var(--font-mono);font-size:10px;color:var(--ink-faint)">${summary.pct}%</span>
        </div>
        <div class="mini-dex">
          ${RARITY_ORDER.map((r) => {
            const item = summary.byRarity[r];
            return `<div class="mini-dex-cell" style="border-color:${RARITY_META[r].color}40">
              <b style="color:${RARITY_META[r].color}">${item.owned}</b>
              <span>${r} / ${item.total}</span>
            </div>`;
          }).join('')}
        </div>
        <div style="margin-top:10px;font-size:11px;color:var(--ink-soft);line-height:1.6">
          当前最高收藏稀有度：<b class="r-${bestCalc}">${RARITY_META[bestCalc].name}</b> · 距离全图鉴还差 <b>${summary.total - summary.owned}</b> 位
        </div>
      </div>

      <div class="panel">
        <strong style="font-size:13px;display:flex;align-items:center;gap:8px">${icon('info', 'w-4 h-4')} 怎么玩</strong>
        <ul style="display:flex;flex-direction:column;gap:7px;margin-top:10px;font-size:11.5px;color:var(--ink-soft);line-height:1.5">
          <li>· 撕开卡包获得选手，重复卡自动转化为精粹</li>
          <li>· 凑齐指定选手即可激活历史阵容羁绊，领取奖励</li>
          <li>· 在商店用精粹定向合成，或用金币兑换精粹</li>
          <li>· 图鉴进度、成就与存档都保存在本地浏览器</li>
        </ul>
      </div>
    </div>
  </div>`;
}

export const homeView = {
  render,
  mount(root: HTMLElement): void {
    const paint = (): void => {
      root.innerHTML = render();
      homeView.mount(root);
    };

    root.querySelector('[data-scroll-packs]')?.addEventListener('click', () => {
      sfx.click();
      root.querySelector('.section-head')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    root.querySelectorAll<HTMLElement>('[data-open-pack]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const packId = btn.dataset.openPack;
        if (!packId) return;
        sfx.click();
        startPackOpening(packId as never, { onFinish: paint });
      });
    });

    root.querySelector('[data-claim-daily]')?.addEventListener('click', () => {
      const result = claimDaily();
      if (result.ok) {
        sfx.coin();
        toast(`补给到账：${result.gold} 金币 + ${result.essence} 精粹`, 'success');
        paint();
      } else {
        toast(result.msg, 'error');
      }
    });
  },
};

/** 首页提示用：最近抽到的选手数 */
export function recentCount(): number {
  return Math.min(getSave().recent.length, PLAYERS.length);
}
