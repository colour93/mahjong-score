import type { FanRule, ScoreResult } from "../types/mahjong";

// 四川麻将番型定义
export const SICHUAN_FAN_TYPES: Record<string, FanRule> = {
  PING_HU: {
    name: "平胡",
    fan: 0,
    description: "基础胡牌",
    example: [
      "1m",
      "2m",
      "3m",
      "4p",
      "5p",
      "6p",
      "7s",
      "8s",
      "9s",
      "1s",
      "2s",
      "3s",
      "5m",
      "5m",
    ],
  },
  DUI_DUI_HU: {
    name: "对对胡",
    fan: 1,
    description: "由四个刻子（或杠）加一个将牌组成的胡牌",
    example: [
      "1m",
      "1m",
      "1m",
      "2p",
      "2p",
      "2p",
      "3s",
      "3s",
      "3s",
      "4m",
      "4m",
      "4m",
      "9s",
      "9s",
    ],
  },
  QING_YI_SE: {
    name: "清一色",
    fan: 2,
    description: "整副牌只有一种花色",
    example: [
      "1m",
      "2m",
      "3m",
      "4m",
      "5m",
      "6m",
      "7m",
      "8m",
      "9m",
      "1m",
      "1m",
      "1m",
      "2m",
      "2m",
    ],
  },
  DAI_YAO_JIU: {
    name: "带幺九",
    fan: 2,
    description: "整副牌每一组牌都包含1或9",
    example: [
      "1m",
      "1m",
      "1m",
      "9m",
      "9m",
      "9m",
      "1p",
      "1p",
      "1p",
      "9p",
      "9p",
      "9p",
      "1s",
      "1s",
    ],
  },
  QI_DUI: {
    name: "七对",
    fan: 2,
    description: "由七个对子组成的胡牌",
    example: [
      "1m",
      "1m",
      "2p",
      "2p",
      "3s",
      "3s",
      "4m",
      "4m",
      "5p",
      "5p",
      "6s",
      "6s",
      "7m",
      "7m",
    ],
  },
  JIN_GOU_DIAO: {
    name: "金钩钓",
    fan: 2,
    description: "碰完（或杠完）四组牌，只剩一张单吊胡牌",
    example: ["1m", "1m"],
  },
  QING_DUI: {
    name: "清对",
    fan: 3,
    description: "清一色对对胡",
    example: [
      "1m",
      "1m",
      "1m",
      "2m",
      "2m",
      "2m",
      "3m",
      "3m",
      "3m",
      "4m",
      "4m",
      "4m",
      "9m",
      "9m",
    ],
  },
  LONG_QI_DUI: {
    name: "龙七对",
    fan: 3,
    description: "七对中包含一组四张一样的牌（根）",
    example: [
      "1m",
      "1m",
      "1m",
      "1m",
      "2p",
      "2p",
      "3s",
      "3s",
      "4m",
      "4m",
      "5p",
      "5p",
      "6s",
      "6s",
    ],
  },
  QING_QI_DUI: {
    name: "清七对",
    fan: 4,
    description: "清一色七对",
    example: [
      "1m",
      "1m",
      "2m",
      "2m",
      "3m",
      "3m",
      "4m",
      "4m",
      "5m",
      "5m",
      "6m",
      "6m",
      "7m",
      "7m",
    ],
  },
  QING_JIN_GOU: {
    name: "清金钩钓",
    fan: 4,
    description: "清一色金钩钓",
    example: ["1m", "1m"],
  },
  QING_LONG_QI_DUI: {
    name: "清龙七对",
    fan: 5,
    description: "清一色龙七对",
    example: [
      "1m",
      "1m",
      "1m",
      "1m",
      "2m",
      "2m",
      "3m",
      "3m",
      "4m",
      "4m",
      "5m",
      "5m",
      "6m",
      "6m",
    ],
  },
};

