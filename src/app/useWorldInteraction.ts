import { useCallback, MutableRefObject } from 'react';
import { HotspotDefinition, evaluateHotspotGate } from '../data/questsAndGates';
import { FORTUNE_SLIPS, NOTICE_BOARD_POSTERS, POSTBOX_FINDS } from '../data/leisureSpots';
import { NPC_BY_ID, computeNpcStage } from '../data/npcs';
import { WalkPortal, ZoneId } from '../data/worldMap';
import { soundManager } from '../engine/soundManager';
import type { TownEngine } from '../engine/TownEngine';
import type { ActiveOverlay, DialogueState, GameAction, GameState } from '../store/gameStore';

interface UseWorldInteractionArgs {
  stateRef: MutableRefObject<GameState>;
  engineRef: MutableRefObject<TownEngine | null>;
  dispatch: React.Dispatch<GameAction>;
  openOverlay: (overlay: ActiveOverlay) => void;
  showDialogue: (dialogue: DialogueState | null) => void;
  teleportToZone: (zoneId: ZoneId, spawn?: { x: number; z: number }) => void;
  setBossIntroOpen: (open: boolean) => void;
}

export function useWorldInteraction({
  stateRef, engineRef, dispatch, openOverlay, showDialogue, teleportToZone, setBossIntroOpen,
}: UseWorldInteractionArgs) {
  const handleLeisureInteract = useCallback((id: string, cur: GameState): boolean => {
    if (!id.startsWith('leisure_')) return false;
    if (id === 'leisure_fortune_stall') {
      soundManager.playMechanismClick();
      const slip = FORTUNE_SLIPS[Math.floor(Math.random() * FORTUNE_SLIPS.length)];
      showDialogue({
        speaker: `测字算命摊 · ${slip.rank}`,
        text: cur.isSpiritVision ? slip.spirit : slip.surface,
        secondaryNote: cur.isSpiritVision ? '【灵视显字】竹签上的墨痕在红光下缓缓改写。' : '提示：开启 [Q] 灵视再摇签，签文还会浮现另一番话。',
        isSpiritTruth: cur.isSpiritVision,
      });
      return true;
    }
    if (id === 'leisure_green_postbox') {
      soundManager.playPaperRustle();
      const find = POSTBOX_FINDS[Math.floor(Math.random() * POSTBOX_FINDS.length)];
      dispatch({ type: 'ADJUST_COINS', delta: find.coins, toast: `从老式绿邮筒拾得铜钱 +${find.coins}` });
      showDialogue({ speaker: '老式民国绿邮筒', text: find.text });
      return true;
    }
    if (id === 'leisure_opera_stage') {
      soundManager.playTempleBell(cur.isSpiritVision);
      showDialogue({
        speaker: cur.isSpiritVision ? '古旧木戏台（灵视回响）' : '古旧木戏台',
        text: cur.isSpiritVision
          ? '鼓槌一落，台幕间竟掠过半截惨白水袖，戏腔凄婉回荡：“莫唱团圆曲，满座皆梦人……”'
          : '你顺手敲响戏台大鼓，咚咚鼓点伴着清脆梆子声在雨巷里荡开，黑猫好奇地竖起耳朵。',
        isSpiritTruth: cur.isSpiritVision,
      });
      return true;
    }
    if (id === 'leisure_sugar_stall') {
      if (cur.coins < 5) {
        soundManager.playMechanismClick();
        showDialogue({ speaker: '糖画摊', text: '铜钱不足 5 枚，口袋里只剩下几声轻响。' });
        return true;
      }
      soundManager.playChime('unlock');
      dispatch({ type: 'ADJUST_COINS', delta: -5 });
      dispatch({ type: 'ADJUST_SANITY', delta: 6 });
      engineRef.current?.petCat();
      const buyPinwheel = Math.random() > 0.5;
      showDialogue({
        speaker: '杂货小铺 · 糖画摊',
        text: buyPinwheel
          ? '花 5 枚铜钱买了一盏红纸风车。风车在细雨里滴溜溜地转，黑猫扑腾着爪子追了两步（心智 +6）。'
          : '花 5 枚铜钱买了一块琥珀色麦芽糖。入口微甜，却不知为何嚼不出半点糖香（心智 +6）。',
      });
      return true;
    }
    if (id === 'leisure_notice_board') {
      soundManager.playPaperRustle();
      const poster = NOTICE_BOARD_POSTERS[Math.floor(Math.random() * NOTICE_BOARD_POSTERS.length)];
      showDialogue({
        speaker: '灵佛镇街道公告栏',
        text: cur.isSpiritVision ? poster.spirit : poster.surface,
        isSpiritTruth: cur.isSpiritVision,
      });
      return true;
    }
    if (id === 'leisure_canal_bench') {
      soundManager.playChime('paper');
      dispatch({ type: 'ADJUST_SANITY', delta: 8 });
      engineRef.current?.setScenicBench(true);
      engineRef.current?.petCat();
      showDialogue({
        speaker: '运河边垂柳石凳',
        text: '你与黑猫并肩坐在垂柳石凳上吹风听雨。镜头缓缓拉远，青雾运河与飞檐灯火尽收眼底（心智 +8，移动即可起身）。',
      });
      return true;
    }
    return false;
  }, [dispatch, engineRef, showDialogue]);

  const handleHotspotInteract = useCallback((hotspot: HotspotDefinition) => {
    const cur = stateRef.current;
    if (cur.appScreen !== 'playing' || cur.activeOverlay || cur.dialogue || cur.ceremony) return;
    if (handleLeisureInteract(hotspot.id, cur)) return;

    const status = evaluateHotspotGate(hotspot, {
      currentAct: cur.currentAct, inventoryIds: cur.inventoryIds, schoolIronGateUnlocked: cur.schoolIronGateUnlocked,
      collectedWarmthIds: cur.collectedWarmthIds, seenNpcStages: cur.seenNpcStages,
      claimedChoiceKeys: cur.claimedChoiceKeys, templeCenserLit: cur.templeCenserLit, bloodSeals: cur.bloodSeals,
    });
    if (status === 'WARMTH_MEMORY' && hotspot.warmthMemoryId) {
      soundManager.playPaperRustle();
      return dispatch({ type: 'COLLECT_WARMTH', memoryId: hotspot.warmthMemoryId });
    }
    if (status === 'NPC_DIALOGUE' && hotspot.npcId) {
      const npc = NPC_BY_ID[hotspot.npcId];
      if (!npc) return;
      soundManager.playPaperRustle();
      return openOverlay({ type: 'npcDialogue', npcId: npc.id, stage: computeNpcStage(npc, cur) });
    }
    if (status === 'MAHAVIRA_HALL_ENTER') {
      soundManager.playTempleBell(true);
      teleportToZone('zone_2_mahavira_hall', { x: 0, z: 4.8 });
      return dispatch({ type: 'SET_TOAST', message: '以【镇心佛钥】推开大雄宝殿巍峨殿门——靠近莲台供案按 [E] 直面极乐假佛！' });
    }
    if (status === 'BOSS_ALTAR_TRIGGER') {
      if (cur.bossPhase === 0) { soundManager.playTempleBell(false); setBossIntroOpen(true); }
      return;
    }
    if (status === 'IRON_GATE_UNLOCK') {
      soundManager.playChime('unlock');
      if (!cur.schoolIronGateUnlocked) {
        dispatch({ type: 'UNLOCK_SCHOOL_IRON_GATE' });
      } else {
        dispatch({ type: 'SET_TOAST', message: '封锁铁门已敞开，直接向前步行即可一镜到底走入 ④ 神秘老宅！' });
      }
      return;
    }
    if (status === 'SURFACE_LOCKED') {
      soundManager.playMechanismClick();
      const locked = hotspot.lockedDialogue;
      return showDialogue({
        speaker: locked?.speaker ?? '林小盏',
        text: locked?.text ?? '此门紧闭，此刻尚无凭据贸然开启。',
        secondaryNote: locked?.catWarning, isCatWarning: true,
      });
    }
    if (status === 'UNLOCKED_INTERACTIVE' && hotspot.paperBridePuzzleId) {
      soundManager.playMechanismClick();
      return openOverlay({ type: 'paperBride', puzzleId: hotspot.paperBridePuzzleId, hotspotId: hotspot.id });
    }
    soundManager.playPaperRustle();
    const dialog = cur.isSpiritVision && hotspot.spiritDialogue ? hotspot.spiritDialogue : hotspot.surfaceDialogue;
    if (dialog) showDialogue({ speaker: dialog.speaker, text: dialog.text, isSpiritTruth: Boolean(cur.isSpiritVision && hotspot.spiritDialogue) });
  }, [stateRef, handleLeisureInteract, dispatch, openOverlay, showDialogue, teleportToZone, setBossIntroOpen]);

  const handlePortalTrigger = useCallback((portal: WalkPortal) => {
    const cur = stateRef.current;
    if (cur.appScreen !== 'playing' || cur.activeOverlay || cur.dialogue || cur.ceremony) return;
    if (cur.bossPhase >= 1 && cur.bossPhase <= 3) {
      soundManager.playMechanismClick();
      return dispatch({ type: 'SET_TOAST', message: '大雄宝殿殿门已被血封反锁，破执之前无法退离！' });
    }
    if (!portal.targetZone) {
      soundManager.playCatGrowl();
      return showDialogue({
        speaker: '林小盏', text: portal.blockedMessage ?? '浓雾如墙般堵住了前路。',
        secondaryNote: '【黑猫预警】黑猫弓起身子低嘶一声，拒绝迈入浓雾。', isCatWarning: true,
      });
    }
    soundManager.playPaperRustle();
    // Only Mahavira Hall exit uses portal transition back to Temple Courtyard
    teleportToZone(portal.targetZone, portal.targetSpawn);
  }, [stateRef, dispatch, showDialogue, teleportToZone]);

  return { handleHotspotInteract, handlePortalTrigger };
}
