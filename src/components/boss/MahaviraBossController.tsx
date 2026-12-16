import React, { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { ASSET_REGISTRY } from '../../data/assetRegistry';
import { computeCharacterStats } from '../../data/itemsAndEquipment';
import { soundManager } from '../../engine/soundManager';
import {
  MAHAVIRA_ANCHOR_POSITIONS,
  MAHAVIRA_EFFIGY_POSITIONS,
  MahaviraBossVisualState,
} from '../../scenes/zoneMahaviraHall';
import { FolkloreAssetArt } from '../ui/FolkloreAssetArt';

interface MahaviraBossControllerProps {
  paperCutOpen:boolean; setPaperCutOpen:(value:boolean)=>void;
  /** Live player world position read from TownEngine */
  getPlayerPosition: () => { x: number; z: number };
  /** Push Boss 3D visual state to TownEngine each tick */
  syncBossToEngine: (visual: MahaviraBossVisualState) => void;
  /** Whether player triggered the altar interaction to open the climax sequence */
  introOpen: boolean;
  onCloseIntro: () => void;
}

const DEBATE_QUESTIONS = [
  {
    round: 1,
    bossQuote:
      '“当年村民跪在脚下哭求改命，我把他们留在这无争无夺的雾里，免了饥寒与战乱……难道我做错了吗？”',
    zhijingAside: '智净残魂低声叹息：“它本是听我诵经才生出灵智，却把‘离苦’误解成了‘圈禁’……”',
  },
  {
    round: 2,
    bossQuote:
      '“外面的尘世满是失意、裁员、病痛与苦厄，连你自己也是带着满心绝望走来求佛的——留在这里，再也不用承受现实之苦，不好吗？”',
    zhijingAside: '黑猫纵身跃到林小盏肩侧，琥珀竖瞳牢牢凝视着你的双眼，提醒你守住心智！',
  },
  {
    round: 3,
    bossQuote:
      '“智净教我普渡众生，却又想毁掉我的极乐世界……若外面真有那么好，谁能证明，活着本身真的值得？”',
    zhijingAside: '智净含泪望向昔日挚友：“唯有你走过灵佛镇见过的那些平凡暖意，才能唤醒它尘封的记忆……”',
  },
];

export const MahaviraBossController: React.FC<MahaviraBossControllerProps> = ({
  getPlayerPosition,paperCutOpen,setPaperCutOpen,
  syncBossToEngine,
  introOpen,
  onCloseIntro,
}) => {
  const { state, dispatch, toggleSpiritVision } = useGameStore();
  const stateRef = useRef(state);
  stateRef.current = state;

  // Boss tactical states
  const [introStep, setIntroStep] = useState<'chant' | 'awakened'>('chant');
  const [sealedAnchors, setSealedAnchors] = useState<boolean[]>([false, false, false]);
  const [trueEffigyIndex] = useState<number>(() => Math.floor(Math.random() * 3));
  const [inspectedEffigies, setInspectedEffigies] = useState<boolean[]>([false, false, false]);
  const [cutThreads, setCutThreads] = useState<boolean[]>([false, false, false]);

  // Stage 3 Debate state
  const [debateRound, setDebateRound] = useState<0 | 1 | 2>(0);
  const [goldenEvocationActive, setGoldenEvocationActive] = useState(false);

  // Live proximity feedback for Stage 1 & Stage 2
  const [nearAnchorIdx, setNearAnchorIdx] = useState<number | null>(null);
  const [nearEffigyIdx, setNearEffigyIdx] = useState<number | null>(null);
  const [shockwaveWarning, setShockwaveWarning] = useState(false);

  const shockRef = useRef({
    active: false,
    x: 0,
    z: 2.2,
    progress: 0,
    radius: 2.45,
    cooldown: 1.6,
  });

  // Reset local boss state when entering hall fresh
  useEffect(() => {
    if (state.currentZone !== 'zone_2_mahavira_hall') {
      soundManager.setBossAmbience(false);
      return;
    }
    soundManager.setBossAmbience(true);
    return () => {
      soundManager.setBossAmbience(false);
    };
  }, [state.currentZone]);

  // Monitor Yang or Sanity <= 0 during active Boss Battle -> Bad Ending 《长留极乐》
  useEffect(() => {
    if (state.currentZone !== 'zone_2_mahavira_hall') return;
    if (state.bossPhase < 1 || state.bossPhase > 3) return;
    if (state.yang <= 0 || state.sanity <= 0) {
      soundManager.playTempleBell(false);
      dispatch({ type: 'TRIGGER_ENDING', endingId: 'bad_bliss' });
    }
  }, [state.currentZone, state.bossPhase, state.yang, state.sanity, dispatch]);

  // Real-time tactical loop for Stage 1 (shockwave dodge + flesh anchors) & Stage 2 (oil lamp effigy scan)
  useEffect(() => {
    if (state.currentZone !== 'zone_2_mahavira_hall') return;

    const timer = window.setInterval(() => {
      const cur = stateRef.current;
      const pos = getPlayerPosition();
      const sw = shockRef.current;

      // Stage 1: Periodic Crimson Obsession Shockwaves + Anchor Proximity
      if(cur.debugPanelOpen||cur.dialogue||cur.hp<=0)return;
      if (cur.bossPhase === 1 && !cur.activeOverlay) {
        if (!sw.active) {
          sw.cooldown -= 0.08;
          if (sw.cooldown <= 0) {
            sw.active = true;
            sw.x = pos.x;
            sw.z = Math.max(-0.8, Math.min(5.2, pos.z));
            sw.progress = 0;
            sw.radius = 2.45;
            setShockwaveWarning(true);
            soundManager.playCatGrowl();
          }
        } else {
          sw.progress += 0.038; // ~2.1s telegraph window to WASD dodge
          if (sw.progress >= 1) {
            sw.active = false;
            sw.cooldown = 2.1;
            setShockwaveWarning(false);
            soundManager.playBossShockwave();

            const dist = Math.hypot(pos.x - sw.x, pos.z - sw.z);
            if (dist <= sw.radius) {
              const stats = computeCharacterStats(cur.equipped);
              const hasBronzeRuler =
                cur.equipped.hand === 'equip_bronze_ruler' || stats.eldritchResistBonus >= 0.3;
              const resistScale = Math.max(
                0.45,
                (1 - stats.eldritchResistBonus) * (1 - Math.min(0.35, stats.yinResist * 0.006))
              );
              const dmg = Math.max(7, Math.round(22 * resistScale));
              dispatch({ type: 'ADJUST_HP', delta: -dmg,allowZero:true });
              dispatch({ type: 'ADJUST_SANITY', delta: -6 });
              dispatch({
                type: 'SET_TOAST',
                message: hasBronzeRuler
                  ? `执念冲击波擦身而过！【残缺青铜法尺】化去大半阴煞（命火 -${dmg}）`
                  : `被红色执念冲击波击中！（命火 -${dmg}，请用 WASD 躲出红圈）`,
              });
            }
          }
        }

        // Check nearest unsealed flesh anchor (requires Spirit Vision ON!)
        let foundAnchor: number | null = null;
        if (cur.isSpiritVision) {
          MAHAVIRA_ANCHOR_POSITIONS.forEach((a, idx) => {
            if (sealedAnchors[idx]) return;
            if (Math.hypot(pos.x - a.x, pos.z - a.z) < 2.2) {
              foundAnchor = idx;
            }
          });
        }
        setNearAnchorIdx(foundAnchor);
        setNearEffigyIdx(null);
      } else if (cur.bossPhase === 2 && !cur.activeOverlay && !paperCutOpen) {
        sw.active = false;
        setShockwaveWarning(false);
        setNearAnchorIdx(null);

        let foundEffigy: number | null = null;
        MAHAVIRA_EFFIGY_POSITIONS.forEach((ef, idx) => {
          const dist = Math.hypot(pos.x - ef.x, pos.z - ef.z);
          if (dist < 2.75) {
            foundEffigy = idx;
            if (!inspectedEffigies[idx]) {
              setInspectedEffigies((prev) => {
                const next = [...prev];
                next[idx] = true;
                return next;
              });
            }
          }
        });
        setNearEffigyIdx(foundEffigy);
      } else {
        sw.active = false;
        setShockwaveWarning(false);
        setNearAnchorIdx(null);
        setNearEffigyIdx(null);
      }

      syncBossToEngine({
        phase: cur.bossPhase,
        sealedAnchors,
        trueEffigyIndex,
        inspectedEffigies,
        shockwave: {
          active: sw.active,
          x: sw.x,
          z: sw.z,
          progress: sw.progress,
          radius: sw.radius,
        },
      });
    }, 80);

    return () => window.clearInterval(timer);
  }, [
    state.currentZone,
    sealedAnchors,
    trueEffigyIndex,
    inspectedEffigies,
    paperCutOpen,
    getPlayerPosition,
    syncBossToEngine,
    dispatch,
  ]);

  // Seal a Stage 1 Flesh Anchor with 【朱砂黄符】
  const handleSealAnchor = (idx: number) => {
    if (sealedAnchors[idx]) return;
    soundManager.playTalismanSeal();
    const next = [...sealedAnchors];
    next[idx] = true;
    setSealedAnchors(next);

    const doneCount = next.filter(Boolean).length;
    if (doneCount >= 3) {
      soundManager.playTempleBell(false);
      dispatch({
        type: 'SET_TOAST',
        message: '三处血肉锚点已尽数以【朱砂黄符】定身！千手肉佛第一层护盾崩碎，进入阶段二！',
      });
      dispatch({ type: 'SET_BOSS_PHASE', phase: 2 });
    } else {
      dispatch({
        type: 'SET_TOAST',
        message: `已贴上【朱砂黄符】定身 ${MAHAVIRA_ANCHOR_POSITIONS[idx].label}（${doneCount}/3）`,
      });
    }
  };

  // Interact with Stage 2 Paper Effigy
  const handleInspectEffigy = (idx: number) => {
    if (idx === trueEffigyIndex) {
      soundManager.playMechanismClick();
      setPaperCutOpen(true);
      setCutThreads([false, false, false]);
    } else {
      soundManager.playChime('locked');
      dispatch({
        type: 'SET_TOAST',
        message: '油灯照耀下并无血红缝线与异常倒影——这只是迷惑视线的空壳纸人！',
      });
    }
  };

  // Keyboard [E] trigger inside Boss Phases 1 & 2
  useEffect(() => {
    if (state.currentZone !== 'zone_2_mahavira_hall') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (introOpen && introStep === 'chant' && e.code === 'KeyQ') {
        e.preventDefault();
        soundManager.playSpiritToggle(true);
        soundManager.playTempleBell(true);
        toggleSpiritVision(true);
        setIntroStep('awakened');
        return;
      }
      if ((e.code === 'KeyE' || e.code === 'Space') && !stateRef.current.activeOverlay) {
        if (stateRef.current.bossPhase === 1 && nearAnchorIdx !== null) {
          e.preventDefault();
          handleSealAnchor(nearAnchorIdx);
        } else if (stateRef.current.bossPhase === 2 && nearEffigyIdx !== null && !paperCutOpen) {
          e.preventDefault();
          handleInspectEffigy(nearEffigyIdx);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.currentZone, introOpen, introStep, nearAnchorIdx, nearEffigyIdx, paperCutOpen]);

  // Sever a crimson contract thread in Stage 2 close-up
  const handleCutThread = (tIdx: number) => {
    if (cutThreads[tIdx]) return;
    soundManager.playTalismanSeal();
    const next = [...cutThreads];
    next[tIdx] = true;
    setCutThreads(next);

    if (next.every(Boolean)) {
      soundManager.playTempleBell(true);
      window.setTimeout(() => {
        setPaperCutOpen(false);
        dispatch({ type: 'SET_BOSS_PHASE', phase: 3 });
        dispatch({
          type: 'SET_TOAST',
          message: '以【裂纹牌位】斩断替身契约！佛腹金壳大开，智净法师残魂现身殿侧！',
        });
      }, 550);
    }
  };

  if (state.currentZone !== 'zone_2_mahavira_hall') return null;

  const hasThreeMonkClues =
    state.inventoryIds.includes('item_annotated_sutra') &&
    state.inventoryIds.includes('item_zhijing_notes') &&
    state.inventoryIds.includes('item_temple_seal_map');
  const hasWarmthThreshold = state.collectedWarmthIds.length >= 6;
  const canTrueEnding = hasThreeMonkClues && hasWarmthThreshold && state.yang > 0 && state.sanity > 0;
  const sealedCount = sealedAnchors.filter(Boolean).length;

  return (
    <>
      {/* ============ 1. CLIMAX OPENING CONFRONTATION BEFORE ALTAR ============ */}
      {introOpen && state.bossPhase === 0 && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-4 pointer-events-auto"
          role="dialog"
          aria-label="大雄宝殿终局对峙"
        >
          <div
            className={`w-full max-w-[820px] overflow-hidden flex flex-col md:flex-row ${
              introStep === 'awakened' ? 'bronze-panel-crimson' : 'bronze-panel'
            }`}
            style={{ borderRadius: '6px' }}
          >
            <div className="w-full md:w-[290px] h-[300px] md:h-auto shrink-0 bg-[#120b09] border-b md:border-b-0 md:border-r border-[#8f7047]/40 overflow-hidden">
              <FolkloreAssetArt
                asset={ASSET_REGISTRY.bossForm(introStep === 'awakened' ? 3 : 0)}
                alt="千手肉佛"
                imgStyle={
                  introStep === 'chant'
                    ? { filter: 'brightness(0.55) sepia(0.35)' }
                    : { filter: 'contrast(1.12) saturate(1.1)' }
                }
              />
            </div>

            <div className="flex-1 p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="text-[11px] tracking-[0.24em] text-[#e09d82]">
                  {introStep === 'chant'
                    ? '第 5 幕终局 · 大雄宝殿莲台'
                    : 'Stage 3 禁忌真容显形 · 血肉骨塔与千手肉佛'}
                </div>
                <h2 className="text-[22px] font-bold tracking-[0.14em] text-[#f7e5c4]">
                  {introStep === 'chant' ? '千人重叠的诵经低语' : '裂开的金佛外壳'}
                </h2>

                {introStep === 'chant' ? (
                  <div className="space-y-3 text-[14px] leading-7 text-[#e8dac2]">
                    <p className="italic text-[#f5d5a3]">
                      “世人皆苦，贪嗔难平……留下来吧，我渡你入永无烦恼的极乐世界。”
                    </p>
                    <p>
                      莲台上的巨型金佛嘴角未动，大殿穹顶却回荡着既稚嫩又叠合了千人齐诵的回声。怀中黑猫发出一声撕裂般的尖啸！
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 text-[14px] leading-7 text-[#f2d8d0]">
                    <p>
                      【黑猫灵视】开启的刹那，金佛外壳轰然裂作两半——深藏其内的竟是一座缠满香灰与百年执念的**【血肉骨塔与千手肉佛】**！
                    </p>
                    <p className="text-[13px] text-[#e8b4a6]">
                      三阶段破封之战开启：先以 WASD 躲避地面红圈冲击波，借灵视寻找 3 处发光血肉锚点并贴上【朱砂黄符】定身！
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#8f7047]/35">
                {introStep === 'chant' ? (
                  <>
                    <button
                      type="button"
                      onClick={onCloseIntro}
                      className="px-4 py-2 text-[12px] text-[#baa27d] border border-[#6e5638]/55 hover:border-[#cfa76e] cursor-pointer"
                      style={{ borderRadius: '3px' }}
                    >
                      暂且整备装备
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playSpiritToggle(true);
                        soundManager.playTempleBell(true);
                        toggleSpiritVision(true);
                        setIntroStep('awakened');
                      }}
                      className="px-5 py-2.5 text-[13px] font-bold tracking-wider bg-[#6d1f1b] hover:bg-[#852722] border border-[#f09b88] text-[#fff2e8] cursor-pointer"
                      style={{ borderRadius: '4px' }}
                    >
                      按 [Q] 开启黑猫灵视 · 撕开金壳！
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playBossShockwave();
                      onCloseIntro();
                      dispatch({ type: 'SET_BOSS_PHASE', phase: 1 });
                    }}
                    className="px-6 py-2.5 text-[14px] font-bold tracking-[0.16em] bg-[#7a211c] hover:bg-[#912822] border border-[#f5a98e] text-[#fff4ea] cursor-pointer"
                    style={{ borderRadius: '4px' }}
                  >
                    迎战千手肉佛 · 阶段一开启 ▸
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============ 2. STAGE 1 & STAGE 2 LIVE 3D TACTICAL BOSS BAR ============ */}
      {(state.bossPhase === 1 || state.bossPhase === 2) && !paperCutOpen && (
        <div className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 w-[min(640px,92vw)] pointer-events-auto">
          <div className="bronze-panel-crimson px-5 py-3 space-y-2" style={{ borderRadius: '5px' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="text-[14px] font-bold tracking-[0.16em] text-[#ffe1d6]">
                  千手肉佛 · 血肉骨塔
                </span>
                <span className="text-[12px] text-[#f0aa98]">
                  {state.bossPhase === 1
                    ? `阶段一：断血肉触手 (${sealedCount}/3)`
                    : '阶段二：斩纸替幻影（提油灯靠近辨真伪）'}
                </span>
              </div>
              <span className="font-mono-num text-[11px] text-[#e6c484]">
                血封 {state.bloodSeals}/3 · 阳火归零即堕极乐
              </span>
            </div>

            {/* Boss Phase Progress Bar */}
            <div className="h-2 bg-[#160809] border border-[#96362e]/70 overflow-hidden">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width:
                    state.bossPhase === 1
                      ? `${100 - sealedCount * 18}%`
                      : '38%',
                  background: 'linear-gradient(90deg, #8c1d18 0%, #df503d 65%, #f5b96b 100%)',
                }}
              />
            </div>

            {/* Tactical Hint Line */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#e6c8be]">
              {state.bossPhase === 1 ? (
                <span>
                  {shockwaveWarning
                    ? '⚠ 地面红圈执念冲击波蓄力中！速以 WASD 跑出红圈！'
                    : !state.isSpiritVision
                      ? '提示：按 [Q] 开启黑猫灵视，即可看见大殿地面 3 处发光血肉锚点！'
                      : '走近发光血肉锚点按 [E] 贴上【朱砂黄符】定身！'}
                </span>
              ) : (
                <span>
                  三具笑脸纸替正低语消耗阳火（按 1–4 喝粗茶或按 [C] 换【驱邪红纸伞】）——提油灯走近逐一照亮，找出显出血红缝线的真核纸人！
                </span>
              )}
            </div>
          </div>

          {/* Direct Interactive Action Prompt for Stage 1 Anchor / Stage 2 Effigy */}
          {state.bossPhase === 1 && nearAnchorIdx !== null && (
            <div className="mt-3 flex justify-center">
              <button
                type="button"
                onClick={() => handleSealAnchor(nearAnchorIdx)}
                className="px-5 py-2.5 bg-[#5f1d19] hover:bg-[#7b2520] border border-[#f5c47a] text-[#fff2d6] text-[13px] font-bold tracking-wider cursor-pointer"
                style={{ borderRadius: '4px' }}
              >
                [E] 贴上【朱砂黄符】定身 · {MAHAVIRA_ANCHOR_POSITIONS[nearAnchorIdx].label}
              </button>
            </div>
          )}

          {state.bossPhase === 2 && nearEffigyIdx !== null && (
            <div className="mt-3 flex justify-center">
              <button
                type="button"
                onClick={() => handleInspectEffigy(nearEffigyIdx)}
                className={`px-5 py-2.5 border text-[13px] font-bold tracking-wider cursor-pointer ${
                  nearEffigyIdx === trueEffigyIndex
                    ? 'bg-[#6b1e19] hover:bg-[#872720] border-[#ffae8a] text-[#fff2e6]'
                    : 'bronze-panel hover:border-[#e6c484] text-[#f2e2c4]'
                }`}
                style={{ borderRadius: '4px' }}
              >
                {nearEffigyIdx === trueEffigyIndex
                  ? `[E] 发现血红缝线与真实倒影！以【裂纹牌位】斩断 ${MAHAVIRA_EFFIGY_POSITIONS[nearEffigyIdx].label}`
                  : `[E] 以老式油灯细照 · ${MAHAVIRA_EFFIGY_POSITIONS[nearEffigyIdx].label}`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* ============ 3. STAGE 2 《纸嫁衣》 CLOSE-UP: SEVER PAPER EFFIGY CONTRACT ============ */}
      {paperCutOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 pointer-events-auto"
          role="dialog"
          aria-label="斩纸替幻影特写"
        >
          <div
            className="bronze-panel-crimson w-full max-w-[540px] p-6 space-y-5"
            style={{ borderRadius: '6px' }}
          >
            <div className="flex items-center justify-between border-b border-[#b5483e]/45 pb-3">
              <div>
                <div className="text-[11px] tracking-[0.22em] text-[#f09e8e]">
                  阶段二 · 纸嫁衣民俗特写
                </div>
                <h3 className="text-[19px] font-bold text-[#ffeadc] tracking-wider">
                  以【裂纹牌位】斩断替身契约
                </h3>
              </div>
              <span className="font-mono-num text-[12px] text-[#f5cb7f]">
                {cutThreads.filter(Boolean).length} / 3
              </span>
            </div>

            <p className="text-[13px] leading-relaxed text-[#ebd2ca]">
              老式油灯照透了纸人僵硬的笑脸——三根渗血红线正将“林小盏”三个字缝入佛腹契约！依次点击下方三道血红缝线，挥动【裂纹牌位】将其彻底斩断！
            </p>

            {/* Interactive SVG Paper Effigy with 3 Clickable Crimson Threads */}
            <div className="relative bg-[#13090a] border border-[#8f3c34]/60 p-4 flex flex-col items-center gap-3" style={{ borderRadius: '4px' }}>
              <svg viewBox="0 0 280 180" className="w-full max-w-[320px] h-auto" aria-label="笑脸纸替红线">
                <rect width="280" height="180" fill="#160a0b" />
                {/* Smiling Lin Paper Doll Silhouette */}
                <circle cx="140" cy="48" r="22" fill="#ece2ce" stroke="#6c4d35" strokeWidth="1.5" />
                <circle cx="131" cy="45" r="2.2" fill="#1a120e" />
                <circle cx="149" cy="45" r="2.2" fill="#1a120e" />
                <circle cx="127" cy="52" r="3.5" fill="#c93632" opacity="0.7" />
                <circle cx="153" cy="52" r="3.5" fill="#c93632" opacity="0.7" />
                <path d="M132 55 Q140 62 148 55" stroke="#8f1e1a" strokeWidth="1.8" fill="none" />
                <path d="M112 76 L168 76 L184 166 L96 166 Z" fill="#dfd3bc" stroke="#6c4d35" strokeWidth="1.5" />
                <text x="140" y="128" textAnchor="middle" fill="#8c1e1a" fontSize="15" fontWeight="bold">
                  林小盏
                </text>

                {/* 3 Crimson Contract Threads */}
                {[
                  { y: 88, label: '天魂缝线' },
                  { y: 118, label: '生辰缝线' },
                  { y: 148, label: '归途缝线' },
                ].map((line, idx) => (
                  <g key={idx}>
                    {!cutThreads[idx] ? (
                      <line
                        x1="28"
                        y1={line.y}
                        x2="252"
                        y2={line.y}
                        stroke="#ff362e"
                        strokeWidth="3.5"
                        strokeDasharray="6 3"
                      />
                    ) : (
                      <>
                        <line x1="28" y1={line.y} x2="96" y2={line.y + 6} stroke="#825a34" strokeWidth="2" />
                        <line x1="184" y1={line.y - 6} x2="252" y2={line.y} stroke="#825a34" strokeWidth="2" />
                      </>
                    )}
                  </g>
                ))}
              </svg>

              <div className="grid grid-cols-3 gap-2.5 w-full">
                {['斩断·天魂线', '斩断·生辰线', '斩断·归途线'].map((lbl, idx) => (
                  <button
                    key={lbl}
                    type="button"
                    disabled={cutThreads[idx]}
                    onClick={() => handleCutThread(idx)}
                    className={`py-2.5 px-2 text-[12px] font-semibold border transition-colors ${
                      cutThreads[idx]
                        ? 'bg-[#211811] border-[#6e5638]/50 text-[#9c8462] cursor-default'
                        : 'bg-[#6b1b18] hover:bg-[#8a231e] border-[#f4a58a] text-[#fff0e6] cursor-pointer'
                    }`}
                    style={{ borderRadius: '4px' }}
                  >
                    {cutThreads[idx] ? '✓ 已斩断' : lbl}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============ 4. STAGE 3 · 经义与烟火破执 (THREE-ROUND PHILOSOPHICAL DEBATE) ============ */}
      {state.bossPhase === 3 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-4 md:p-6 pointer-events-auto"
          role="dialog"
          aria-label="阶段三：经义与烟火破执"
        >
          <div
            className="parchment-scroll w-full max-w-[960px] overflow-hidden flex flex-col"
            style={{ borderRadius: '6px' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-[#170f0c] border-b border-[#b58d54]/45">
              <div>
                <div className="text-[11px] tracking-[0.24em] text-[#e5ba73]">
                  阶段三 · 破除【血封 3/3】终极辩法 · 第 {debateRound + 1} / 3 问
                </div>
                <h2 className="text-[20px] font-bold tracking-[0.16em] text-[#f7e7c8]">
                  假佛核心与智净残魂的最后对答
                </h2>
              </div>
              <div className="font-mono-num text-[12px] text-[#cfa76e]">
                烟火记忆 {state.collectedWarmthIds.length}/10 · 智净线索{' '}
                {hasThreeMonkClues ? '齐备' : '未齐'}
              </div>
            </div>

            {!goldenEvocationActive ? (
              <div className="p-6 grid grid-cols-1 md:grid-cols-[200px_1fr_200px] gap-5 items-center bg-[#120d0a]">
                {/* Left: Zhijing Monk Residual Soul */}
                <div className="flex flex-col items-center gap-2">
                  <div
                    className="w-[160px] h-[210px] overflow-hidden border border-[#cfa76e]/70"
                    style={{ borderRadius: '4px' }}
                  >
                    <FolkloreAssetArt
                      asset={ASSET_REGISTRY.npcPortrait('npc_zhijing_monk', 0)}
                      alt="智净法师残魂"
                      imgStyle={{ filter: 'brightness(1.05) sepia(0.15)' }}
                    />
                  </div>
                  <div className="text-[12px] text-[#e6c484] font-semibold">智净法师（残魂）</div>
                </div>

                {/* Center: Debate Question & Choices */}
                <div className="space-y-4">
                  <div
                    className="p-5 bg-[#1c1110] border border-[#b54c40]/55 space-y-2.5"
                    style={{ borderRadius: '4px' }}
                  >
                    <div className="text-[11px] tracking-[0.2em] text-[#f09b8c]">
                      假佛核心 · 第 {debateRound + 1} 问
                    </div>
                    <p className="text-[16px] leading-8 font-medium text-[#ffeadc]">
                      {DEBATE_QUESTIONS[debateRound].bossQuote}
                    </p>
                    <p className="text-[12px] leading-relaxed text-[#cdb590] pt-1 border-t border-[#7a4b3d]/35">
                      {DEBATE_QUESTIONS[debateRound].zhijingAside}
                    </p>
                  </div>

                  {/* Round-Specific Choices */}
                  <div className="space-y-2.5">
                    {debateRound === 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            soundManager.playTempleBell(false);
                            setDebateRound(1);
                          }}
                          className="w-full px-4 py-3 text-left bg-[#261c12] hover:bg-[#352617] border border-[#d6b174] text-[#f6e6c8] text-[13px] leading-relaxed transition-colors cursor-pointer"
                          style={{ borderRadius: '4px' }}
                        >
                          <strong className="text-[#f5d285]">
                            {state.inventoryIds.includes('item_annotated_sutra')
                              ? '【引用《带批注的残破佛经》正法反驳】'
                              : '【以明灯正念反驳】'}
                          </strong>
                          “智净眉批写得明白——极乐在心，非是困人于雾！把活人锁进假梦，剥夺喜怒哀乐，绝不是普渡！”
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundManager.playMechanismClick();
                            setDebateRound(1);
                          }}
                          className="w-full px-4 py-2.5 text-left bg-[#1d1311] hover:bg-[#2b1a17] border border-[#8f5e47]/60 text-[#dfd0bc] text-[13px] transition-colors cursor-pointer"
                          style={{ borderRadius: '4px' }}
                        >
                          “强留执念便是作祟！我今日必毁你这具伪佛躯壳！”
                        </button>
                      </>
                    )}

                    {debateRound === 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            soundManager.playTempleBell(false);
                            setDebateRound(2);
                          }}
                          className="w-full px-4 py-3 text-left bg-[#261c12] hover:bg-[#352617] border border-[#d6b174] text-[#f6e6c8] text-[13px] leading-relaxed transition-colors cursor-pointer"
                          style={{ borderRadius: '4px' }}
                        >
                          <strong className="text-[#f5d285]">【紧握油灯，守住本心】</strong>
                          “失业与漂泊确实让人疲惫，可哪怕现实满是未知，我也想靠自己的双脚走出去，而不是戴上假笑困在雾里！”
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundManager.playSpiritToggle(true);
                            dispatch({ type: 'TRIGGER_ENDING', endingId: 'bad_bliss' });
                          }}
                          className="w-full px-4 py-3 text-left bg-[#331112] hover:bg-[#4b1719] border border-[#c94c42]/80 text-[#ffd7ce] text-[13px] leading-relaxed transition-colors cursor-pointer"
                          style={{ borderRadius: '4px' }}
                        >
                          <strong className="text-[#ff9c8e]">
                            【许愿：我不想再承受现实的痛苦……】
                          </strong>
                          放下油灯，接受永远晴朗无忧的极乐之梦。
                        </button>
                      </>
                    )}

                    {debateRound === 2 && (
                      <>
                        {/* GOLDEN TRUE ENDING OPTION */}
                        {canTrueEnding ? (
                          <button
                            type="button"
                            onClick={() => {
                              soundManager.playTempleBell(true);
                              dispatch({ type: 'COMPLETE_BOSS_SEAL3' });
                              setGoldenEvocationActive(true);
                            }}
                            className="w-full px-5 py-4 text-left bg-[#3b290f] hover:bg-[#4e3613] border-2 border-[#f7d478] text-[#fff6dc] transition-colors cursor-pointer space-y-1"
                            style={{
                              borderRadius: '5px',
                              boxShadow: '0 0 24px rgba(242, 198, 92, 0.35)',
                            }}
                          >
                            <div className="text-[14px] font-bold tracking-[0.14em] text-[#ffe18c]">
                              ✦ 【以经义与人间烟火破执，还其本名】✦
                            </div>
                            <div className="text-[12px] leading-relaxed text-[#f2dfb4]">
                              唤出赵师傅擦掉名字的赊账面、未缝完的红布虎头鞋、小梁想看的电灯，以及当年雨窗前智净法师教它写下的“雨、灯、友、安”四字——证明人间有苦更有暖，囚笼绝非极乐！
                            </div>
                          </button>
                        ) : (
                          <div
                            className="px-4 py-3 bg-[#18130e] border border-[#6e5638]/45 text-[12px] text-[#9b8667]"
                            style={{ borderRadius: '4px' }}
                          >
                            金色破执选项未解锁：需集齐《灵佛烟火志》≥ 6 则（当前{' '}
                            <strong className="font-mono-num text-[#d8b170]">
                              {state.collectedWarmthIds.length}/6
                            </strong>
                            ）且持有智净三线索（残破佛经 / 忏悔手记 / 古寺破封图）。
                          </div>
                        )}

                        {/* NORMAL ENDING OPTION */}
                        <button
                          type="button"
                          onClick={() => {
                            soundManager.playBossShockwave();
                            soundManager.playTempleBell(true);
                            dispatch({ type: 'COMPLETE_BOSS_SEAL3' });
                            dispatch({ type: 'TRIGGER_ENDING', endingId: 'normal_burn' });
                          }}
                          className="w-full px-4 py-3 text-left bg-[#2a1512] hover:bg-[#3c1c17] border border-[#c76450]/75 text-[#f7dcd4] text-[13px] leading-relaxed transition-colors cursor-pointer"
                          style={{ borderRadius: '4px' }}
                        >
                          <strong className="text-[#f5a894]">
                            【强行焚毁佛腹核心，暴力逃生】
                          </strong>
                          以老式油灯引燃佛腹执念，趁大雄宝殿崩塌之际冲出灵佛镇！
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Right: False Buddha Boss Core */}
                <div className="flex flex-col items-center gap-2">
                  <div
                    className="w-[160px] h-[210px] overflow-hidden border border-[#c94a3e]/80"
                    style={{ borderRadius: '4px' }}
                  >
                    <FolkloreAssetArt
                      asset={ASSET_REGISTRY.bossForm(3)}
                      alt="千手肉佛核心"
                    />
                  </div>
                  <div className="text-[12px] text-[#f09a8b] font-semibold">假佛核心（执念本体）</div>
                </div>
              </div>
            ) : (
              /* Golden Warmth Evocation Climax before True Ending! */
              <div className="p-8 bg-[#1b140b] text-center space-y-6">
                <div className="text-[12px] tracking-[0.32em] text-[#f5cf72]">
                  血封 3/3 彻底碎裂 · 万千人间烟火共照大雄宝殿
                </div>
                <div className="flex items-center justify-center gap-6 text-[32px] md:text-[40px] font-bold tracking-[0.28em] text-[#ffe59c]">
                  <span>雨</span>
                  <span>灯</span>
                  <span>友</span>
                  <span>安</span>
                </div>
                <div className="max-w-[660px] mx-auto space-y-3 text-[14px] leading-8 text-[#f2e2c2]">
                  <p>
                    赵师傅用袖子悄悄抹去的六碗阳春面赊账、母亲纳了一半插着绣花针的红布虎头鞋、小梁在旧作文本里写下想看整晚电灯的愿望……无数微小的民国平民暖意化作金色萤火涌入佛腹！
                  </p>
                  <p className="text-[#ffdfa0]">
                    沉重的假佛金壳在暖光中寸寸瓦解——它终于想起许多年前那个细雨窗台，智净法师递来一盏滚烫粗茶，一笔一划教它描红的那个“友”字。
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundManager.playTempleBell(true);
                    dispatch({ type: 'TRIGGER_ENDING', endingId: 'true_dawn' });
                  }}
                  className="px-7 py-3 bg-[#75501a] hover:bg-[#8f6321] border border-[#ffe294] text-[#fff8e2] text-[15px] font-bold tracking-[0.2em] cursor-pointer"
                  style={{ borderRadius: '4px' }}
                >
                  见证真结局 · 《明灯破梦》 ▸
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
