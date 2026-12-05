import {
  MAIL_ID,
  decodeSave,
  downloadSave,
  encodeSave,
  getSave,
  importSave,
  patchSave,
  resetSave,
  xpNeeded,
} from '../core/persistence';
import { collectionSummary, pityStatus } from '../core/engine';
import { BASE_ODDS, PACKS } from '../data/packs';
import { PLAYERS } from '../data/players';
import { RARITY_META, RARITY_ORDER } from '../data/meta';
import { icon } from './icons';
import { closeOverlay, confirmDialog, openOverlay, toast } from './shell';

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/* ───────────────────────────── 设置 / 存档 ───────────────────────────── */

export function openSettings(): void {
  const save = getSave();
  const summary = collectionSummary();
  const best = RARITY_ORDER.filter((r) => summary.byRarity[r].owned > 0).pop() ?? 'N';
  openOverlay(`<div class="sheet">
    <div class="sheet-head"><span>SETTINGS / 设置</span><button class="icon-btn tiny" data-close>${icon('x', 'w-4 h-4')}</button></div>
    <h2>设置与存档</h2>
    <p class="sheet-sub">纯前端项目，进度保存在浏览器 localStorage。可以随时导出、导入或清空。</p>

    <div class="setting-row">
      <div><b>音效</b><small>WebAudio 合成，不加载外部音频</small></div>
      <button class="switch ${save.settings.sound ? 'on' : ''}" data-panel-sound role="switch" aria-checked="${save.settings.sound}"><i></i></button>
    </div>
    <div class="setting-row">
      <div><b>减少动态效果</b><small>关闭翻牌、撕包与漂浮动画</small></div>
      <button class="switch ${save.settings.reduceMotion ? 'on' : ''}" data-panel-motion role="switch" aria-checked="${save.settings.reduceMotion}"><i></i></button>
    </div>

    <div class="sheet-block">
      <h3>分享战绩</h3>
      <div class="share-text" data-share-text>我在 RiftGacha 收集了 ${summary.owned}/${summary.total} 张英雄联盟选手卡，最高稀有度 ${best}，已开 ${save.stats.packsOpened} 包。来撕一包？</div>
      <div class="row-actions">
        <button class="btn primary small" data-copy-share>${icon('copy', 'w-4 h-4')}复制战绩</button>
        <button class="btn ghost small" data-copy-code>${icon('gift', 'w-4 h-4')}生成存档码</button>
      </div>
      <textarea class="save-code" data-save-code readonly placeholder="点击“生成存档码”后显示；gzip + base64url 压缩，可直接粘贴分享。"></textarea>
    </div>

    <div class="sheet-block">
      <h3>导入 / 导出</h3>
      <div class="row-actions">
        <button class="btn ghost small" data-download>${icon('download', 'w-4 h-4')}下载 JSON</button>
        <button class="btn ghost small" data-import-file>${icon('upload', 'w-4 h-4')}导入 JSON</button>
        <input type="file" accept="application/json,.json" data-file-input hidden />
      </div>
      <div class="inline-import">
        <input class="input" data-import-code placeholder="粘贴存档码…" />
        <button class="btn small" data-import-code-btn>导入</button>
      </div>
      <p class="hint">导入会覆盖当前进度，操作不可撤销。</p>
    </div>

    <div class="sheet-block danger-zone">
      <h3>危险区域</h3>
      <p class="hint">清空本地存档会移除全部选手、成就、金币与库存。</p>
      <button class="btn danger small" data-reset>${icon('trash', 'w-4 h-4')}清空存档</button>
    </div>

    <div class="about-box">
      <b>关于 RiftGacha</b>
      <p>一个开源的英雄联盟职业选手抽卡收藏小游戏。TypeScript + Vite + 原生 DOM，无后端、无账号、无内购；卡面全部由代码生成。</p>
      <p>数据截至 S16 总决赛（2026），评分与卡面数值是社区向的娱乐性设计，不代表官方立场。英雄联盟及相关名称、战队标识归 Riot Games 与各俱乐部所有；本项目为非商业粉丝作品。</p>
      <p class="hint">SAVE ${MAIL_ID} · 经验 ${save.xp}/${xpNeeded(save.level)} · MIT License</p>
    </div>
  </div>`, { onClose: () => undefined });

  const panel = document.querySelector<HTMLElement>('.overlay-panel');
  if (!panel) return;

  panel.querySelector('[data-panel-sound]')?.addEventListener('click', () => {
    const on = !getSave().settings.sound;
    patchSave((s) => { s.settings.sound = on; });
    const btn = panel.querySelector('[data-panel-sound]');
    btn?.classList.toggle('on', on);
    btn?.setAttribute('aria-checked', String(on));
    window.dispatchEvent(new CustomEvent('rg:refresh'));
  });
  panel.querySelector('[data-panel-motion]')?.addEventListener('click', () => {
    const on = !getSave().settings.reduceMotion;
    patchSave((s) => { s.settings.reduceMotion = on; });
    document.body.classList.toggle('reduce-motion', on);
    const btn = panel.querySelector('[data-panel-motion]');
    btn?.classList.toggle('on', on);
    btn?.setAttribute('aria-checked', String(on));
  });

  panel.querySelector('[data-copy-share]')?.addEventListener('click', () => {
    const text = panel.querySelector('[data-share-text]')?.textContent ?? '';
    void copy(text).then((ok) => {
      if (ok) {
        patchSave((s) => { s.stats.shares += 1; });
        toast('战绩文案已复制', 'success');
      } else toast('复制失败', 'error');
    });
  });

  panel.querySelector('[data-copy-code]')?.addEventListener('click', (e) => {
    const btn = e.currentTarget as HTMLButtonElement;
    btn.disabled = true;
    void encodeSave().then(async (code) => {
      const ta = panel.querySelector<HTMLTextAreaElement>('[data-save-code]');
      if (ta) ta.value = code;
      const ok = await copy(code);
      toast(ok ? '存档码已复制' : '存档码已生成，请手动复制', ok ? 'success' : 'info');
      btn.disabled = false;
    });
  });

  panel.querySelector('[data-download]')?.addEventListener('click', () => {
    downloadSave();
    toast('JSON 存档已开始下载', 'success');
  });

  const fileInput = panel.querySelector<HTMLInputElement>('[data-file-input]');
  panel.querySelector('[data-import-file]')?.addEventListener('click', () => fileInput?.click());
  fileInput?.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    void file.text().then(async (text) => {
      const parsed = await decodeSave(text);
      if (!parsed) {
        toast('无法解析这个文件', 'error');
        return;
      }
      const ok = await confirmDialog('导入存档', '导入后会覆盖当前进度，确定继续吗？', '导入');
      if (!ok) return;
      if (await importSave(text)) {
        closeOverlay();
        toast('存档已导入', 'success');
        window.dispatchEvent(new CustomEvent('rg:refresh'));
      } else toast('导入失败', 'error');
    });
  });

  panel.querySelector('[data-import-code-btn]')?.addEventListener('click', async () => {
    const input = panel.querySelector<HTMLInputElement>('[data-import-code]');
    const code = input?.value.trim() ?? '';
    if (!code) {
      toast('请先粘贴存档码', 'error');
      return;
    }
    if (!(await confirmDialog('导入存档码', '导入后会覆盖当前进度，确定继续吗？', '导入'))) return;
    if (await importSave(code)) {
      closeOverlay();
      toast('存档已导入', 'success');
      window.dispatchEvent(new CustomEvent('rg:refresh'));
    } else toast('存档码无效', 'error');
  });

  panel.querySelector('[data-reset]')?.addEventListener('click', async () => {
    if (!(await confirmDialog('清空存档', '全部选手、成就、金币与库存都会被移除，且无法恢复。', '清空', true))) return;
    resetSave();
    closeOverlay();
    toast('存档已清空', 'success');
    window.dispatchEvent(new CustomEvent('rg:refresh'));
  });
}

