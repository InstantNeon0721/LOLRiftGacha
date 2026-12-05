import { RARITY_META, RARITY_ORDER } from '../data/meta';
import { PACK_BY_ID } from '../data/packs';
import { PLAYERS, getPlayer } from '../data/players';
import { ACHIEVEMENTS, achievementProgress, type AchievementCtx } from '../data/achievements';
import { LINEUPS } from '../data/lineups';
import { getSave, xpNeeded } from '../core/persistence';
import { collectionSummary } from '../core/engine';
import { fmt } from '../ui/shell';
import { icon } from '../ui/icons';

function ctxOf(): AchievementCtx {
  const save = getSave();
  return { save, dexCount: Object.keys(save.dex).length, activeLineups: save.lineups.length };
}

function packName(packId: string): string {
  return PACK_BY_ID.get(packId as never)?.name ?? packId;
}

function achievementsHTML(ctx: AchievementCtx): string {
  return ACHIEVEMENTS.map((def) => {
    const p = achievementProgress(def, ctx);
    const done = p.done || !!ctx.save.achievements[def.id];
    const pct = p.total > 0 ? Math.min(100, Math.round((p.cur / p.total) * 100)) : done ? 100 : 0;
    return `<div class="ach-card ${done ? 'done' : ''}">
      <div class="ach-icon">${icon(def.icon, 'w-5 h-5')}</div>
      <div class="ach-body">
        <h4>${def.name}<span class="ach-tier ${def.tier}">${def.tier.toUpperCase()}</span></h4>
        <p>${def.desc}</p>
        <div class="ach-progress">
          <div class="meter"><i style="width:${done ? 100 : pct}%"></i></div>
          <span>${done ? '已解锁' : `${fmt(p.cur)}/${fmt(p.total)}`}</span>
        </div>
        <div style="font-family:var(--font-mono);font-size:9px;color:var(--ink-faint)">奖励 ${def.gold} 金币 + ${def.essence} 精粹</div>
      </div>
    </div>`;
  }).join('');
}