// 辅助函数：解析牌
const parseTiles = (tiles: string[]) => {
  const counts: Record<string, number> = {};
  const suits: Set<string> = new Set();

  tiles.forEach((t) => {
    counts[t] = (counts[t] || 0) + 1;
    suits.add(t.slice(-1));
  });

  return { counts, suits };
};

// 深度优先搜索判断是否能组成顺子或刻子
const canFormSets = (tiles: string[]): boolean => {
  if (tiles.length === 0) return true;

  const sortedTiles = [...tiles].sort();
  const first = sortedTiles[0];
  const count = sortedTiles.filter((t) => t === first).length;

  // 尝试作为刻子
  if (count >= 3) {
    const remaining = [...sortedTiles];
    remaining.splice(0, 3);
    if (canFormSets(remaining)) return true;
  }

  // 尝试作为顺子
  const num = parseInt(first[0]);
  const suit = first[1];
  if (isNaN(num)) return false; // 东南西北中发白不能做顺子

  const second = `${num + 1}${suit}`;
  const third = `${num + 2}${suit}`;

  const secondIdx = sortedTiles.indexOf(second);
  const thirdIdx = sortedTiles.indexOf(third);

  if (secondIdx !== -1 && thirdIdx !== -1) {
    const remaining = [...sortedTiles];
    // 必须从后往前删，或者按索引删，注意索引变化
    remaining.splice(thirdIdx, 1);
    remaining.splice(secondIdx, 1);
    remaining.splice(0, 1);
    if (canFormSets(remaining)) return true;
  }

  return false;
};

// 判断是否胡牌
const checkIsHu = (tiles: string[]): boolean => {
  if (tiles.length % 3 !== 2) return false;

  const { counts } = parseTiles(tiles);

  // 1. 七对判定
  const countsArray = Object.values(counts);
  if (tiles.length === 14 && countsArray.every((c) => c === 2 || c === 4)) {
    return true;
  }

  // 2. 标准胡牌判定 (1对 + N组 顺子/刻子)
  for (const tile in counts) {
    if (counts[tile] >= 2) {
      const remaining = [...tiles];
      const firstIdx = remaining.indexOf(tile);
      remaining.splice(firstIdx, 1);
      const secondIdx = remaining.indexOf(tile);
      remaining.splice(secondIdx, 1);

      if (canFormSets(remaining)) return true;
    }
  }

  return false;
};

