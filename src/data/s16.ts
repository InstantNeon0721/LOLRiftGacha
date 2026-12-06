import type { Player } from './types';

/**
 * 名单数据停在 2025，S16（2026）只补已知的 2026 阵容；
 * 不按战队批量补，避免把退役的 T1/GEN 名宿也算成 2026 四强/亚军。
 */
export const S16_HONORS: Record<string, string> = {
  bin: 'S16 世界冠军',
  knight: 'S16 世界冠军',
  elk: 'S16 世界冠军',
  on: 'S16 世界冠军',
  xun: 'S16 世界冠军',
  chovy: 'S16 世界亚军',
  ruler: 'S16 世界亚军',
  canyon: 'S16 世界亚军',
  kiin: 'S16 世界亚军',
  lehends: 'S16 世界亚军',
  faker: 'S16 世界四强',
  oner: 'S16 世界四强',
  gumayusi: 'S16 世界四强',
  keria: 'S16 世界四强',
};

/** 给已知的 2026 阵容补 S16 荣誉；已有 S16 记录时不重复。 */
export function withS16Titles(player: Player): Player {
  const honor = S16_HONORS[player.id];
  if (!honor || player.titles.some((title) => /S16/.test(title))) return player;
  const extra = player.id === 'knight' ? ['S16 决赛 FMVP'] : [];
  return { ...player, titles: [honor, ...extra, ...player.titles] };
}
