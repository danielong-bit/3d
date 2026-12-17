import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { HotspotDefinition } from './data/questsAndGates';
import { GameProvider, useGameStore } from './store/gameStore';
import { TownEngine } from './engine/TownEngine';
import { soundManager } from './engine/soundManager';
import { WalkPortal } from './data/worldMap';
import { ZONE_WORLD_ANCHORS, OutdoorZoneId } from './data/openWorld.data';
import { NPC_BY_ID, computeNpcStage } from './data/npcs';
import { computeCharacterStats } from './data/itemsAndEquipment';
import { MahaviraBossVisualState } from './scenes/zoneMahaviraHall';
import { TitleScreen, Rain } from './components/ui/TitleScreen';
import { PrologueSequence } from './components/ui/PrologueSequence';
import { EndingOverlay } from './components/ui/EndingOverlay';
import { BronzeHud } from './components/ui/BronzeHud';
import { EncyclopediaModal } from './components/ui/EncyclopediaModal';
import { MahaviraBossController } from './components/boss/MahaviraBossController';
import { ZONE_ECHOES, buildEngineSnapshot, loadAppPrefs } from './app/app.constants';
import { useGameHotkeys } from './app/useGameHotkeys';
import { useWorldInteraction } from './app/useWorldInteraction';
import { AppOverlays } from './app/AppOverlays';

