import React, { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { computeCharacterStats } from '../../data/itemsAndEquipment';
import { soundManager } from '../../engine/soundManager';
import { MAHAVIRA_ANCHOR_POSITIONS, MAHAVIRA_EFFIGY_POSITIONS } from '../../scenes/zoneMahaviraHall';
import { MahaviraBossControllerProps } from './mahaviraBoss.data';
import { BossDebateModal, BossIntroModal, BossPaperCutModal } from './MahaviraBossOverlays';

export const MahaviraBossController: React.FC<MahaviraBossControllerProps> = ({
  getPlayerPosition, paperCutOpen, setPaperCutOpen, syncBossToEngine, introOpen, onCloseIntro,
}) => {
  const { state, dispatch, toggleSpiritVision } = useGameStore();
  const stateRef = useRef(state);
  stateRef.current = state;

  const [introStep, setIntroStep] = useState<'chant' | 'awakened'>('chant');
  const [sealedAnchors, setSealedAnchors] = useState([false, false, false]);
  const [trueEffigyIndex] = useState(() => Math.floor(Math.random() * 3));
  const [inspectedEffigies, setInspectedEffigies] = useState([false, false, false]);
  const [cutThreads, setCutThreads] = useState([false, false, false]);
  const [debateRound, setDebateRound] = useState<0 | 1 | 2>(0);
  const [goldenEvocationActive, setGoldenEvocationActive] = useState(false);
  const [nearAnchorIdx, setNearAnchorIdx] = useState<number | null>(null);
  const [nearEffigyIdx, setNearEffigyIdx] = useState<number | null>(null);
  const [shockwaveWarning, setShockwaveWarning] = useState(false);
  const shockRef = useRef({ active: false, x: 0, z: 2.2, progress: 0, radius: 2.45, cooldown: 1.6 });

  useEffect(() => {
    const active = state.currentZone === 'zone_2_mahavira_hall';
    soundManager.setBossAmbience(active);
    return () => soundManager.setBossAmbience(false);
  }, [state.currentZone]);

  useEffect(() => {
    if (state.currentZone === 'zone_2_mahavira_hall' && state.bossPhase >= 1 && state.bossPhase <= 3 && (state.yang <= 0 || state.sanity <= 0)) {
      soundManager.playTempleBell(false);
      dispatch({ type: 'TRIGGER_ENDING', endingId: 'bad_bliss' });
    }
  }, [state.currentZone, state.bossPhase, state.yang, state.sanity, dispatch]);

  useEffect(() => {
    if (state.currentZone !== 'zone_2_mahavira_hall') return;
    const timer = window.setInterval(() => {
      const cur = stateRef.current;
      if (cur.debugPanelOpen || cur.dialogue || cur.hp <= 0) return;
      const pos = getPlayerPosition();
      const sw = shockRef.current;

      if (cur.bossPhase === 1 && !cur.activeOverlay) {
        if (!sw.active) {
          sw.cooldown -= 0.08;
          if (sw.cooldown <= 0) {
            sw.active = true; sw.x = pos.x; sw.z = Math.max(-0.8, Math.min(5.2, pos.z)); sw.progress = 0; sw.radius = 2.45;
            setShockwaveWarning(true); soundManager.playCatGrowl();
          }
        } else {
          sw.progress += 0.038;
          if (sw.progress >= 1) {
            sw.active = false; sw.cooldown = 2.1; setShockwaveWarning(false); soundManager.playBossShockwave();
            if (Math.hypot(pos.x - sw.x, pos.z - sw.z) <= sw.radius) {
              const stats = computeCharacterStats(cur.equipped);
              const hasRuler = cur.equipped.hand === 'equip_bronze_ruler' || stats.eldritchResistBonus >= 0.3;
              const scale = Math.max(0.45, (1 - stats.eldritchResistBonus) * (1 - Math.min(0.35, stats.yinResist * 0.006)));
              const dmg = Math.max(7, Math.round(22 * scale));
              dispatch({ type: 'ADJUST_HP', delta: -dmg, allowZero: true });
              dispatch({ type: 'ADJUST_SANITY', delta: -6 });
              dispatch({
                type: 'SET_TOAST',
                message: hasRuler
                  ? `执念冲击波擦身而过！【残缺青铜法尺】化去大半阴煞（命火 -${dmg}）`
                  : `被红色执念冲击波击中！（命火 -${dmg}，请用 WASD 躲出红圈）`,
              });
            }
          }
        }
        let foundAnchor: number | null = null;
        if (cur.isSpiritVision) {
          MAHAVIRA_ANCHOR_POSITIONS.forEach((a, i) => {
            if (!sealedAnchors[i] && Math.hypot(pos.x - a.x, pos.z - a.z) < 2.2) foundAnchor = i;
          });
        }
        setNearAnchorIdx(foundAnchor); setNearEffigyIdx(null);
      } else if (cur.bossPhase === 2 && !cur.activeOverlay && !paperCutOpen) {
        sw.active = false; setShockwaveWarning(false); setNearAnchorIdx(null);
        let foundEffigy: number | null = null;
        MAHAVIRA_EFFIGY_POSITIONS.forEach((ef, i) => {
          if (Math.hypot(pos.x - ef.x, pos.z - ef.z) < 2.75) {
            foundEffigy = i;
            if (!inspectedEffigies[i]) setInspectedEffigies((p) => p.map((v, idx) => (idx === i ? true : v)));
          }
        });
        setNearEffigyIdx(foundEffigy);
      } else {
        sw.active = false; setShockwaveWarning(false); setNearAnchorIdx(null); setNearEffigyIdx(null);
      }

      syncBossToEngine({
        phase: cur.bossPhase, sealedAnchors, trueEffigyIndex, inspectedEffigies,
        shockwave: { active: sw.active, x: sw.x, z: sw.z, progress: sw.progress, radius: sw.radius },
      });
    }, 80);
    return () => window.clearInterval(timer);
  }, [state.currentZone, sealedAnchors, trueEffigyIndex, inspectedEffigies, paperCutOpen, getPlayerPosition, syncBossToEngine, dispatch]);

  const handleSealAnchor = (idx: number) => {
    if (sealedAnchors[idx]) return;
    soundManager.playTalismanSeal();
    const next = sealedAnchors.map((v, i) => (i === idx ? true : v));
    setSealedAnchors(next);
    const doneCount = next.filter(Boolean).length;
    if (doneCount >= 3) {
      soundManager.playTempleBell(false);
      dispatch({ type: 'SET_TOAST', message: '三处血肉锚点已尽数以【朱砂黄符】定身！千手肉佛第一层护盾崩碎，进入阶段二！' });
      dispatch({ type: 'SET_BOSS_PHASE', phase: 2 });
    } else {
      dispatch({ type: 'SET_TOAST', message: `已贴上【朱砂黄符】定身 ${MAHAVIRA_ANCHOR_POSITIONS[idx].label}（${doneCount}/3）` });
    }
  };

  const handleInspectEffigy = (idx: number) => {
    if (idx === trueEffigyIndex) {
      soundManager.playMechanismClick(); setPaperCutOpen(true); setCutThreads([false, false, false]);
    } else {
      soundManager.playChime('locked');
      dispatch({ type: 'SET_TOAST', message: '油灯照耀下并无血红缝线与异常倒影——这只是迷惑视线的空壳纸人！' });
    }
  };

  const awakenBoss = () => {
    soundManager.playSpiritToggle(true); soundManager.playTempleBell(true); toggleSpiritVision(true); setIntroStep('awakened');
  };

  useEffect(() => {
    if (state.currentZone !== 'zone_2_mahavira_hall') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (introOpen && introStep === 'chant' && e.code === 'KeyQ') { e.preventDefault(); awakenBoss(); return; }
      if ((e.code === 'KeyE' || e.code === 'Space') && !stateRef.current.activeOverlay) {
        if (stateRef.current.bossPhase === 1 && nearAnchorIdx !== null) { e.preventDefault(); handleSealAnchor(nearAnchorIdx); }
        else if (stateRef.current.bossPhase === 2 && nearEffigyIdx !== null && !paperCutOpen) { e.preventDefault(); handleInspectEffigy(nearEffigyIdx); }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.currentZone, introOpen, introStep, nearAnchorIdx, nearEffigyIdx, paperCutOpen]);

  const handleCutThread = (tIdx: number) => {
    if (cutThreads[tIdx]) return;
    soundManager.playTalismanSeal();
    const next = cutThreads.map((v, i) => (i === tIdx ? true : v));
    setCutThreads(next);
    if (next.every(Boolean)) {
      soundManager.playTempleBell(true);
      window.setTimeout(() => {
        setPaperCutOpen(false);
        dispatch({ type: 'SET_BOSS_PHASE', phase: 3 });
        dispatch({ type: 'SET_TOAST', message: '以【裂纹牌位】斩断替身契约！佛腹金壳大开，智净法师残魂现身殿侧！' });
      }, 550);
    }
  };

  if (state.currentZone !== 'zone_2_mahavira_hall') return null;

  const hasThreeMonkClues = state.inventoryIds.includes('item_annotated_sutra') && state.inventoryIds.includes('item_zhijing_notes') && state.inventoryIds.includes('item_temple_seal_map');
  const canTrueEnding = hasThreeMonkClues && state.collectedWarmthIds.length >= 6 && state.yang > 0 && state.sanity > 0;
  const sealedCount = sealedAnchors.filter(Boolean).length;

  return (
    <>
      {introOpen && state.bossPhase === 0 && (
        <BossIntroModal
          introStep={introStep} onClose={onCloseIntro} onAwaken={awakenBoss}
          onStartPhase1={() => { soundManager.playBossShockwave(); onCloseIntro(); dispatch({ type: 'SET_BOSS_PHASE', phase: 1 }); }}
        />
      )}

      {(state.bossPhase === 1 || state.bossPhase === 2) && !paperCutOpen && (
        <div className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 w-[min(640px,92vw)] pointer-events-auto">
          <div className="bronze-panel-crimson px-5 py-3 space-y-2 rounded-[5px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="text-[14px] font-bold tracking-[0.16em] text-[#ffe1d6]">千手肉佛 · 血肉骨塔</span>
                <span className="text-[12px] text-[#f0aa98]">
                  {state.bossPhase === 1 ? `阶段一：断血肉触手 (${sealedCount}/3)` : '阶段二：斩纸替幻影（提油灯靠近辨真伪）'}
                </span>
              </div>
              <span className="font-mono-num text-[11px] text-[#e6c484]">血封 {state.bloodSeals}/3 · 阳火归零即堕极乐</span>
            </div>
            <div className="h-2 bg-[#160809] border border-[#96362e]/70 overflow-hidden">
              <div className="h-full transition-all duration-300" style={{ width: state.bossPhase === 1 ? `${100 - sealedCount * 18}%` : '38%', background: 'linear-gradient(90deg, #8c1d18 0%, #df503d 65%, #f5b96b 100%)' }} />
            </div>
            <div className="text-[12px] text-[#e6c8be]">
              {state.bossPhase === 1
                ? shockwaveWarning ? '⚠ 地面红圈执念冲击波蓄力中！速以 WASD 跑出红圈！'
                  : !state.isSpiritVision ? '提示：按 [Q] 开启黑猫灵视，即可看见大殿地面 3 处发光血肉锚点！'
                    : '走近发光血肉锚点按 [E] 贴上【朱砂黄符】定身！'
                : '三具笑脸纸替正低语消耗阳火（按 1–4 喝粗茶或按 [C] 换【驱邪红纸伞】）——提油灯走近逐一照亮，找出显出血红缝线的真核纸人！'}
            </div>
          </div>

          {state.bossPhase === 1 && nearAnchorIdx !== null && (
            <div className="mt-3 flex justify-center">
              <button type="button" onClick={() => handleSealAnchor(nearAnchorIdx)} className="px-5 py-2.5 bg-[#5f1d19] hover:bg-[#7b2520] border border-[#f5c47a] text-[#fff2d6] text-[13px] font-bold tracking-wider rounded-[4px] cursor-pointer">
                [E] 贴上【朱砂黄符】定身 · {MAHAVIRA_ANCHOR_POSITIONS[nearAnchorIdx].label}
              </button>
            </div>
          )}

          {state.bossPhase === 2 && nearEffigyIdx !== null && (
            <div className="mt-3 flex justify-center">
              <button
                type="button" onClick={() => handleInspectEffigy(nearEffigyIdx)}
                className={`px-5 py-2.5 border text-[13px] font-bold tracking-wider rounded-[4px] cursor-pointer ${
                  nearEffigyIdx === trueEffigyIndex ? 'bg-[#6b1e19] hover:bg-[#872720] border-[#ffae8a] text-[#fff2e6]' : 'bronze-panel hover:border-[#e6c484] text-[#f2e2c4]'
                }`}
              >
                {nearEffigyIdx === trueEffigyIndex
                  ? `[E] 发现血红缝线与真实倒影！以【裂纹牌位】斩断 ${MAHAVIRA_EFFIGY_POSITIONS[nearEffigyIdx].label}`
                  : `[E] 以老式油灯细照 · ${MAHAVIRA_EFFIGY_POSITIONS[nearEffigyIdx].label}`}
              </button>
            </div>
          )}
        </div>
      )}

      {paperCutOpen && <BossPaperCutModal cutThreads={cutThreads} onCutThread={handleCutThread} />}

      {state.bossPhase === 3 && (
        <BossDebateModal
          debateRound={debateRound} setDebateRound={setDebateRound} goldenEvocationActive={goldenEvocationActive}
          onStartGoldenEvocation={() => { soundManager.playTempleBell(true); dispatch({ type: 'COMPLETE_BOSS_SEAL3' }); setGoldenEvocationActive(true); }}
          warmthCount={state.collectedWarmthIds.length} hasSutra={state.inventoryIds.includes('item_annotated_sutra')}
          hasThreeMonkClues={hasThreeMonkClues} canTrueEnding={canTrueEnding}
          onCompleteSeal3AndEnd={(endingId) => { dispatch({ type: 'COMPLETE_BOSS_SEAL3' }); dispatch({ type: 'TRIGGER_ENDING', endingId }); }}
          onTriggerEnding={(endingId) => dispatch({ type: 'TRIGGER_ENDING', endingId })}
        />
      )}
    </>
  );
};
