import { getSave, patchSave, resetSave, importSave, encodeSave, downloadSave } from '../core/persistence';
import { collectionSummary, settle } from '../core/engine';
import { setSoundEnabled, isSoundEnabled } from '../core/sounds';
import { confirmDialog, toast } from '../ui/shell';
import { icon } from '../ui/icons';
import { RARITY_ORDER } from '../data/meta';

function shareText(): string {
  const save = getSave();
  const summary = collectionSummary();
  const best = RARITY_ORDER.filter((r) => summary.byRarity[r].owned > 0).pop() ?? 'N';
  return `我在 RiftGacha 峡谷抽卡收集了 ${summary.owned}/${summary.total} 位英雄联盟传奇选手，最高稀有度 ${best}，开包 ${save.stats.packsOpened} 次。来撕一包？`;
}

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

function syncSoundIcons(): void {
  const on = isSoundEnabled();
  document.querySelectorAll<HTMLElement>('[data-action="toggle-sound"]').forEach((btn) => {
    btn.innerHTML = icon(on ? 'volume' : 'volume-off', 'w-5 h-5');
    btn.classList.toggle('muted', !on);
  });
}

export const settingsView = {
  render(): string {
    const save = getSave();
    const summary = collectionSummary();
    const share = shareText();
    const code = encodeSave();
    const soundOn = save.settings.sound && isSoundEnabled();

    return `
    <div class="view-head">
      <div class="view-title">
        <span class="view-kicker">SETTINGS / 设置</span>
        <h1>设置与存档</h1>
        <p>RiftGacha 是纯前端开源项目：数据保存在浏览器 localStorage，可以随时导出、导入或清空。</p>
      </div>
      <div class="view-actions">
        <span class="badge" style="border-color:#8b8674;color:#8b8674">v0.1.0 · 本地存档</span>
      </div>
    </div>

    <div class="settings-stack">
      <div class="panel">
        <div class="setting-row">
          <div class="setting-info"><b>音效</b><span>合成音效由 WebAudio 实时生成，不包含任何外部音频文件。</span></div>
          <button class="switch ${soundOn ? 'on' : ''}" data-setting="sound" role="switch" aria-checked="${soundOn}" aria-label="音效开关"></button>
        </div>
        <div class="setting-row">
          <div class="setting-info"><b>减少动态效果</b><span>关闭卡牌翻转、卡包漂浮与全息动画，适合晕动敏感或低性能设备。</span></div>
          <button class="switch ${save.settings.reduceMotion ? 'on' : ''}" data-setting="motion" role="switch" aria-checked="${save.settings.reduceMotion}" aria-label="减少动态效果"></button>
        </div>
      </div>

      <div class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px">
          <strong style="font-size:13px">分享战绩</strong>
          <span style="font-family:var(--font-mono);font-size:10px;color:var(--ink-faint)">已收集 ${summary.owned}/${summary.total} · ${summary.pct}%</span>
        </div>
        <div class="share-box">
          <div style="padding:10px 12px;border:1.5px solid rgba(23,22,15,.3);background:var(--paper);font-size:12px;line-height:1.6;color:var(--ink-soft)">${share}</div>
          <div class="share-actions">
            <button class="btn small primary" data-copy-share>${icon('copy', 'w-4 h-4')} 复制战绩</button>
            <button class="btn small ghost" data-copy-code>${icon('share', 'w-4 h-4')} 复制存档码</button>
            <button class="btn small ghost" data-download>${icon('download', 'w-4 h-4')} 下载 JSON 存档</button>
          </div>
          <textarea readonly data-code aria-label="存档码">${code}</textarea>
          <span style="font-family:var(--font-mono);font-size:9.5px;color:var(--ink-faint)">存档码包含完整进度，请只分享给信任的人；也可以在另一台设备粘贴导入。</span>
        </div>
      </div>

      <div class="panel">
        <strong style="font-size:13px">导入存档</strong>
        <p style="font-size:11.5px;color:var(--ink-soft);line-height:1.6;margin:6px 0 10px">粘贴存档码后会覆盖当前进度，操作不可撤销。建议先下载一份 JSON 备份。</p>
        <div class="share-box">
          <textarea data-import placeholder="在此粘贴存档码…" aria-label="导入存档码"></textarea>
          <div class="share-actions">
            <button class="btn small" data-import-run>${icon('upload', 'w-4 h-4')} 导入并覆盖</button>
            <button class="btn small ghost" data-backup>${icon('download', 'w-4 h-4')} 先备份当前进度</button>
          </div>
        </div>
      </div>

      <div class="panel">
        <strong style="font-size:13px;color:var(--red)">危险区域</strong>
        <p style="font-size:11.5px;color:var(--ink-soft);line-height:1.6;margin:6px 0 10px">清空本地存档会移除全部选手、成就与金币，回到初始状态。该操作无法恢复。</p>
        <button class="btn small danger" data-reset>${icon('trash', 'w-4 h-4')} 清空存档</button>
      </div>

      <div class="panel about-box">
        <strong style="font-size:13px;color:var(--ink)">关于 RiftGacha</strong>
        <p>一个开源的英雄联盟职业选手抽卡收集小游戏。纯 TypeScript + Vite 实现，无后端、无账号、无内购；卡面为程序化生成，不包含任何官方图片素材。</p>
        <p>选手数据整理自公开赛事资料，时间截至 2024 赛季。评分、稀有度与卡面数值均为社区向的娱乐性设计，不代表官方立场，也不构成对选手的客观评价。</p>
        <p>技术栈：Vite · TypeScript · 原生 DOM · WebAudio · localStorage。项目以 MIT 协议开源，欢迎提交 PR 补充选手、修正数据或改进卡面。</p>
        <p style="font-family:var(--font-mono);font-size:10px">SAVE KEY <code>riftgacha:save:v1</code> · SAVE VERSION ${save.version} · CREATED ${new Date(save.createdAt).toLocaleDateString('zh-CN')}</p>
        <p>英雄联盟及相关名称、战队标识归 Riot Games 与各俱乐部所有；本项目为非商业粉丝作品。</p>
      </div>
    </div>`;
  },

  mount(root: HTMLElement): void {
    root.querySelector<HTMLElement>('[data-setting="sound"]')?.addEventListener('click', (e) => {
      const btn = e.currentTarget as HTMLElement;
      const next = !btn.classList.contains('on');
      btn.classList.toggle('on', next);
      btn.setAttribute('aria-checked', String(next));
      setSoundEnabled(next);
      patchSave((s) => {
        s.settings.sound = next;
      });
      syncSoundIcons();
      settle();
      toast(next ? '音效已开启' : '音效已关闭', 'info');
    });

    root.querySelector<HTMLElement>('[data-setting="motion"]')?.addEventListener('click', (e) => {
      const btn = e.currentTarget as HTMLElement;
      const next = !btn.classList.contains('on');
      btn.classList.toggle('on', next);
      btn.setAttribute('aria-checked', String(next));
      document.body.classList.toggle('reduce-motion', next);
      patchSave((s) => {
        s.settings.reduceMotion = next;
      });
      toast(next ? '已减少动态效果' : '已恢复完整动画', 'info');
    });

    root.querySelector('[data-copy-share]')?.addEventListener('click', async () => {
      const ok = await copy(shareText());
      if (!ok) {
        toast('复制失败，请手动选择文本', 'error');
        return;
      }
      patchSave((s) => {
        s.stats.shares += 1;
      });
      settle();
      toast('战绩已复制，去分享给朋友吧', 'success');
    });

    root.querySelector('[data-copy-code]')?.addEventListener('click', async () => {
      const ok = await copy(encodeSave());
      if (!ok) {
        toast('复制失败，请手动选择文本', 'error');
        return;
      }
      patchSave((s) => {
        s.stats.shares += 1;
      });
      settle();
      toast('存档码已复制', 'success');
    });

    root.querySelector('[data-download]')?.addEventListener('click', () => {
      downloadSave();
      toast('JSON 存档已开始下载', 'success');
    });
    root.querySelector('[data-backup]')?.addEventListener('click', () => {
      downloadSave();
      toast('已下载当前进度备份', 'success');
    });

    root.querySelector('[data-import-run]')?.addEventListener('click', async () => {
      const ta = root.querySelector<HTMLTextAreaElement>('[data-import]');
      const code = ta?.value.trim() ?? '';
      if (!code) {
        toast('请先粘贴存档码', 'error');
        return;
      }
      const yes = await confirmDialog('导入存档', '导入后会覆盖当前全部进度，确定继续吗？', '导入并覆盖', true);
      if (!yes) return;
      if (importSave(code)) {
        toast('存档导入成功，正在刷新…', 'success');
        setTimeout(() => location.reload(), 500);
      } else {
        toast('存档码无效或已损坏', 'error');
      }
    });

    root.querySelector('[data-reset]')?.addEventListener('click', async () => {
      const yes = await confirmDialog('清空存档', '这会删除所有选手、金币与成就，且无法恢复。确定要重新开始吗？', '全部清空', true);
      if (!yes) return;
      resetSave();
      toast('存档已清空', 'success');
      setTimeout(() => location.reload(), 400);
    });

    void 0;
  },
};