/* ───────────────────────────── 公告 ───────────────────────────── */

export function openMail(): void {
  openOverlay(`<div class="sheet mail-sheet">
    <div class="sheet-head"><span>INBOX / 公告</span><button class="icon-btn tiny" data-close>${icon('x', 'w-4 h-4')}</button></div>
    <h2>峡谷邮局</h2>
    <p class="sheet-sub">版本 ${MAIL_ID} · 数据截至 S16 总决赛</p>
    <div class="mail-item">
      <span class="mail-tag">更新</span>
      <b>RiftGacha v4：全量选手名单</b>
      <p>由 players.json 导入 2272 条选手记录，并保留 115 位手工传奇，合并后共 ${PLAYERS.length} 位选手、一人一卡。</p>
    </div>
    <div class="mail-item">
      <span class="mail-tag">数据</span>
      <b>${PLAYERS.length} 位选手 · ${collectionSummary().total} 张选手卡 · 19 种卡包</b>
      <p>覆盖 LCK / LPL / LEC / LCS / PCS / VCS / CBLOL / LJL 等赛区。原数据缺少 Faker、T1 等传奇，已用手工表补齐；同名选手以手工卡为准。</p>
    </div>
    <div class="mail-item">
      <span class="mail-tag">提示</span>
      <b>保底是跨卡包共享的</b>
      <p>R 10 抽、SR 30 抽、SSR 100 抽、UR 300 抽。点顶栏的 (i) 可以随时查看当前掉率与保底进度。</p>
    </div>
    <button class="btn primary block" data-mail-read>知道了</button>
  </div>`, { onClose: () => patchSave((s) => { if (s.mailRead !== MAIL_ID) s.mailRead = MAIL_ID; }) });

  document.querySelector('[data-mail-read]')?.addEventListener('click', () => {
    patchSave((s) => { s.mailRead = MAIL_ID; });
    closeOverlay();
    window.dispatchEvent(new CustomEvent('rg:refresh'));
  });
}

