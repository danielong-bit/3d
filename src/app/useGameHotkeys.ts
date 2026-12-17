import { useEffect, MutableRefObject } from 'react';
import { canUsePuzzleVision } from '../data/questsAndGates';
import { WARMTH_MEMORIES } from '../data/warmthMemories';
import { soundManager } from '../engine/soundManager';
import type { TownEngine } from '../engine/TownEngine';
import type { ActiveOverlay, DialogueState, GameAction, GameState } from '../store/gameStore';
import { CAT_ACT_HINTS, OVERLAY_KEY_MAP } from './app.constants';

interface UseGameHotkeysArgs {
  stateRef: MutableRefObject<GameState>;
  engineRef: MutableRefObject<TownEngine | null>;
  lastPetRef: MutableRefObject<number>;
  dispatch: React.Dispatch<GameAction>;
  openOverlay: (overlay: ActiveOverlay) => void;
  closeOverlay: () => void;
  showDialogue: (dialogue: DialogueState | null) => void;
  toggleSpiritVision: (force?: boolean) => void;
  toggleWeather: () => void;
  bossIntroOpen: boolean;
  setBossIntroOpen: (v: boolean) => void;
  cutOpen: boolean;
  setCutOpen: (v: boolean) => void;
  defeated: boolean;
}

export function useGameHotkeys({
  stateRef,
  engineRef,
  lastPetRef,
  dispatch,
  openOverlay,
  closeOverlay,
  showDialogue,
  toggleSpiritVision,
  toggleWeather,
  bossIntroOpen,
  setBossIntroOpen,
  cutOpen,
  setCutOpen,
  defeated,
}: UseGameHotkeysArgs) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) {
        if (stateRef.current.debugPanelOpen) e.stopImmediatePropagation();
        return;
      }
      const cur = stateRef.current;
      if (cur.appScreen === 'title') {
        if (cur.activeOverlay && (e.code === 'Escape' || e.code === 'KeyB')) {
          e.preventDefault();
          closeOverlay();
        }
        return;
      }
      if (cur.appScreen !== 'playing' || defeated) return;
      if (cur.debugPanelOpen) {
        if (e.code === 'Escape' || e.code === 'F9' || e.code === 'Backquote') {
          e.preventDefault();
          dispatch({ type: 'TOGGLE_DEBUG_PANEL' });
        }
        e.stopImmediatePropagation();
        return;
      }
      if (bossIntroOpen || cutOpen) {
        if (e.code === 'Escape') {
          e.preventDefault();
          setBossIntroOpen(false);
          setCutOpen(false);
        }
        return;
      }
      if (e.code === 'F9' || e.code === 'Backquote') {
        e.preventDefault();
        return dispatch({ type: 'TOGGLE_DEBUG_PANEL' });
      }
      if (cur.ceremony) {
        if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          dispatch({ type: 'SHOW_CEREMONY', ceremony: null });
        }
        return;
      }
      if (e.code === 'Escape') {
        e.preventDefault();
        if (cur.activeOverlay) return closeOverlay();
        if (cur.dialogue) return showDialogue(null);
        if (cur.bossPhase === 0) {
          soundManager.playPaperRustle();
          openOverlay({ type: 'systemMenu' });
        }
        return;
      }
      if (cur.dialogue && (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        return showDialogue(null);
      }
      if (cur.dialogue || cur.bossPhase === 3) return;
      if (e.code === 'KeyQ') {
        if (
          (!cur.activeOverlay && (cur.currentZone !== 'zone_2_mahavira_hall' || cur.bossPhase > 0)) ||
          (cur.activeOverlay?.type === 'paperBride' && canUsePuzzleVision(cur.activeOverlay.puzzleId))
        ) {
          e.preventDefault();
          toggleSpiritVision();
        }
        return;
      }
      if (cur.activeOverlay) {
        if (OVERLAY_KEY_MAP[e.code] === cur.activeOverlay.type) {
          e.preventDefault();
          closeOverlay();
        }
        return;
      }
      if (e.code === 'KeyF' && cur.currentZone !== 'zone_2_mahavira_hall') {
        e.preventDefault();
        engineRef.current?.petCat();
        soundManager.playChime('paper');
        const now = Date.now();
        const ready = now - lastPetRef.current >= 25000;
        if (ready) {
          lastPetRef.current = now;
          dispatch({ type: 'ADJUST_SANITY', delta: 10 });
          dispatch({ type: 'ADJUST_YANG', delta: 8 });
        }
        const lost = WARMTH_MEMORIES.find((m) => m.zoneId === cur.currentZone && !cur.collectedWarmthIds.includes(m.id));
        const tip =
          cur.equipped.curio === 'equip_cat_spirit_bell' && lost
            ? `${lost.locationLabel} · ${lost.objectType}`
            : CAT_ACT_HINTS[cur.currentAct];
        return dispatch({ type: 'SET_TOAST', message: (ready ? '心智 +10　阳火 +8　' : '黑猫轻蹭你的手。') + tip });
      }
      if (e.code === 'KeyM' && cur.bossPhase === 0) openOverlay({ type: 'map' });
      if (e.code === 'KeyI') openOverlay({ type: 'inventory' });
      if (e.code === 'KeyC') openOverlay({ type: 'equipment' });
      if (e.code === 'KeyB') openOverlay({ type: 'codex', initialTab: 'warmth' });
      if (e.code === 'KeyT') {
        e.preventDefault();
        return toggleWeather();
      }
      if (e.code >= 'Digit1' && e.code <= 'Digit4') {
        e.preventDefault();
        const slotIdx = Number(e.code.slice(5)) - 1;
        const consId = cur.quickConsumableSlots[slotIdx];
        if (!consId) return dispatch({ type: 'SET_TOAST', message: `快捷栏 [${slotIdx + 1}] 为空，按 [I] 装入消耗品。` });
        if ((cur.consumables[consId] ?? 0) <= 0) {
          soundManager.playMechanismClick();
          return dispatch({ type: 'SET_TOAST', message: `快捷栏 [${slotIdx + 1}] 物品已用罄。` });
        }
        soundManager.playChime('unlock');
        dispatch({ type: 'USE_CONSUMABLE', consumableId: consId });
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [
    stateRef,
    engineRef,
    lastPetRef,
    closeOverlay,
    dispatch,
    openOverlay,
    showDialogue,
    toggleSpiritVision,
    toggleWeather,
    bossIntroOpen,
    setBossIntroOpen,
    cutOpen,
    setCutOpen,
    defeated,
  ]);
}
