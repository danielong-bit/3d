import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GameProvider, useGameStore } from './store/gameStore';
import { TownEngine } from './engine/TownEngine';
import { audioSynth } from './engine/audioSynth';
import { WalkPortal } from './data/worldMap';
import { HotspotDefinition, evaluateHotspotGate } from './data/questsAndGates';
import { BronzeHud } from './components/ui/BronzeHud';
import { DialogueBox } from './components/ui/DialogueBox';
import { TownMapModal } from './components/ui/TownMapModal';
import { CodexModal } from './components/ui/CodexModal';
import { PrologueModal } from './components/ui/PrologueModal';
import { WarmthMemoryModal } from './components/ui/WarmthMemoryModal';
import { BloodSealCeremony } from './components/ui/BloodSealCeremony';
import { DebugOverlay } from './components/ui/DebugOverlay';
import { PaperBrideModal } from './components/paperBride/PaperBrideModal';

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

  const handleHotspotInteract = useCallback(
    (hotspot: HotspotDefinition) => {
      const current = stateRef.current;
      if (current.activeOverlay || current.dialogue || current.ceremony) return;

      const status = evaluateHotspotGate(hotspot, {
        currentAct: current.currentAct,
        inventoryIds: current.inventoryIds,
        schoolIronGateUnlocked: current.schoolIronGateUnlocked,
        templeCenserLit: current.templeCenserLit,
      });

      if (status === 'WARMTH_MEMORY' && hotspot.warmthMemoryId) {
        audioSynth.playChime('paper');
        dispatch({ type: 'COLLECT_WARMTH', memoryId: hotspot.warmthMemoryId });
        return;
      }

      if (status === 'IRON_GATE_UNLOCK') {
        audioSynth.playChime('unlock');
        if (!current.schoolIronGateUnlocked) {
          dispatch({ type: 'UNLOCK_SCHOOL_IRON_GATE' });
        }
        teleportToZone('zone_4_mystery_house', { x: 8.2, z: 1.4 });
        return;
      }

      if (status === 'SURFACE_LOCKED') {
        audioSynth.playChime('locked');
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
        audioSynth.playChime('paper');
        openOverlay({
          type: 'paperBride',
          puzzleId: hotspot.paperBridePuzzleId,
          hotspotId: hotspot.id,
        });
        return;
      }

      // Surface vs Spirit Vision NPC / folklore inspect dialogue
      audioSynth.playChime('paper');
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
      if (current.activeOverlay || current.dialogue || current.ceremony) return;

      if (!portal.targetZone) {
        audioSynth.playChime('locked');
        showDialogue({
          speaker: '林小盏',
          text: portal.blockedMessage ?? '浓雾如墙般堵住了前路。',
          secondaryNote: '【黑猫预警】黑猫弓起身子低嘶一声，拒绝迈入浓雾。',
          isCatWarning: true,
        });
        return;
      }

      if (portal.requiresIronGate && !current.schoolIronGateUnlocked) {
        audioSynth.playChime('locked');
        showDialogue({
          speaker: '林小盏',
          text: '围墙铁门仍被粗铁链反锁，需先用【生锈铁钥匙】打开挂锁。',
          isCatWarning: true,
        });
        return;
      }

      audioSynth.playChime('paper');
      teleportToZone(portal.targetZone, portal.targetSpawn);
    },
    [showDialogue, teleportToZone]
  );

  const handleConsumePendingSpawn = useCallback(() => {
    dispatch({ type: 'CLEAR_PENDING_SPAWN' });
  }, [dispatch]);

  // Initialize Three.js TownEngine ONCE inside isolated canvas container
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const initial = stateRef.current;
    const engine = new TownEngine(
      mountEl,
      {
        zoneId: initial.currentZone,
        pendingSpawn: initial.pendingSpawn,
        weather: initial.weather,
        isSpiritVision: initial.isSpiritVision,
        isPaused: Boolean(initial.activeOverlay || initial.dialogue || initial.ceremony),
        currentAct: initial.currentAct,
        templeStage: initial.templeStage,
        inventoryIds: initial.inventoryIds,
        schoolIronGateUnlocked: initial.schoolIronGateUnlocked,
        templeCenserLit: initial.templeCenserLit,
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
      isPaused: Boolean(state.activeOverlay || state.dialogue || state.ceremony),
      currentAct: state.currentAct,
      templeStage: state.templeStage,
      inventoryIds: state.inventoryIds,
      schoolIronGateUnlocked: state.schoolIronGateUnlocked,
      templeCenserLit: state.templeCenserLit,
    });
  }, [
    state.currentZone,
    state.pendingSpawn,
    state.weather,
    state.isSpiritVision,
    state.activeOverlay,
    state.dialogue,
    state.ceremony,
    state.currentAct,
    state.templeStage,
    state.inventoryIds,
    state.schoolIronGateUnlocked,
    state.templeCenserLit,
  ]);

  // Sync audio mute state
  useEffect(() => {
    audioSynth.setMuted(state.isMuted);
  }, [state.isMuted]);

  // Global keyboard shortcuts (F9, Q, M, T, ESC, 0-4, and E/Space to dismiss dialogue)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const cur = stateRef.current;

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
        if (cur.activeOverlay) {
          e.preventDefault();
          closeOverlay();
          return;
        }
        if (cur.dialogue) {
          e.preventDefault();
          showDialogue(null);
          return;
        }
      }

      if (cur.dialogue && (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        showDialogue(null);
        return;
      }

      // Allow [Q] live Spirit Vision toggling even inside Paper Bride close-ups
      if (e.code === 'KeyQ') {
        if (!cur.activeOverlay || cur.activeOverlay.type === 'paperBride') {
          e.preventDefault();
          toggleSpiritVision();
          return;
        }
      }

      if (e.code === 'KeyM') {
        e.preventDefault();
        if (cur.activeOverlay?.type === 'map') {
          closeOverlay();
        } else if (!cur.activeOverlay || cur.activeOverlay.type !== 'paperBride') {
          audioSynth.playChime('paper');
          openOverlay({ type: 'map' });
        }
        return;
      }

      if (cur.activeOverlay) return;

      if (e.code === 'KeyT') {
        e.preventDefault();
        toggleWeather();
        return;
      }

      if (e.code >= 'Digit0' && e.code <= 'Digit4') {
        const idx = Number(e.code.replace('Digit', ''));
        dispatch({ type: 'SELECT_SLOT', index: idx });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeOverlay, dispatch, openOverlay, showDialogue, toggleSpiritVision, toggleWeather]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0e0b09]">
      {/* Dedicated isolated WebGL canvas mount — never re-created by HUD updates */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 w-full h-full z-0"
        aria-label="明灯传·极乐之梦 3D 立体场景视口"
      />

      {/* Minimalist Antique Bronze & Dark-Wood Carved HUD */}
      <BronzeHud
        nearbyHotspot={nearbyHotspot}
        nearbyPortal={nearbyPortal}
        catAlert={catAlert}
        onInteract={() => engineRef.current?.triggerInteractionFromUI()}
      />

      {/* Surface / Locked / Spirit Vision Dialogue Strip */}
      <DialogueBox />

      {/* Full-Screen High-Definition 2D Overlays */}
      {state.activeOverlay?.type === 'map' && <TownMapModal />}
      {state.activeOverlay?.type === 'codex' && <CodexModal />}
      {state.activeOverlay?.type === 'prologue' && <PrologueModal />}
      {state.activeOverlay?.type === 'warmth' && (
        <WarmthMemoryModal memoryId={state.activeOverlay.memoryId} />
      )}
      {state.activeOverlay?.type === 'paperBride' && (
        <PaperBrideModal puzzleId={state.activeOverlay.puzzleId} />
      )}

      {/* Blood Seal Ritual Ceremony Modal */}
      <BloodSealCeremony />

      {/* Hidden F9 Developer Debug Drawer */}
      <DebugOverlay />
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
