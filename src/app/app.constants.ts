import type { EngineSnapshot } from '../engine/TownEngine';
import type { GameState } from '../store/gameStore';

export type AppPrefs = Record<string, boolean>;

export const ZONE_ECHOES: Record<string, [string, string]> = {
  zone_1_street: ['瓷碗轻碰，隔街传来一声吆喝。', '碗还冒着热气，柜台后却没人应声。'],
  zone_5_lin_house: ['院子里响起一阵轻快的脚步。', '门闩响了一声。脚步停在门内。'],
  zone_3_school: ['风里飘来一阵断续的读书声。', '铃响了，教室里没人起身。'],
  zone_7_pier: ['木桨拨开水面，有人在喊开船了。', '雾里有人一遍遍地问，船还回不回来。'],
};

export const CAT_ACT_HINTS = [
  '',
  '它望向主街，试试用灵视看看巷墙。',
  '它嗅了嗅河风，望向纸扎铺。',
  '它在学校铁门外停住了脚。',
  '它望向古寺，先查香炉，再看井。',
  '它望向大雄宝殿。',
];

export const OVERLAY_KEY_MAP: Record<string, string> = {
  KeyM: 'map',
  KeyI: 'inventory',
  KeyC: 'equipment',
  KeyB: 'codex',
};

export function loadAppPrefs(): AppPrefs {
  try {
    return { rain: true, fx: true, high: true, ...JSON.parse(localStorage.getItem('lingfo.options') || '{}') };
  } catch {
    return { rain: true, fx: true, high: true };
  }
}

export function buildEngineSnapshot(
  s: GameState,
  paused: boolean,
  oilRange: number,
  boost: boolean
): EngineSnapshot {
  return {
    zoneId: s.currentZone,
    pendingSpawn: s.pendingSpawn,
    weather: s.weather,
    isSpiritVision: s.isSpiritVision,
    isPaused: paused,
    currentAct: s.currentAct,
    bloodSeals: s.bloodSeals,
    templeStage: s.templeStage,
    inventoryIds: s.inventoryIds,
    schoolIronGateUnlocked: s.schoolIronGateUnlocked,
    collectedWarmthIds: s.collectedWarmthIds,
    seenNpcStages: s.seenNpcStages,
    claimedChoiceKeys: s.claimedChoiceKeys,
    catBell: s.equipped.curio === 'equip_cat_spirit_bell',
    lotus: s.solvedPuzzles.includes('pier_boat'),
    templeCenserLit: s.templeCenserLit,
    oilLampRangeBonus: oilRange,
    lampBoostActive: boost,
    showColliders: s.showColliders,
  };
}
