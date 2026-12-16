import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { GameProvider, useGameStore } from './store/gameStore';
import { TownEngine } from './engine/TownEngine';
import { soundManager } from './engine/soundManager';
import { WalkPortal } from './data/worldMap';
import { HotspotDefinition, evaluateHotspotGate } from './data/questsAndGates';
import { NPC_BY_ID, computeNpcStage } from './data/npcs';
import { computeCharacterStats } from './data/itemsAndEquipment';
import { MahaviraBossVisualState } from './scenes/zoneMahaviraHall';
import { TitleScreen } from './components/ui/TitleScreen';
import { PrologueSequence } from './components/ui/PrologueSequence';
import { EndingOverlay } from './components/ui/EndingOverlay';
import { SystemMenuModal } from './components/ui/SystemMenuModal';
import { BronzeHud } from './components/ui/BronzeHud';
import { DialogueBox } from './components/ui/DialogueBox';
import { DialogueOverlay } from './components/ui/DialogueOverlay';
import { TownMapModal } from './components/ui/TownMapModal';
import { EncyclopediaModal } from './components/ui/EncyclopediaModal';
import { InventoryModal } from './components/ui/InventoryModal';
import { EquipmentModal } from './components/ui/EquipmentModal';
import { PrologueModal } from './components/ui/PrologueModal';
import { WarmthMemoryModal } from './components/ui/WarmthMemoryModal';
import { BloodSealCeremony } from './components/ui/BloodSealCeremony';
import { DebugOverlay } from './components/ui/DebugOverlay';
import { PaperBrideModal } from './components/paperBride/PaperBrideModal';
import { MahaviraBossController } from './components/boss/MahaviraBossController';

