import { CONSUMABLE_CATALOG, EQUIPMENT_CATALOG, EquippedMap, computeCharacterStats } from '../data/itemsAndEquipment';
import { clearProgressSave, loadGlobalMeta, recordUnlockedEnding, updateAudioPreferences } from './saveManager';
import {
  GameAction, GameState, WeatherMode, clamp, createFreshRunState, hydrateFromProgressSave,
  persistRunSnapshot, syncMeta, uniqPush,
} from './gameStore.data';
import { handleDebugAction } from './gameReducer.debug';

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'START_NEW_GAME':
      clearProgressSave();
      return { ...createFreshRunState(loadGlobalMeta(), 'prologue'), weather: 'rain', currentZone: 'zone_9_archway' };
    case 'FINISH_PROLOGUE': {
      const next: GameState = {
        ...state, appScreen: 'playing', currentZone: 'zone_9_archway', weather: 'rain', isSpiritVision: false,
        pendingSpawn: { x: -2.0, z: 1.5 }, toast: '已抵达 ⑨ 入镇牌坊：沿右侧青石道步行可进入 ① 主要大街，按 [Q] 可切换灵视。',
      };
      return { ...next, lastSavedAt: persistRunSnapshot(next) };
    }
    case 'CONTINUE_SAVED_GAME': {
      const loaded = hydrateFromProgressSave(loadGlobalMeta(), 'playing');
      return { ...loaded, toast: `已续写旧梦：第 ${loaded.currentAct} 幕 · 血封 ${loaded.bloodSeals}/3` };
    }
    case 'RETURN_TO_TITLE':
      return {
        ...state, appScreen: 'title', activeEnding: null, activeOverlay: null, dialogue: null,
        ceremony: null, debugPanelOpen: false, bossPhase: 0, globalMeta: syncMeta(state),
      };
    case 'MANUAL_SAVE': {
      const savedAt = persistRunSnapshot(state);
      return { ...state, lastSavedAt: savedAt, globalMeta: syncMeta(state), toast: savedAt ? '进度已保存。' : '存档失败，请检查本地存储空间和权限。' };
    }
    case 'MANUAL_LOAD':
      return { ...hydrateFromProgressSave(loadGlobalMeta(), 'playing'), toast: '已读取最近一次本地存档。' };
    case 'SET_MASTER_VOLUME': {
      if (!Number.isFinite(action.volume)) return state;
      const vol = clamp(action.volume, 0, 1);
      return { ...state, masterVolume: vol, globalMeta: updateAudioPreferences(vol, state.isMuted) };
    }
    case 'TOGGLE_SPIRIT_VISION': {
      const next = action.force !== undefined ? action.force : !state.isSpiritVision;
      if (next && !state.infiniteYang && !state.godMode && state.yang <= 4) return { ...state, isSpiritVision: false, toast: '阳火微弱，暂无法开启黑猫灵视。可饮用粗茶/雄黄酒或稍候回温。' };
      return { ...state, isSpiritVision: next, toast: next ? '黑猫灵视已开：红白民俗真相与三态畸变显形，阳火正在缓降' : '已归返表世界：灵佛古镇重现繁华假象' };
    }
    case 'TOGGLE_WEATHER': {
      const order: WeatherMode[] = ['sunny', 'rain', 'ash'];
      const w = order[(order.indexOf(state.weather) + 1) % 3];
      const msg = w === 'rain' ? '天色转阴：江南细雨纷纷，青石泛起微弱灯影' : w === 'ash' ? '异象降临：全镇飘落阴冷黑灰，香火灰烬遮天' : '云开日出：日照硬朗，古镇飞檐投下明晰长影';
      return { ...state, weather: w, toast: msg };
    }
    case 'SET_WEATHER':
      return { ...state, weather: action.weather };
    case 'TELEPORT_ZONE':
      return {
        ...state, currentZone: action.zoneId, pendingSpawn: action.spawn ?? null,
        discoveredZones: uniqPush(state.discoveredZones, action.zoneId),
        bossPhase: action.zoneId === 'zone_2_mahavira_hall' ? state.bossPhase : 0,
        activeOverlay: null, dialogue: null,
      };
    case 'ENTER_SEAMLESS_ZONE': {
      const discovered = uniqPush(state.discoveredZones, action.zoneId);
      return { ...state, currentZone: action.zoneId, discoveredZones: discovered, globalMeta: syncMeta({ ...state, discoveredZones: discovered }) };
    }
    case 'CLEAR_PENDING_SPAWN':
      return { ...state, pendingSpawn: null };
    case 'SET_OVERLAY':
      return { ...state, activeOverlay: action.overlay, dialogue: action.overlay ? null : state.dialogue };
    case 'SHOW_DIALOGUE':
      return { ...state, dialogue: action.dialogue };
    case 'SHOW_CEREMONY':
      return { ...state, ceremony: action.ceremony };
    case 'COLLECT_WARMTH': {
      const already = state.collectedWarmthIds.includes(action.memoryId);
      const nextCollected = already ? state.collectedWarmthIds : [...state.collectedWarmthIds, action.memoryId];
      return {
        ...state, collectedWarmthIds: nextCollected,
        globalMeta: syncMeta({ ...state, collectedWarmthIds: nextCollected }),
        activeOverlay: { type: 'warmth', memoryId: action.memoryId }, dialogue: null,
        toast: already ? state.toast : nextCollected.length === 6 ? '已集齐 6 则人间烟火！真结局破执筹码已成。' : `已收录至《灵佛烟火志》（${nextCollected.length}/10）`,
      };
    }
    case 'ADD_ITEMS': {
      const merged = [...state.inventoryIds];
      for (const id of action.itemIds) if (!merged.includes(id)) merged.push(id);
      return { ...state, inventoryIds: merged, toast: action.toast ?? state.toast };
    }
    case 'ADD_CONSUMABLE': {
      const item = CONSUMABLE_CATALOG[action.consumableId];
      const rawCount = action.count ?? 1;
      const count = Number.isFinite(rawCount) ? Math.max(0, Math.floor(rawCount)) : 0;
      if (!item || count <= 0) return state;
      return {
        ...state, consumables: { ...state.consumables, [action.consumableId]: (state.consumables[action.consumableId] ?? 0) + count },
        toast: action.toast ?? `获得消耗品【${item.name}】×${count}`,
      };
    }
    case 'USE_CONSUMABLE': {
      const item = CONSUMABLE_CATALOG[action.consumableId];
      const cur = state.consumables[action.consumableId] ?? 0;
      if (!item || !item.usable || cur <= 0) return { ...state, toast: '该消耗品库存不足。' };
      const fx = [
        item.hpRestore && `命火+${item.hpRestore}`, item.yangRestore && `阳火+${item.yangRestore}`,
        item.sanityRestore && `心智+${item.sanityRestore}`, item.lampBoostSeconds && `油灯照明大增(${item.lampBoostSeconds}s)`,
      ].filter(Boolean).join(' · ');
      return {
        ...state,
        hp: Math.min(state.maxHp, state.hp + (item.hpRestore ?? 0)),
        yang: Math.min(state.maxYang, state.yang + (item.yangRestore ?? 0)),
        sanity: Math.min(state.maxSanity, state.sanity + (item.sanityRestore ?? 0)),
        lampBoostUntil: item.lampBoostSeconds ? Date.now() + item.lampBoostSeconds * 1000 : state.lampBoostUntil,
        consumables: { ...state.consumables, [action.consumableId]: cur - 1 },
        toast: `已使用【${item.name}】：${fx}`,
      };
    }
    case 'ASSIGN_QUICK_SLOT': {
      if (!Number.isFinite(action.slotIndex)) return state;
      if (action.consumableId !== null && !Object.hasOwn(CONSUMABLE_CATALOG, action.consumableId)) return state;
      const idx = clamp(Math.floor(action.slotIndex), 0, 3);
      const slots = [...state.quickConsumableSlots]; slots[idx] = action.consumableId;
      const item = action.consumableId ? CONSUMABLE_CATALOG[action.consumableId] : null;
      return { ...state, quickConsumableSlots: slots, toast: item ? `已将【${item.name}】装入快捷栏 [${idx + 1}]` : `已清空快捷栏 [${idx + 1}]` };
    }
    case 'ADD_EQUIPMENT': {
      const equip = EQUIPMENT_CATALOG[action.equipId];
      if (!equip) return state;
      return {
        ...state, ownedEquipmentIds: uniqPush(state.ownedEquipmentIds, action.equipId),
        toast: action.toast ?? `获得装备【${equip.name}】，按 [C] 可穿戴！`,
      };
    }
    case 'EQUIP_ITEM': {
      const eq = action.equipId ? EQUIPMENT_CATALOG[action.equipId] : null;
      if (action.equipId !== null && (!eq || eq.slot !== action.slot || !state.ownedEquipmentIds.includes(action.equipId))) {
        return state;
      }
      const nextEquipped: EquippedMap = { ...state.equipped, [action.slot]: action.equipId };
      const stats = computeCharacterStats(nextEquipped);
      return {
        ...state, equipped: nextEquipped, maxHp: stats.maxHp, maxYang: stats.maxYang,
        hp: Math.min(state.hp, stats.maxHp), yang: Math.min(state.yang, stats.maxYang),
        toast: eq ? `已装备【${eq.name}】` : '已卸下该部位装备',
      };
    }
    case 'RECORD_NPC_STAGE': {
      let s = state;
      if (action.npcId === 'npc_jiang_boatman' && s.currentAct >= 2 && !s.claimedChoiceKeys.includes('pier_spoke_after_act2')) {
        s = { ...s, claimedChoiceKeys: [...s.claimedChoiceKeys, 'pier_spoke_after_act2'] };
      }
      const prev = s.seenNpcStages[action.npcId] ?? [];
      if (prev.includes(action.stage)) return s;
      const nextSeen = { ...s.seenNpcStages, [action.npcId]: [...prev, action.stage].sort((a, b) => a - b) };
      return { ...s, seenNpcStages: nextSeen, globalMeta: syncMeta({ ...s, seenNpcStages: nextSeen }) };
    }
    case 'CLAIM_CHOICE':
      return state.claimedChoiceKeys.includes(action.choiceKey) ? state : { ...state, claimedChoiceKeys: [...state.claimedChoiceKeys, action.choiceKey] };
    case 'UNLOCK_SCHOOL_IRON_GATE':
      return {
        ...state, schoolIronGateUnlocked: true,
        discoveredZones: uniqPush(state.discoveredZones, 'zone_4_mystery_house'),
        toast: '铁链应声而断！实体铁门已缓缓敞开，可直接一镜到底步入 ④ 神秘老宅！',
      };
    case 'LIGHT_TEMPLE_CENSER':
      return { ...state, templeCenserLit: true, toast: '残香已燃！古篆“敕·镇·冥”显现，后院渗雾古井现已可入内破封。' };
    case 'COMPLETE_PUZZLE': {
      const act = action.advanceActTo !== undefined && Number.isFinite(action.advanceActTo) ? clamp(Math.floor(action.advanceActTo), 1, 5) : state.currentAct;
      const seals = action.setBloodSeals !== undefined && Number.isFinite(action.setBloodSeals) ? clamp(Math.floor(action.setBloodSeals), 0, 3) : state.bloodSeals;
      const tStage = action.setTempleStage !== undefined && Number.isFinite(action.setTempleStage) ? clamp(Math.floor(action.setTempleStage), 0, 2) : state.templeStage;
      return {
        ...state, solvedPuzzles: uniqPush(state.solvedPuzzles, action.puzzleId),
        currentAct: Math.max(state.currentAct, act), bloodSeals: Math.max(state.bloodSeals, seals),
        templeStage: Math.max(state.templeStage, tStage),
        weather: action.setWeather ?? state.weather, ceremony: action.ceremony ?? state.ceremony,
      };
    }
    case 'SET_BOSS_PHASE':
      return { ...state, bossPhase: action.phase };
    case 'COMPLETE_BOSS_SEAL3':
      return { ...state, bloodSeals: 3, bossPhase: 4, bossDefeated: true, isSpiritVision: false };
    case 'TRIGGER_ENDING': {
      const merged = syncMeta(state);
      return {
        ...state, appScreen: 'ending', activeEnding: action.endingId, activeOverlay: null, dialogue: null,
        ceremony: null, debugPanelOpen: false, globalMeta: { ...merged, ...recordUnlockedEnding(action.endingId) },
      };
    }
    case 'SELECT_SLOT':
      return Number.isFinite(action.index) ? { ...state, selectedSlot: clamp(Math.floor(action.index), 0, 4) } : state;
    case 'ADJUST_HP':
      if (!Number.isFinite(action.delta)) return state;
      if (state.godMode && action.delta < 0) return state;
      return { ...state, hp: clamp(state.hp + action.delta, action.allowZero ? 0 : 1, state.maxHp) };
    case 'ADJUST_YANG': {
      if (!Number.isFinite(action.delta)) return state;
      if ((state.godMode || state.infiniteYang) && action.delta < 0) return state;
      const nextYang = clamp(state.yang + action.delta, 0, state.maxYang);
      if (nextYang <= 0 && state.isSpiritVision) return { ...state, yang: 0, isSpiritVision: false, toast: '阳火耗尽！黑猫急鸣一声，将你拉回表世界。' };
      return { ...state, yang: nextYang };
    }
    case 'ADJUST_SANITY':
      if (!Number.isFinite(action.delta)) return state;
      if (state.godMode && action.delta < 0) return state;
      return { ...state, sanity: clamp(state.sanity + action.delta, 0, state.maxSanity) };
    case 'ADJUST_COINS':
      return Number.isFinite(action.delta) ? { ...state, coins: Math.max(0, Math.floor(state.coins + action.delta)), toast: action.toast ?? state.toast } : state;
    case 'ADJUST_HELL_NOTES':
      return Number.isFinite(action.delta) ? { ...state, hellNotes: Math.max(0, Math.floor(state.hellNotes + action.delta)), toast: action.toast ?? state.toast } : state;
    case 'SET_TOAST':
      return { ...state, toast: action.message };
    case 'TOGGLE_MUTE': {
      const nextMuted = !state.isMuted;
      return { ...state, isMuted: nextMuted, globalMeta: updateAudioPreferences(state.masterVolume, nextMuted) };
    }
    case 'TOGGLE_DEBUG_PANEL': {
      const opening = !state.debugPanelOpen;
      return { ...state, debugPanelOpen: opening, devModeUnlocked: state.devModeUnlocked || opening };
    }
    case 'RESET_SAVE':
      clearProgressSave();
      return { ...createFreshRunState(loadGlobalMeta(), 'playing'), toast: '已重置进度存档（全局图鉴与结局成就仍永久保留）。' };
    default:
      return handleDebugAction(state, action) ?? state;
  }
}