const GameViewport: React.FC = () => {
  const { state, dispatch, toggleSpiritVision, toggleWeather, teleportToZone, openOverlay, closeOverlay, showDialogue } = useGameStore();
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<TownEngine | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const lastPetRef = useRef(0);
  const bannerTimerRef = useRef(0);

  const [nearbyHotspot, setNearbyHotspot] = useState<HotspotDefinition | null>(null);
  const [nearbyPortal, setNearbyPortal] = useState<WalkPortal | null>(null);
  const [zoneBanner, setZoneBanner] = useState<{ title: string; sub: string } | null>(null);
  const [echo, setEcho] = useState('');
  const [catAlert, setCatAlert] = useState(false);
  const [lampBoostActive, setLampBoostActive] = useState(false);
  const [bossIntroOpen, setBossIntroOpen] = useState(false);
  const [cutOpen, setCutOpen] = useState(false);
  const [prefs, settings] = useState(loadAppPrefs);

  const equippedStats = useMemo(() => computeCharacterStats(state.equipped), [state.equipped]);
  const defeated = state.bossPhase > 0 && state.hp <= 0;
  const isWorldPaused =
    state.debugPanelOpen || defeated || cutOpen || state.appScreen !== 'playing' ||
    Boolean(state.activeOverlay || state.dialogue || state.ceremony || bossIntroOpen || state.bossPhase === 3);

  useEffect(() => {
    setEcho('');
    if (state.appScreen !== 'playing' || state.activeOverlay || state.dialogue || state.debugPanelOpen || state.ceremony) return;
    const lines = ZONE_ECHOES[state.currentZone];
    if (!lines) return;
    let fade = 0;
    const timer = window.setTimeout(() => {
      setEcho(lines[state.isSpiritVision ? 1 : 0]);
      if (state.isSpiritVision) soundManager.playPaperRustle();
      else soundManager.playChime('paper');
      fade = window.setTimeout(() => setEcho(''), 3400);
    }, state.isSpiritVision ? 950 : 5900);
    return () => { clearTimeout(timer); clearTimeout(fade); };
  }, [state.currentZone, state.appScreen, state.isSpiritVision, state.activeOverlay, state.dialogue, state.debugPanelOpen, state.ceremony]);

  useEffect(() => {
    const remaining = state.lampBoostUntil - Date.now();
    if (remaining <= 0) { setLampBoostActive(false); return; }
    setLampBoostActive(true);
    const timer = window.setTimeout(() => setLampBoostActive(false), remaining);
    return () => window.clearTimeout(timer);
  }, [state.lampBoostUntil]);

  useEffect(() => { if (state.ceremony) soundManager.playTempleBell(true); }, [state.ceremony]);
  useEffect(() => { if (state.currentZone !== 'zone_2_mahavira_hall') setBossIntroOpen(false); }, [state.currentZone]);

  const { handleHotspotInteract, handlePortalTrigger } = useWorldInteraction({
    stateRef, engineRef, dispatch, openOverlay, showDialogue, teleportToZone, setBossIntroOpen,
  });

  const handleZoneEntered = useCallback((zoneId: OutdoorZoneId) => {
    dispatch({ type: 'ENTER_SEAMLESS_ZONE', zoneId });
    const meta = ZONE_WORLD_ANCHORS[zoneId];
    if (meta) {
      setZoneBanner({ title: meta.bannerTitle, sub: meta.bannerSub });
      window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = window.setTimeout(() => setZoneBanner(null), 2600);
    }
  }, [dispatch]);

  const handleConsumePendingSpawn = useCallback(() => dispatch({ type: 'CLEAR_PENDING_SPAWN' }), [dispatch]);
  const getPlayerPosition = useCallback(() => engineRef.current?.getPlayerPosition() ?? { x: 0, z: 4.8 }, []);
  const syncBossToEngine = useCallback((visual: MahaviraBossVisualState) => engineRef.current?.syncMahaviraBoss(visual), []);

  const callbacksRef = useRef({
    onTriggerInteract: handleHotspotInteract,
    onTriggerPortal: handlePortalTrigger,
    onConsumePendingSpawn: handleConsumePendingSpawn,
    onZoneEntered: handleZoneEntered,
  });
  callbacksRef.current = {
    onTriggerInteract: handleHotspotInteract,
    onTriggerPortal: handlePortalTrigger,
    onConsumePendingSpawn: handleConsumePendingSpawn,
    onZoneEntered: handleZoneEntered,
  };

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;
    const init = stateRef.current;
    const engine = new TownEngine(
      mountEl,
      buildEngineSnapshot(init, init.appScreen !== 'playing', computeCharacterStats(init.equipped).oilLampRangeBonus, init.lampBoostUntil > Date.now()),
      {
        onNearbyHotspotChange: (spot, alert) => { setNearbyHotspot(spot); setCatAlert(alert); },
        onNearbyPortalChange: setNearbyPortal,
        onTriggerInteract: (h) => callbacksRef.current.onTriggerInteract(h),
        onTriggerPortal: (p) => callbacksRef.current.onTriggerPortal(p),
        onConsumePendingSpawn: () => callbacksRef.current.onConsumePendingSpawn(),
        onZoneEntered: (z) => callbacksRef.current.onZoneEntered(z),
      }
    );
    engineRef.current = engine;
    return () => { window.clearTimeout(bannerTimerRef.current); engine.dispose(); engineRef.current = null; };
  }, []);

  useEffect(() => {
    engineRef.current?.syncSnapshot(buildEngineSnapshot(state, isWorldPaused, equippedStats.oilLampRangeBonus, lampBoostActive));
  }, [
    state.currentZone, state.pendingSpawn, state.weather, state.isSpiritVision, isWorldPaused,
    state.currentAct, state.bloodSeals, state.templeStage, state.inventoryIds, state.schoolIronGateUnlocked,
    state.solvedPuzzles, state.collectedWarmthIds, state.seenNpcStages, state.claimedChoiceKeys, state.equipped,
    state.templeCenserLit, state.showColliders, equippedStats.oilLampRangeBonus, lampBoostActive,
  ]);

  useEffect(() => {
    soundManager.configure(prefs.fx, prefs.rain);
    engineRef.current?.setQuality(prefs.high ? 'high' : 'low');
    try { localStorage.setItem('lingfo.options', JSON.stringify(prefs)); } catch {}
  }, [prefs]);

  useEffect(() => {
    if (state.appScreen === 'playing') soundManager.setRainAmbience(state.weather === 'rain');
    else { lastPetRef.current = 0; setCutOpen(false); setBossIntroOpen(false); }
  }, [state.appScreen, state.weather]);

  useEffect(() => {
    if (state.activeOverlay?.type !== 'npcDialogue') return;
    const npc = NPC_BY_ID[state.activeOverlay.npcId];
    if (!npc) return;
    const nextStage = computeNpcStage(npc, state);
    if (nextStage !== state.activeOverlay.stage) openOverlay({ type: 'npcDialogue', npcId: npc.id, stage: nextStage });
  }, [state.isSpiritVision, state.bloodSeals, state.currentAct, state.activeOverlay, openOverlay]);

  useEffect(() => {
    soundManager.setVolume(state.masterVolume);
    soundManager.setMuted(state.isMuted);
  }, [state.masterVolume, state.isMuted]);

  useGameHotkeys({
    stateRef, engineRef, lastPetRef, dispatch, openOverlay, closeOverlay, showDialogue,
    toggleSpiritVision, toggleWeather, bossIntroOpen, setBossIntroOpen, cutOpen, setCutOpen, defeated,
  });

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0e0b09]">
      <div ref={canvasMountRef} className="fixed inset-0 w-full h-full z-0" aria-label="明灯传·极乐之梦 360° 无缝 3D 开放小镇视口" />
      {state.appScreen === 'title' && <TitleScreen />}
      {state.appScreen === 'prologue' && <PrologueSequence />}
      {state.appScreen === 'ending' && <EndingOverlay />}

      {state.appScreen === 'playing' && (
        <>
          <div className="arrival" />
          {zoneBanner && !state.activeOverlay && !state.dialogue && (
            <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 pointer-events-none px-7 py-2.5 bg-[#150f0be0] border-y border-[#d6b174]/60 text-center transition-opacity duration-500">
              <div className="text-[22px] font-bold tracking-[0.35em] text-[#f5e3be]" style={{ fontFamily: 'KaiTi, serif' }}>{zoneBanner.title}</div>
              <div className="text-[11px] tracking-[0.22em] text-[#bfa783] mt-0.5">{zoneBanner.sub}</div>
            </div>
          )}
          {echo && <p className="echo">{echo}</p>}
          <div className="fixed inset-0 pointer-events-none z-10" style={{ background: prefs.high ? 'radial-gradient(ellipse at 50% 57%,transparent 34%,#04102233 68%,#030508a6 110%)' : 'none' }}>
            {state.weather === 'rain' && prefs.high && <Rain />}
          </div>
          <BronzeHud nearbyHotspot={nearbyHotspot} nearbyPortal={nearbyPortal} catAlert={catAlert} onInteract={() => engineRef.current?.triggerInteractionFromUI()} />

          {defeated ? (
            <div className="cinema-dialog">
              <div className="bronze-panel">
                <h2 style={{ fontSize: 32, letterSpacing: 8 }}>命火暂熄</h2>
                <p className="mt-4">退至大殿门前，保留随身物品与探查进度。</p>
                <button autoFocus onClick={() => {
                  dispatch({ type: 'SET_BOSS_PHASE', phase: 0 });
                  dispatch({ type: 'ADJUST_HP', delta: state.maxHp });
                  dispatch({ type: 'ADJUST_YANG', delta: state.maxYang });
                  dispatch({ type: 'ADJUST_SANITY', delta: state.maxSanity });
                  toggleSpiritVision(false); teleportToZone('zone_2_temple');
                }}>重整旗鼓</button>
                <button onClick={() => dispatch({ type: 'RETURN_TO_TITLE' })}>返回标题</button>
              </div>
            </div>
          ) : (
            <MahaviraBossController
              key={state.currentZone} paperCutOpen={cutOpen} setPaperCutOpen={setCutOpen}
              getPlayerPosition={getPlayerPosition} syncBossToEngine={syncBossToEngine}
              introOpen={bossIntroOpen} onCloseIntro={() => setBossIntroOpen(false)}
            />
          )}

          <AppOverlays activeOverlay={state.activeOverlay} prefs={prefs} settings={settings} engine={engineRef.current} />
        </>
      )}

      {state.activeOverlay?.type === 'codex' && <EncyclopediaModal initialTab={state.activeOverlay.initialTab} />}
    </main>
  );
};

export default function App() {
  return <GameProvider><GameViewport /></GameProvider>;
}