export const statsView = {
  render(): string {
    const save = getSave();
    const ctx = ctxOf();
    const summary = collectionSummary();
    const target = xpNeeded(save.level);
    const xpPct = Math.min(100, Math.round((save.xp / target) * 100));
    const pulls = save.stats.totalPulls;
    const totalAch = ACHIEVEMENTS.length;
    const doneAch = ACHIEVEMENTS.filter((a) => !!save.achievements[a.id]).length;
    const owning = Object.keys(save.dex).length;
    const dupes = summary.duplicates;

    return `
    <div class="view-head">
      <div class="view-title">
        <span class="view-kicker">PROFILE / 战绩</span>
        <h1>我的收藏战绩</h1>
        <p>所有数据保存在本地浏览器。这里的统计会记录你的每一次开包、合成与羁绊激活。</p>
      </div>
      <div class="view-actions">
        <span class="badge" style="border-color:#1e7a56;color:#1e7a56">Lv.${save.level}</span>
        <a class="btn small" href="#/settings">${icon('share', 'w-4 h-4')} 分享 / 导出</a>
      </div>
    </div>

    <div class="tile-grid">
      <div class="tile"><span class="t-label">收集进度</span><span class="t-value">${summary.pct}%</span><span class="t-sub">${owning} / ${PLAYERS.length} 位选手</span></div>
      <div class="tile"><span class="t-label">开包次数</span><span class="t-value">${fmt(save.stats.packsOpened)}</span><span class="t-sub">累计 ${fmt(pulls)} 次抽卡</span></div>
      <div class="tile"><span class="t-label">UR 收藏</span><span class="t-value" style="color:var(--c-ur)">${summary.byRarity.UR.owned}</span><span class="t-sub">共 ${summary.byRarity.UR.total} 位神话选手</span></div>
      <div class="tile"><span class="t-label">阵容羁绊</span><span class="t-value">${save.lineups.length}<small style="font-size:12px">/${LINEUPS.length}</small></span><span class="t-sub">${doneAch} / ${totalAch} 成就已解锁</span></div>
      <div class="tile"><span class="t-label">累计金币收入</span><span class="t-value">${fmt(save.stats.goldEarned)}</span><span class="t-sub">支出 ${fmt(save.stats.spentGold)}</span></div>
      <div class="tile"><span class="t-label">累计精粹收入</span><span class="t-value">${fmt(save.stats.essenceEarned)}</span><span class="t-sub">支出 ${fmt(save.stats.spentEssence)}</span></div>
    </div>

    <div class="panel" style="margin-top:16px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <strong style="font-size:13px">收藏家等级</strong>
        <span style="font-family:var(--font-mono);font-size:10.5px;color:var(--ink-faint)">Lv.${save.level} · ${save.xp}/${target} XP · 每级 +2% 高稀有度概率</span>
      </div>
      <div class="meter gold"><i style="width:${xpPct}%"></i></div>
      <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:10.5px;color:var(--ink-soft)">
        <span>${save.pity >= 40 ? '保底已就绪，下一抽必出 UR' : `距离 UR 保底还有 ${Math.max(0, 40 - save.pity)} 抽`}</span>
        <span>重复卡 ${dupes} 张</span>
      </div>
    </div>

    <div class="section-head"><h2>稀有度分布</h2><span class="sub">PULL DISTRIBUTION</span></div>
    <div class="stats-cols">
      <div class="panel">
        <div class="detail-section-title" style="margin-bottom:10px">抽卡产出 / 共 ${fmt(pulls)} 抽</div>
        ${RARITY_ORDER.map((r) => {
          const n = save.stats.byRarity[r];
          const pct = pulls ? (n / pulls) * 100 : 0;
          return `<div class="dist-row">
            <span class="dr-label" style="color:${RARITY_META[r].color}">${r} · ${RARITY_META[r].name}</span>
            <span class="dr-bar"><i style="width:${pct}%;background:${RARITY_META[r].color}"></i></span>
            <span class="dr-num">${fmt(n)}</span>
          </div>`;
        }).join('')}
      </div>
      <div class="panel">
        <div class="detail-section-title" style="margin-bottom:10px">图鉴收集 / ${objectKeysLength(save.dex)} 已收录</div>
        ${RARITY_ORDER.map((r) => {
          const item = summary.byRarity[r];
          const pct = item.total ? (item.owned / item.total) * 100 : 0;
          return `<div class="dist-row">
            <span class="dr-label" style="color:${RARITY_META[r].color}">${r}</span>
            <span class="dr-bar"><i style="width:${pct}%;background:${RARITY_META[r].color}"></i></span>
            <span class="dr-num">${item.owned}/${item.total}</span>
          </div>`;
        }).join('')}
      </div>
    </div>

    <div class="section-head"><h2>最近 20 抽</h2><span class="sub">RECENT TIMELINE</span></div>
    <div class="panel">
      ${save.recent.length === 0
        ? `<div class="empty" style="border:none;background:none;padding:26px"><span>${icon('clock', 'w-8 h-8')}</span><strong>还没有记录</strong><p>去首页开一包，这里就会开始记录。</p></div>`
        : `<div class="timeline">
            ${save.recent.slice(0, 20).map((rec) => {
              const p = getPlayer(rec.playerId);
              return `<div class="tl-row">
                <span class="tl-dot" style="background:${RARITY_META[rec.rarity].color}"></span>
                <span class="tl-name">${p ? p.name : rec.playerId}<small>${RARITY_META[rec.rarity].en} · ${packName(rec.packId)}</small>${rec.isNew ? '<span class="tl-new">NEW</span>' : ''}</span>
                <span class="tl-time">${new Date(rec.at).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
              </div>`;
            }).join('')}
          </div>`}
    </div>

    <div class="section-head"><h2>成就</h2><span class="sub">${doneAch} / ${totalAch} 已解锁</span></div>
    <div class="ach-grid">${achievementsHTML(ctx)}</div>

    <div class="section-head"><h2>UR 收藏</h2><span class="sub">MYTHIC COLLECTION</span></div>
    <div class="panel">
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        ${PLAYERS.filter((p) => p.rarity === 'UR')
          .map((p) => {
            const own = !!save.dex[p.id];
            return `<span class="tag" style="${own ? 'background:rgba(217,45,32,.1);color:#b42318;border:1px solid rgba(217,45,32,.3)' : 'opacity:.55'}">${own ? icon('crown', 'w-3 h-3') : icon('lock', 'w-3 h-3')} ${own ? p.name : '？？？'}</span>`;
          })
          .join('')}
      </div>
    </div>`;
  },

  mount(_root: HTMLElement): void {
    // 纯展示页，无需事件绑定
  },
};

function objectKeysLength(obj: Record<string, unknown>): number {
  return Object.keys(obj).length;
}
