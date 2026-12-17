import { WORLD_ZONES } from '../data/worldMap';
import { WARMTH_MEMORIES } from '../data/warmthMemories';
import { CORE_NPCS } from '../data/npcs';
import { CONSUMABLE_CATALOG, EQUIPMENT_LIST } from '../data/itemsAndEquipment';
import { GameAction, GameState, clamp, syncMeta } from './gameStore.data';

export function handleDebugAction(state: GameState, action: GameAction): GameState | null {
  switch (action.type) {
    case 'DEBUG_JUMP_PROLOGUE':
      return { ...state, appScreen: 'prologue', debugPanelOpen: false, activeOverlay: null, dialogue: null };
    case 'DEBUG_JUMP_ACT': {
      const act = Number.isFinite(action.act) ? clamp(Math.floor(action.act), 1, 5) : state.currentAct;
      const items = new Set([...state.inventoryIds, 'item_oil_lamp']);
      const discovered = new Set(state.discoveredZones);
      let ironUnlocked = state.schoolIronGateUnlocked, seals = state.bloodSeals, tStage = state.templeStage, weather = state.weather;
      if (act >= 2) items.add('item_wish_ledger_page');
      if (act >= 3) ['item_cracked_tablet', 'item_rusty_iron_key', 'item_cinnabar_talisman'].forEach((i) => items.add(i));
      if (act >= 4) {
        ironUnlocked = true; discovered.add('zone_4_mystery_house');
        ['item_annotated_sutra', 'item_zhijing_notes', 'item_temple_seal_map', 'item_incense_stub'].forEach((i) => items.add(i));
        seals = Math.max(seals, 1); tStage = Math.max(tStage, 1); weather = 'ash';
      }
      if (act >= 5) { items.add('item_soul_bell'); items.add('item_zhenxin_key'); seals = Math.max(seals, 2); tStage = 2; }
      return { ...state, currentAct: act, inventoryIds: [...items], schoolIronGateUnlocked: ironUnlocked, discoveredZones: [...discovered], bloodSeals: seals, templeStage: tStage, weather, toast: `[开发者] 已跳转至第 ${act} 幕并同步对应前置信物` };
    }
    case 'DEBUG_SET_SEALS': {
      const seals = clamp(Math.floor(action.seals), 0, 3);
      return { ...state, bloodSeals: seals, weather: seals >= 1 ? 'ash' : state.weather, toast: `[开发者] 血封进度已设为 ${seals}/3` };
    }
    case 'DEBUG_SET_TEMPLE_STAGE': {
      const stage = clamp(Math.floor(action.stage), 0, 3);
      return { ...state, templeStage: stage, toast: `[开发者] 古寺阶段已设为 Stage ${stage}` };
    }
    case 'DEBUG_REFILL_VITALS':
      return { ...state, hp: state.maxHp, yang: state.maxYang, sanity: state.maxSanity, toast: '[开发者] 命火 / 阳火 / 心智已补满' };
    case 'DEBUG_GRANT_ALL_ITEMS': {
      const stocked = { ...state.consumables };
      for (const id of Object.keys(CONSUMABLE_CATALOG)) stocked[id] = Math.max(stocked[id] ?? 0, 9);
      return {
        ...state,
        inventoryIds: ['item_oil_lamp', 'item_wish_ledger_page', 'item_cracked_tablet', 'item_rusty_iron_key', 'item_cinnabar_talisman', 'item_annotated_sutra', 'item_zhijing_notes', 'item_temple_seal_map', 'item_incense_stub', 'item_soul_bell', 'item_zhenxin_key'],
        ownedEquipmentIds: EQUIPMENT_LIST.map((e) => e.id), consumables: stocked, schoolIronGateUnlocked: true,
        discoveredZones: WORLD_ZONES.map((z) => z.id), toast: '[开发者] 全道具、全装备与九区图鉴已满配发放',
      };
    }
    case 'DEBUG_CLEAR_INVENTORY': {
      const emptyCons = Object.fromEntries(Object.keys(CONSUMABLE_CATALOG).map((k) => [k, 0]));
      return { ...state, inventoryIds: ['item_oil_lamp'], consumables: emptyCons, coins: 0, hellNotes: 0, toast: '[开发者] 已清空行囊与消耗品（保留老式油灯）' };
    }
    case 'DEBUG_UNLOCK_ALL_CODEX': {
      const allWarmth = WARMTH_MEMORIES.map((w) => w.id);
      const allNpcStages = Object.fromEntries(CORE_NPCS.map((n) => [n.id, [0, 1, 2]]));
      const allZones = WORLD_ZONES.map((z) => z.id);
      return {
        ...state, collectedWarmthIds: allWarmth, seenNpcStages: allNpcStages, discoveredZones: allZones,
        schoolIronGateUnlocked: true, globalMeta: syncMeta({ discoveredZones: allZones, collectedWarmthIds: allWarmth, seenNpcStages: allNpcStages }),
        toast: '[开发者] 已集齐全部 10 则烟火志、7 位 NPC 三态与九区图鉴',
      };
    }
    case 'DEBUG_CLEAR_WARMTH':
      return { ...state, collectedWarmthIds: [], toast: '[开发者] 已清空本局《灵佛烟火志》收集记录' };
    case 'DEBUG_TOGGLE_GOD_MODE':
      return { ...state, godMode: !state.godMode, hp: state.maxHp, yang: state.maxYang, sanity: state.maxSanity, toast: !state.godMode ? '[开发者] 无敌模式已开启（命火/阳火/心智锁定不减）' : '[开发者] 无敌模式已关闭' };
    case 'DEBUG_TOGGLE_INFINITE_YANG':
      return { ...state, infiniteYang: !state.infiniteYang, yang: state.maxYang, toast: !state.infiniteYang ? '[开发者] 无限阳火已开启' : '[开发者] 无限阳火已关闭' };
    case 'DEBUG_TOGGLE_COLLIDERS':
      return { ...state, showColliders: !state.showColliders, toast: !state.showColliders ? '[开发者] 已显示 3D 碰撞盒线框（绿=主角脚底，红=建筑墙体）' : '[开发者] 已隐藏 3D 碰撞盒线框' };
    case 'DEBUG_ENTER_MAHAVIRA_HALL': {
      const items = new Set([...state.inventoryIds, 'item_oil_lamp', 'item_cracked_tablet', 'item_cinnabar_talisman', 'item_annotated_sutra', 'item_zhijing_notes', 'item_temple_seal_map', 'item_zhenxin_key']);
      return {
        ...state, appScreen: 'playing', currentAct: 5, bloodSeals: Math.max(state.bloodSeals, 2), templeStage: 2,
        inventoryIds: [...items], currentZone: 'zone_2_mahavira_hall', pendingSpawn: { x: 0, z: 4.8 },
        bossPhase: 0, activeOverlay: null, dialogue: null, debugPanelOpen: false,
        toast: '[开发者] 已空降 3D 大雄宝殿室内！靠近佛前莲台按 [E] 开启千手肉佛终战。',
      };
    }
    default:
      return null;
  }
}