export const SichuanRules = {
  // 简化的番型自动判定逻辑
  analyzeHand: (tiles: string[]): ScoreResult => {
    if (tiles.length === 0) return { totalFan: 0, score: 0, details: [], errors: [] };

    const { counts, suits } = parseTiles(tiles);
    const errors: string[] = [];
    const details: FanRule[] = [];
    let totalFan = 0;

    // 1. 基础校验：牌张数量
    for (const tile in counts) {
      if (counts[tile] > 4) {
        errors.push(`牌面错误：${tile} 出现了 ${counts[tile]} 次（超过4张）`);
      }
    }

    // 2. 四川麻将特有：缺一门校验
    if (suits.size === 3) {
      errors.push("花猪：四川麻将胡牌必须缺一门（当前包含万、筒、条三种花色）");
    }

    // 3. 是否和牌校验
    const isWinningHand = checkIsHu(tiles);
    if (tiles.length === 14 && !isWinningHand) {
      errors.push("未听牌/未成胡：当前手牌不符合任何胡牌规则");
    }

    // 4. 番型判定逻辑 (仅在没有基础错误且满足基本胡牌条件，或者手牌不足14张时尝试计算)
    const countsArray = Object.values(counts);

    // 清一色判定
    const isQingYiSe = suits.size === 1;

    // 七对判定
    const isQiDui =
      tiles.length === 14 && countsArray.every((c) => c === 2 || c === 4);
    
    // 根判定
    const genCount = countsArray.filter((c) => c === 4).length;

    // 对对胡判定 (简单的判定：1对 + 4个刻子/杠)
    const isDuiDuiHu = 
      tiles.length === 14 && 
      countsArray.filter(c => c >= 3).length === 4 && 
      countsArray.includes(2);

    // 组合逻辑
    if (isWinningHand || tiles.length < 14) {
      if (isQingYiSe) {
        if (isQiDui) {
          if (genCount > 0) {
            details.push(SICHUAN_FAN_TYPES.QING_LONG_QI_DUI);
            totalFan += SICHUAN_FAN_TYPES.QING_LONG_QI_DUI.fan;
            if (genCount > 1) {
              totalFan += genCount - 1;
              details.push({
                name: "根",
                fan: genCount - 1,
                description: `包含额外 ${genCount - 1} 个根`,
              });
            }
          } else {
            details.push(SICHUAN_FAN_TYPES.QING_QI_DUI);
            totalFan += SICHUAN_FAN_TYPES.QING_QI_DUI.fan;
          }
        } else if (isDuiDuiHu) {
          details.push(SICHUAN_FAN_TYPES.QING_DUI);
          totalFan += SICHUAN_FAN_TYPES.QING_DUI.fan;
          if (genCount > 0) {
            totalFan += genCount;
            details.push({
              name: "根",
              fan: genCount,
              description: `包含 ${genCount} 个根`,
            });
          }
        } else if (tiles.length === 14 && countsArray.filter(c => c === 1).length === 1 && countsArray.filter(c => c >= 3).length === 4 && countsArray.includes(1)) {
          // 金钩钓判定 (剩1张单吊)
          details.push(SICHUAN_FAN_TYPES.QING_JIN_GOU);
          totalFan += SICHUAN_FAN_TYPES.QING_JIN_GOU.fan;
          if (genCount > 0) {
            totalFan += genCount;
            details.push({
              name: "根",
              fan: genCount,
              description: `包含 ${genCount} 个根`,
            });
          }
        } else {
          details.push(SICHUAN_FAN_TYPES.QING_YI_SE);
          totalFan += SICHUAN_FAN_TYPES.QING_YI_SE.fan;
          if (genCount > 0) {
            totalFan += genCount;
            details.push({
              name: "根",
              fan: genCount,
              description: `包含 ${genCount} 个根`,
            });
          }
        }
      } else {
        if (isQiDui) {
          if (genCount > 0) {
            details.push(SICHUAN_FAN_TYPES.LONG_QI_DUI);
            totalFan += SICHUAN_FAN_TYPES.LONG_QI_DUI.fan;
            if (genCount > 1) {
              totalFan += genCount - 1;
              details.push({
                name: "根",
                fan: genCount - 1,
                description: `包含额外 ${genCount - 1} 个根`,
              });
            }
          } else {
            details.push(SICHUAN_FAN_TYPES.QI_DUI);
            totalFan += SICHUAN_FAN_TYPES.QI_DUI.fan;
          }
        } else if (isDuiDuiHu) {
          details.push(SICHUAN_FAN_TYPES.DUI_DUI_HU);
          totalFan += SICHUAN_FAN_TYPES.DUI_DUI_HU.fan;
          if (genCount > 0) {
            totalFan += genCount;
            details.push({
              name: "根",
              fan: genCount,
              description: `包含 ${genCount} 个根`,
            });
          }
        } else {
          // 基础平胡或带幺九
          const isAllYaoJiu = Object.keys(counts).every(
            (t) => t.startsWith("1") || t.startsWith("9")
          );
          if (isAllYaoJiu) {
            details.push(SICHUAN_FAN_TYPES.DAI_YAO_JIU);
            totalFan += SICHUAN_FAN_TYPES.DAI_YAO_JIU.fan;
          } else {
            details.push(SICHUAN_FAN_TYPES.PING_HU);
          }
          
          if (genCount > 0) {
            totalFan += genCount;
            details.push({
              name: "根",
              fan: genCount,
              description: `包含 ${genCount} 个根`,
            });
          }
        }
      }
    }

    return {
      totalFan,
      score: totalFan === 0 && !isWinningHand ? 0 : Math.pow(2, totalFan),
      details,
      errors,
      isWinningHand,
    };
  },
};
