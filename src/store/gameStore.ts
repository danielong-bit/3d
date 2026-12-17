import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { ZoneId } from '../data/worldMap';
import { computeCharacterStats } from '../data/itemsAndEquipment';
import { loadGlobalMeta } from './saveManager';
import {
  ActiveOverlay, AppScreen, BloodSealCeremonyState, BossPhase, DialogueState, EncyclopediaTab,
  GameAction, GameState, INITIAL_GAME_STATE, WeatherMode, createFreshRunState,
  hydrateFromProgressSave, persistRunSnapshot, syncMeta,
} from './gameStore.data';
import { gameReducer } from './gameReducer';

export type {
  ActiveOverlay, AppScreen, BloodSealCeremonyState, BossPhase, DialogueState,
  EncyclopediaTab, GameAction, GameState, WeatherMode,
};
export { INITIAL_GAME_STATE, createFreshRunState, gameReducer, hydrateFromProgressSave };

interface GameContextValue {
  state: GameState; dispatch: React.Dispatch<GameAction>;
  toggleSpiritVision: (force?: boolean) => void; toggleWeather: () => void;
  teleportToZone: (zoneId: ZoneId, spawn?: { x: number; z: number }) => void;
  openOverlay: (overlay: ActiveOverlay) => void; closeOverlay: () => void;
  showDialogue: (dialogue: DialogueState | null) => void;
}
const GameContext = createContext<GameContextValue | null>(null);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(gameReducer, undefined, () => hydrateFromProgressSave(loadGlobalMeta(), 'title'));
  const live = React.useRef(state);
  live.current = state;

  useEffect(() => {
    const save = () => live.current.appScreen !== 'playing' || !!persistRunSnapshot(live.current);
    const off = (window as Window & { mingdengDesktop?: { onBeforeClose: (fn: () => boolean) => () => void } }).mingdengDesktop?.onBeforeClose(save);
    window.addEventListener('pagehide', save);
    return () => { off?.(); window.removeEventListener('pagehide', save); };
  }, []);

  useEffect(() => {
    if (state.appScreen !== 'playing') return;
    window.dispatchEvent(new CustomEvent('lingfo:saved', { detail: persistRunSnapshot(state) }));
    syncMeta(state);
  }, [
    state.appScreen, state.currentAct, state.bloodSeals, state.templeStage, state.weather,
    state.inventoryIds, state.consumables, state.quickConsumableSlots, state.coins, state.hellNotes,
    state.ownedEquipmentIds, state.equipped, state.seenNpcStages, state.claimedChoiceKeys,
    state.collectedWarmthIds, state.discoveredZones, state.currentZone,
    state.schoolIronGateUnlocked, state.templeCenserLit, state.solvedPuzzles, state.bossDefeated,
  ]);

  useEffect(() => {
    if (!state.toast) return;
    const t = window.setTimeout(() => dispatch({ type: 'SET_TOAST', message: null }), 3600);
    return () => window.clearTimeout(t);
  }, [state.toast]);

  useEffect(() => {
    if (state.appScreen !== 'playing') return;
    const iv = window.setInterval(() => {
      const s = live.current;
      if (s.debugPanelOpen || s.dialogue || s.hp <= 0 || s.ceremony || (s.activeOverlay && s.activeOverlay.type !== 'paperBride')) return;
      const stats = computeCharacterStats(s.equipped);
      if (s.bossPhase === 2) { dispatch({ type: 'ADJUST_YANG', delta: -1.65 * stats.yangDrainMultiplier }); return; }
      if (s.isSpiritVision) dispatch({ type: 'ADJUST_YANG', delta: -1.4 * (s.weather === 'rain' ? 1.15 : 1) * stats.yangDrainMultiplier });
      else if (s.yang < s.maxYang && s.bossPhase === 0) dispatch({ type: 'ADJUST_YANG', delta: 1.3 });
    }, 450);
    return () => window.clearInterval(iv);
  }, [state.appScreen]);

  const toggleSpiritVision = useCallback((force?: boolean) => dispatch({ type: 'TOGGLE_SPIRIT_VISION', force }), []);
  const toggleWeather = useCallback(() => dispatch({ type: 'TOGGLE_WEATHER' }), []);
  const teleportToZone = useCallback((zoneId: ZoneId, spawn?: { x: number; z: number }) => dispatch({ type: 'TELEPORT_ZONE', zoneId, spawn }), []);
  const openOverlay = useCallback((overlay: ActiveOverlay) => dispatch({ type: 'SET_OVERLAY', overlay }), []);
  const closeOverlay = useCallback(() => dispatch({ type: 'SET_OVERLAY', overlay: null }), []);
  const showDialogue = useCallback((dialogue: DialogueState | null) => dispatch({ type: 'SHOW_DIALOGUE', dialogue }), []);

  return React.createElement(GameContext.Provider, { value: { state, dispatch, toggleSpiritVision, toggleWeather, teleportToZone, openOverlay, closeOverlay, showDialogue } }, children);
};

export function useGameStore() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGameStore must be used inside GameProvider');
  return ctx;
}