const GameViewport: React.FC = () => {
  const {
    state,
    dispatch,
    toggleSpiritVision,
    toggleWeather,
    teleportToZone,
    openOverlay,
    closeOverlay,
    showDialogue,
  } = useGameStore();

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<TownEngine | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const [nearbyHotspot, setNearbyHotspot] = useState<HotspotDefinition | null>(null);
  const [nearbyPortal, setNearbyPortal] = useState<WalkPortal | null>(null);
  const [catAlert, setCatAlert] = useState(false);
  const [lampBoostActive, setLampBoostActive] = useState(false);
  const [bossIntroOpen, setBossIntroOpen] = useState(false);

  const equippedStats = useMemo(() => computeCharacterStats(state.equipped), [state.equipped]);

  // Track temporary Lamp Oil 3D illumination buff expiration cleanly
  useEffect(() => {
    const remaining = state.lampBoostUntil - Date.now();
    if (remaining <= 0) {
      setLampBoostActive(false);
      return;
    }
    setLampBoostActive(true);
    const timer = window.setTimeout(() => setLampBoostActive(false), remaining);
    return () => window.clearTimeout(timer);
  }, [state.lampBoostUntil]);

  // Ring deep ancient temple bell whenever a Blood Seal Ceremony triggers
  useEffect(() => {
    if (state.ceremony) {
      soundManager.playTempleBell(true);
    }
  }, [state.ceremony]);

  // Close Boss Intro if player leaves Mahavira Hall
  useEffect(() => {
    if (state.currentZone !== 'zone_2_mahavira_hall') {
      setBossIntroOpen(false);
    }
  }, [state.currentZone]);

  const handleHotspotInteract = useCallback(
    (hotspot: HotspotDefinition) => {
      const current = stateRef.current;
      if (current.appScreen !== 'playing' || current.activeOverlay || current.dialogue || current.ceremony) {
        return;
      }

      const status = evaluateHotspotGate(hotspot, {
        currentAct: current.currentAct,
        inventoryIds: current.inventoryIds,
        schoolIronGateUnlocked: current.schoolIronGateUnlocked,
        templeCenserLit: current.templeCenserLit,
        bloodSeals: current.bloodSeals,
      });

      if (status === 'WARMTH_MEMORY' && hotspot.warmthMemoryId) {
        soundManager.playPaperRustle();
        dispatch({ type: 'COLLECT_WARMTH', memoryId: hotspot.warmthMemoryId });
        return;
      }

      if (status === 'NPC_DIALOGUE' && hotspot.npcId) {
        const npc = NPC_BY_ID[hotspot.npcId];
        if (npc) {
          soundManager.playPaperRustle();
          const stage = computeNpcStage(npc, {
            isSpiritVision: current.isSpiritVision,
            bloodSeals: current.bloodSeals,
            currentAct: current.currentAct,
          });
          openOverlay({ type: 'npcDialogue', npcId: npc.id, stage });
          return;
        }
      }

      if (status === 'MAHAVIRA_HALL_ENTER') {
        soundManager.playTempleBell(true);
        teleportToZone('zone_2_mahavira_hall', { x: 0, z: 4.8 });
        dispatch({
          type: 'SET_TOAST',
          message: '以【镇心佛钥】推开大雄宝殿巍峨殿门——靠近莲台供案按 [E] 直面极乐假佛！',
        });
        return;
      }

      if (status === 'BOSS_ALTAR_TRIGGER') {
        if (current.bossPhase === 0) {
          soundManager.playTempleBell(false);
          setBossIntroOpen(true);
        }
        return;
      }

      if (status === 'IRON_GATE_UNLOCK') {
        soundManager.playChime('unlock');
        if (!current.schoolIronGateUnlocked) {
          dispatch({ type: 'UNLOCK_SCHOOL_IRON_GATE' });
        }
        teleportToZone('zone_4_mystery_house', { x: 8.2, z: 1.4 });
        return;
      }

      if (status === 'SURFACE_LOCKED') {
        soundManager.playMechanismClick();
        const locked = hotspot.lockedDialogue;
        showDialogue({
          speaker: locked?.speaker ?? '林小盏',
          text: locked?.text ?? '此门紧闭，此刻尚无凭据贸然开启。',
          secondaryNote: locked?.catWarning,
          isCatWarning: true,
        });
        return;
      }

      if (status === 'UNLOCKED_INTERACTIVE' && hotspot.paperBridePuzzleId) {
        soundManager.playMechanismClick();
        openOverlay({
          type: 'paperBride',
          puzzleId: hotspot.paperBridePuzzleId,
          hotspotId: hotspot.id,
        });
        return;
      }

      soundManager.playPaperRustle();
      const dialog =
        current.isSpiritVision && hotspot.spiritDialogue
          ? hotspot.spiritDialogue
          : hotspot.surfaceDialogue;

      if (dialog) {
        showDialogue({
          speaker: dialog.speaker,
          text: dialog.text,
          isSpiritTruth: Boolean(current.isSpiritVision && hotspot.spiritDialogue),
        });
      }
    },
    [dispatch, openOverlay, showDialogue, teleportToZone]
  );

  const handlePortalTrigger = useCallback(
    (portal: WalkPortal) => {
      const current = stateRef.current;
      if (current.appScreen !== 'playing' || current.activeOverlay || current.dialogue || current.ceremony) {
        return;
      }

      if (current.bossPhase >= 1 && current.bossPhase <= 3) {
        soundManager.playMechanismClick();
        dispatch({
          type: 'SET_TOAST',
          message: '大雄宝殿殿门已被血封反锁，破执之前无法退离！',
        });
        return;
      }

      if (!portal.targetZone) {
        soundManager.playCatGrowl();
        showDialogue({
          speaker: '林小盏',
          text: portal.blockedMessage ?? '浓雾如墙般堵住了前路。',
          secondaryNote: '【黑猫预警】黑猫弓起身子低嘶一声，拒绝迈入浓雾。',
          isCatWarning: true,
        });
        return;
      }

      if (portal.requiresIronGate && !current.schoolIronGateUnlocked) {
        soundManager.playMechanismClick();
        showDialogue({
          speaker: '林小盏',
          text: '围墙铁门仍被粗铁链反锁，需先用【生锈铁钥匙】打开挂锁。',
          isCatWarning: true,
        });
        return;
      }

      soundManager.playPaperRustle();
      teleportToZone(portal.targetZone, portal.targetSpawn);
    },
    [dispatch, showDialogue, teleportToZone]
  );

  const handleConsumePendingSpawn = useCallback(() => {
    dispatch({ type: 'CLEAR_PENDING_SPAWN' });
  }, [dispatch]);

  const getPlayerPosition = useCallback(() => {
    return engineRef.current?.getPlayerPosition() ?? { x: 0, z: 4.8 };
  }, []);

  const syncBossToEngine = useCallback((visual: MahaviraBossVisualState) => {
    engineRef.current?.syncMahaviraBoss(visual);
  }, []);

  const isWorldPaused =
    state.appScreen !== 'playing' ||
    Boolean(state.activeOverlay || state.dialogue || state.ceremony || bossIntroOpen || state.bossPhase === 3);

  // Initialize Three.js TownEngine ONCE inside isolated canvas container
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const initial = stateRef.current;
    const initStats = computeCharacterStats(initial.equipped);
    const engine = new TownEngine(
      mountEl,
      {
        zoneId: initial.currentZone,
        pendingSpawn: initial.pendingSpawn,
        weather: initial.weather,
        isSpiritVision: initial.isSpiritVision,
        isPaused: initial.appScreen !== 'playing',
        currentAct: initial.currentAct,
        bloodSeals: initial.bloodSeals,
        templeStage: initial.templeStage,
        inventoryIds: initial.inventoryIds,
        schoolIronGateUnlocked: initial.schoolIronGateUnlocked,
        templeCenserLit: initial.templeCenserLit,
        oilLampRangeBonus: initStats.oilLampRangeBonus,
        lampBoostActive: initial.lampBoostUntil > Date.now(),
      },
      {
        onNearbyHotspotChange: (spot, alert) => {
          setNearbyHotspot(spot);
          setCatAlert(alert);
        },
        onNearbyPortalChange: (portal) => {
          setNearbyPortal(portal);
        },
        onTriggerInteract: (spot) => {
          handleHotspotInteract(spot);
        },
        onTriggerPortal: (portal) => {
          handlePortalTrigger(portal);
        },
        onConsumePendingSpawn: handleConsumePendingSpawn,
      }
    );

    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleHotspotInteract, handlePortalTrigger, handleConsumePendingSpawn]);

  // Sync React game state into the Three.js engine without tearing down the canvas
  useEffect(() => {
    engineRef.current?.syncSnapshot({
      zoneId: state.currentZone,
      pendingSpawn: state.pendingSpawn,
      weather: state.weather,
      isSpiritVision: state.isSpiritVision,
      isPaused: isWorldPaused,
      currentAct: state.currentAct,
      bloodSeals: state.bloodSeals,
      templeStage: state.templeStage,
      inventoryIds: state.inventoryIds,
      schoolIronGateUnlocked: state.schoolIronGateUnlocked,
      templeCenserLit: state.templeCenserLit,
      oilLampRangeBonus: equippedStats.oilLampRangeBonus,
      lampBoostActive,
    });
  }, [
    state.currentZone,
    state.pendingSpawn,
    state.weather,
    state.isSpiritVision,
    isWorldPaused,
    state.currentAct,
    state.bloodSeals,
    state.templeStage,
    state.inventoryIds,
    state.schoolIronGateUnlocked,
    state.templeCenserLit,
    equippedStats.oilLampRangeBonus,
    lampBoostActive,
  ]);

  // Live update open NPC dialogue stage if user toggles [Q] Spirit Vision mid-conversation!
  useEffect(() => {
    if (state.activeOverlay?.type !== 'npcDialogue') return;
    const npc = NPC_BY_ID[state.activeOverlay.npcId];
    if (!npc) return;
    const nextStage = computeNpcStage(npc, {
      isSpiritVision: state.isSpiritVision,
      bloodSeals: state.bloodSeals,
      currentAct: state.currentAct,
    });
    if (nextStage !== state.activeOverlay.stage) {
      openOverlay({ type: 'npcDialogue', npcId: npc.id, stage: nextStage });
    }
  }, [state.isSpiritVision, state.bloodSeals, state.currentAct, state.activeOverlay, openOverlay]);

  // Sync master volume & mute state to folklore soundManager
  useEffect(() => {
    soundManager.setVolume(state.masterVolume);
    soundManager.setMuted(state.isMuted);
  }, [state.masterVolume, state.isMuted]);

  // Global keyboard shortcuts (F9, Q, M, I, C, B, T, ESC, 1-4 consumables)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const cur = stateRef.current;

      // Allow closing Encyclopedia from Title Screen with ESC / B
      if (cur.appScreen === 'title') {
        if (cur.activeOverlay && (e.code === 'Escape' || e.code === 'KeyB')) {
          e.preventDefault();
          closeOverlay();
        }
        return;
      }

      if (cur.appScreen !== 'playing') return;

      // Hidden developer debug drawer hotkey [F9]
      if (e.code === 'F9') {
        e.preventDefault();
        dispatch({ type: 'TOGGLE_DEBUG_PANEL' });
        return;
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
        if (cur.activeOverlay) {
          closeOverlay();
          return;
        }
        if (cur.dialogue) {
          showDialogue(null);
          return;
        }
        if (cur.bossPhase !== 3) {
          soundManager.playPaperRustle();
          openOverlay({ type: 'systemMenu' });
        }
        return;
      }

      if (cur.dialogue && (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        showDialogue(null);
        return;
      }

      // Allow [Q] live Spirit Vision toggling in world, Paper Bride close-ups, AND NPC dialogues!
      if (e.code === 'KeyQ') {
        if (
          !cur.activeOverlay ||
          cur.activeOverlay.type === 'paperBride' ||
          cur.activeOverlay.type === 'npcDialogue'
        ) {
          e.preventDefault();
          toggleSpiritVision();
          return;
        }
      }

      const inFocusModal =
        cur.activeOverlay?.type === 'paperBride' ||
        cur.activeOverlay?.type === 'npcDialogue' ||
        cur.activeOverlay?.type === 'systemMenu' ||
        cur.bossPhase === 3;

      if (!inFocusModal) {
        if (e.code === 'KeyM' && cur.bossPhase === 0) {
          e.preventDefault();
          if (cur.activeOverlay?.type === 'map') closeOverlay();
          else {
            soundManager.playPaperRustle();
            openOverlay({ type: 'map' });
          }
          return;
        }
        if (e.code === 'KeyI') {
          e.preventDefault();
          if (cur.activeOverlay?.type === 'inventory') closeOverlay();
          else {
            soundManager.playPaperRustle();
            openOverlay({ type: 'inventory' });
          }
          return;
        }
        if (e.code === 'KeyC') {
          e.preventDefault();
          if (cur.activeOverlay?.type === 'equipment') closeOverlay();
          else {
            soundManager.playPaperRustle();
            openOverlay({ type: 'equipment' });
          }
          return;
        }
        if (e.code === 'KeyB') {
          e.preventDefault();
          if (cur.activeOverlay?.type === 'codex') closeOverlay();
          else {
            soundManager.playPaperRustle();
            openOverlay({ type: 'codex', initialTab: 'warmth' });
          }
          return;
        }
      }

      if (cur.activeOverlay) return;

      if (e.code === 'KeyT') {
        e.preventDefault();
        toggleWeather();
        return;
      }

      // Keys 1-4: Instantly use equipped quickbar consumables during exploration & Boss Battle!
      if (e.code >= 'Digit1' && e.code <= 'Digit4') {
        e.preventDefault();
        const slotIdx = Number(e.code.replace('Digit', '')) - 1;
        const consId = cur.quickConsumableSlots[slotIdx];
        if (!consId) {
          dispatch({ type: 'SET_TOAST', message: `快捷栏 [${slotIdx + 1}] 为空，按 [I] 装入消耗品。` });
          return;
        }
        if ((cur.consumables[consId] ?? 0) <= 0) {
          soundManager.playMechanismClick();
          dispatch({ type: 'SET_TOAST', message: `快捷栏 [${slotIdx + 1}] 物品已用罄。` });
          return;
        }
        soundManager.playChime('unlock');
        dispatch({ type: 'USE_CONSUMABLE', consumableId: consId });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeOverlay, dispatch, openOverlay, showDialogue, toggleSpiritVision, toggleWeather]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0e0b09]">
      {/* Dedicated isolated WebGL canvas mount — never re-created by HUD/screen updates */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 w-full h-full z-0"
        aria-label="明灯传·极乐之梦 3D 立体场景视口"
      />

      {/* Top-Level Screens: Title Screen / 4-Act Prologue / Multi-Endings */}
      {state.appScreen === 'title' && <TitleScreen />}
      {state.appScreen === 'prologue' && <PrologueSequence />}
      {state.appScreen === 'ending' && <EndingOverlay />}

      {/* Active Gameplay HUD & 3D Boss Controller */}
      {state.appScreen === 'playing' && (
        <>
          <BronzeHud
            nearbyHotspot={nearbyHotspot}
            nearbyPortal={nearbyPortal}
            catAlert={catAlert}
            onInteract={() => engineRef.current?.triggerInteractionFromUI()}
          />

          <MahaviraBossController
            getPlayerPosition={getPlayerPosition}
            syncBossToEngine={syncBossToEngine}
            introOpen={bossIntroOpen}
            onCloseIntro={() => setBossIntroOpen(false)}
          />

          <DialogueBox />

          {state.activeOverlay?.type === 'npcDialogue' && (
            <DialogueOverlay
              npcId={state.activeOverlay.npcId}
              stage={state.activeOverlay.stage}
            />
          )}

          {state.activeOverlay?.type === 'map' && <TownMapModal />}
          {state.activeOverlay?.type === 'inventory' && <InventoryModal />}
          {state.activeOverlay?.type === 'equipment' && <EquipmentModal />}
          {state.activeOverlay?.type === 'prologue' && <PrologueModal />}
          {state.activeOverlay?.type === 'systemMenu' && <SystemMenuModal />}
          {state.activeOverlay?.type === 'warmth' && (
            <WarmthMemoryModal memoryId={state.activeOverlay.memoryId} />
          )}
          {state.activeOverlay?.type === 'paperBride' && (
            <PaperBrideModal puzzleId={state.activeOverlay.puzzleId} />
          )}

          <BloodSealCeremony />
          <DebugOverlay />
        </>
      )}

      {/* Permanent Cross-Playthrough Encyclopedia (accessible from BOTH Title Screen & Playing!) */}
      {state.activeOverlay?.type === 'codex' && (
        <EncyclopediaModal initialTab={state.activeOverlay.initialTab} />
      )}
    </main>
  );
};

export default function App() {
  return (
    <GameProvider>
      <GameViewport />
    </GameProvider>
  );
}