/* ───────────────────────────── 掉率 ───────────────────────────── */

export function openOdds(): void {
  const save = getSave();
  const bonus = Math.min(save.level, 30) * 0.02;
  const rows = RARITY_ORDER.map((r) => {
    const base = BASE_ODDS[r] * 100;
    const adjust = r === 'N' ? 1 : 1 + bonus;
    const final = r === 'N' ? Math.max(0, base / (1 + bonus)) : Math.min(100, base * adjust);
    return `<div class="odds-row r-${r}">
      <span class="odds-rar">${r}</span>
      <span>${RARITY_META[r].name}</span>
      <b>${final.toFixed(r === 'UR' ? 3 : 2)}%</b>
    </div>`;
  }).join('');
  const pity = pityStatus();
  openOverlay(`<div class="sheet odds-sheet">
    <div class="sheet-head"><span>ODDS / 掉率</span><button class="icon-btn tiny" data-close>${icon('x', 'w-4 h-4')}</button></div>
    <h2>掉率与保底</h2>
    <p class="sheet-sub">Lv.${save.level} · 每级提升 2% 高稀有度权重，上限 Lv.30。展示值为当前等级近似值，实际按权重归一化。</p>
    <div class="odds-list">${rows}</div>
    <div class="odds-note">
      <p><b>跨卡包共享保底</b>：R 每 10 抽、SR 每 30 抽、SSR 每 100 抽、UR 每 300 抽。计数在全部卡包之间累计。</p>
      <div class="pity-grid">${pity.map((p) => `<span><i class="r-${p.rarity}">${p.rarity}</i> 还差 ${p.left} 抽</span>`).join('')}</div>
      <p><b>卡包保底</b>：稀有包保底 R，紫晶包保底 SR，黄金包与全球总决赛保底 SSR，神话包必出 UR；等级包（Lv.10）保底 SSR。</p>
      <p class="hint">${PACKS.length} 种卡包 · 基础概率 N ${(BASE_ODDS.N * 100).toFixed(1)}% / R ${(BASE_ODDS.R * 100).toFixed(1)}% / SR ${(BASE_ODDS.SR * 100).toFixed(1)}% / SSR ${(BASE_ODDS.SSR * 100).toFixed(2)}% / UR ${(BASE_ODDS.UR * 100).toFixed(3)}%</p>
    </div>
  </div>`);
}
