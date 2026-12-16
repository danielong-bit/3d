import React, { useState } from 'react';
import { SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';
import { ZONE_BY_ID, WalkPortal } from '../../data/worldMap';
import { HotspotDefinition, evaluateHotspotGate } from '../../data/questsAndGates';
import { CONSUMABLE_CATALOG, EQUIPMENT_CATALOG } from '../../data/itemsAndEquipment';
import { audioSynth } from '../../engine/audioSynth';

const PORTRAIT_SRC = '/src/assets/images/lin_xiaozhan_portrait_1797408159588.jpg';

interface BronzeHudProps {
  nearbyHotspot: HotspotDefinition | null;
  nearbyPortal: WalkPortal | null;
  catAlert: boolean;
  onInteract: () => void;
}

export const BronzeHud: React.FC<BronzeHudProps> = ({
  nearbyHotspot,
  nearbyPortal,
  catAlert,
  onInteract,
}) => {
  const { state, dispatch, openOverlay, toggleSpiritVision, toggleWeather } = useGameStore();
  const [portraitFailed, setPortraitFailed] = useState(false);

  const currentZone = ZONE_BY_ID[state.currentZone];
  const equippedHand = state.equipped.hand ? EQUIPMENT_CATALOG[state.equipped.hand] : null;
  const lampBoostActive = state.lampBoostUntil > Date.now();

  const hotspotGateStatus = nearbyHotspot
    ? evaluateHotspotGate(nearbyHotspot, {
        currentAct: state.currentAct,
        inventoryIds: state.inventoryIds,
        schoolIronGateUnlocked: state.schoolIronGateUnlocked,
        templeCenserLit: state.templeCenserLit,
        bloodSeals: state.bloodSeals,
      })
    : null;

  const weatherLabel =
    state.weather === 'rain' ? '江南细雨' : state.weather === 'ash' ? '黑灰漫天' : '晴日硬光';

  const handleUseQuickSlot = (idx: number) => {
    const consId = state.quickConsumableSlots[idx];
    if (!consId) {
      openOverlay({ type: 'inventory' });
      return;
    }
    const count = state.consumables[consId] ?? 0;
    if (count <= 0) {
      audioSynth.playChime('locked');
      dispatch({ type: 'SET_TOAST', message: '该快捷栏消耗品已用罄，按 [I] 打开行囊重新装填。' });
      return;
    }
    audioSynth.playChime('unlock');
    dispatch({ type: 'USE_CONSUMABLE', consumableId: consId });
  };

  return (
    <>
      {/* Subtle Spirit Vision crimson edge vignette (pointer-events-none) */}
      {state.isSpiritVision && (
        <div
          className="fixed inset-0 pointer-events-none z-10 transition-opacity duration-300"
          style={{
            boxShadow:
              'inset 0 0 110px rgba(132, 22, 24, 0.58), inset 0 0 28px rgba(18, 4, 6, 0.85)',
          }}
        />
      )}

      {/* ============ TOP-LEFT: Portrait (Click to open [C] Equipment) + 3 Status Bars ============ */}
      <div className="fixed top-4 left-4 z-20 flex items-start gap-3 pointer-events-auto">
        <button
          type="button"
          onClick={() => openOverlay({ type: 'equipment' })}
          className={`relative w-[76px] h-[76px] shrink-0 overflow-hidden transition-colors duration-200 cursor-pointer ${
            state.isSpiritVision ? 'bronze-panel-crimson' : 'bronze-panel hover:border-[#e3be7c]'
          }`}
          style={{ borderRadius: '4px' }}
          title="点击打开林小盏七部位装备界面 [C]"
        >
          {!portraitFailed ? (
            <img
              src={PORTRAIT_SRC}
              alt="林小盏"
              referrerPolicy="no-referrer"
              onError={() => setPortraitFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-[#1c1511] text-[#d6b174] text-xl font-bold">
              盏
            </div>
          )}
          <span className="pointer-events-none absolute top-1 left-1 w-1.5 h-1.5 border-t border-l border-[#d4ae72]/80" />
          <span className="pointer-events-none absolute top-1 right-1 w-1.5 h-1.5 border-t border-r border-[#d4ae72]/80" />
          <span className="pointer-events-none absolute bottom-1 left-1 w-1.5 h-1.5 border-b border-l border-[#d4ae72]/80" />
          <span className="pointer-events-none absolute bottom-1 right-1 w-1.5 h-1.5 border-b border-r border-[#d4ae72]/80" />
        </button>

        {/* Status bars & quiet unboxed location line */}
        <div
          className={`px-3.5 py-2.5 min-w-[224px] ${
            state.isSpiritVision ? 'bronze-panel-crimson' : 'bronze-panel'
          }`}
          style={{ borderRadius: '4px' }}
        >
          <div className="flex items-baseline justify-between gap-4 mb-2">
            <span className="text-[14px] font-semibold tracking-wider text-[#f0e3cb] whitespace-nowrap">
              林小盏
            </span>
            <span className="text-[11px] text-[#baa27c] whitespace-nowrap">
              {currentZone.codeNumber} {currentZone.shortName}
              <span className="mx-1.5 text-[#756146]" aria-hidden="true">
                ·
              </span>
              {state.isSpiritVision ? '黑猫灵视' : weatherLabel}
            </span>
          </div>

          <div className="space-y-1.5">
            <StatusBar
              label="命火"
              value={Math.round(state.hp)}
              max={state.maxHp}
              barColor="linear-gradient(90deg, #7d251f 0%, #bf4337 100%)"
            />
            <StatusBar
              label="阳火"
              value={Math.round(state.yang)}
              max={state.maxYang}
              barColor="linear-gradient(90deg, #8e6126 0%, #dfb060 100%)"
            />
            <StatusBar
              label="心智"
              value={Math.round(state.sanity)}
              max={state.maxSanity}
              barColor="linear-gradient(90deg, #3c575c 0%, #7ba3ab 100%)"
            />
          </div>
        </div>
      </div>

      {/* ============ TOP-CENTER: Strictly Minimal 【图鉴】 & 【序章】 Buttons ONLY ============ */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 pointer-events-auto">
        <button
          type="button"
          onClick={() => openOverlay({ type: 'codex', initialTab: 'warmth' })}
          className="bronze-panel px-4 py-2 flex items-center gap-2 text-[13px] tracking-[0.14em] text-[#ecdcc0] hover:text-[#fff2d6] hover:border-[#d9b273] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          style={{ borderRadius: '4px' }}
          title="打开三合一典籍图鉴（场景 / 角色三态 / 烟火志）[B]"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#cfa76e"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5z" />
            <path d="M8 7h8M8 11h8M8 15h5" />
            <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" />
          </svg>
          <span>图鉴</span>
        </button>

        <button
          type="button"
          onClick={() => openOverlay({ type: 'prologue' })}
          className="bronze-panel px-4 py-2 flex items-center gap-2 text-[13px] tracking-[0.14em] text-[#ecdcc0] hover:text-[#fff2d6] hover:border-[#d9b273] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          style={{ borderRadius: '4px' }}
          title="查看序章古卷与当前主线进度"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#cfa76e"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 4h11a3 3 0 0 1 0 6H9a2 2 0 0 0-2 2v8a2 2 0 0 1-2-2V6a2 2 0 0 1 1-2z" />
            <path d="M17 10v8a2 2 0 0 1-2 2H6" />
            <path d="M10 14h4" />
          </svg>
          <span>序章</span>
        </button>
      </div>

      {/* Subtle audio mute & ESC system menu buttons tucked unobtrusively at top-right */}
      <div className="fixed top-4 right-4 z-20 flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={() => dispatch({ type: 'TOGGLE_MUTE' })}
          className="bronze-panel w-9 h-9 flex items-center justify-center text-[#c7a675] hover:text-[#f5e6cc] transition-colors cursor-pointer"
          style={{ borderRadius: '4px' }}
          title={state.isMuted ? '开启环境音效' : '静音'}
          aria-label={state.isMuted ? '开启环境音效' : '静音'}
        >
          {state.isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => openOverlay({ type: 'systemMenu' })}
          className="bronze-panel w-9 h-9 flex items-center justify-center text-[#c7a675] hover:text-[#f5e6cc] transition-colors cursor-pointer"
          style={{ borderRadius: '4px' }}
          title="系统与存档菜单 [ESC]"
          aria-label="系统与存档菜单"
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>
      </div>

      {/* ============ QUIET TOAST BANNER ============ */}
      {state.toast && (
        <div className="fixed top-[66px] left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div
            className={`px-5 py-2 text-[13px] tracking-wider text-[#f3e6cf] whitespace-nowrap ${
              state.isSpiritVision ? 'bronze-panel-crimson' : 'bronze-panel'
            }`}
            style={{ borderRadius: '4px' }}
          >
            {state.toast}
          </div>
        </div>
      )}

      {/* ============ CONTEXTUAL PROXIMITY INTERACT PROMPT ============ */}
      {nearbyHotspot &&
        !state.activeOverlay &&
        !state.dialogue &&
        !state.ceremony &&
        !(nearbyHotspot.kind === 'boss_altar' && state.bossPhase > 0) && (
        <div className="fixed bottom-[98px] left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
          <button
            type="button"
            onClick={onInteract}
            className={`px-4 py-2.5 flex flex-col items-center gap-0.5 transition-colors cursor-pointer ${
              hotspotGateStatus === 'SURFACE_LOCKED'
                ? 'bronze-panel-crimson hover:border-[#df6b5f]'
                : 'bronze-panel hover:border-[#e0bd82]'
            }`}
            style={{ borderRadius: '4px' }}
          >
            <div className="flex items-center gap-2.5 text-[13px] text-[#f4e8d2] whitespace-nowrap">
              <span className="font-mono-num text-[11px] font-semibold px-1.5 py-0.5 border border-[#cfa76e]/70 text-[#e9c88a] bg-[#1a130e]">
                E
              </span>
              <span className="font-semibold tracking-wide">{nearbyHotspot.label}</span>
              <span className="text-[#8e795c]" aria-hidden="true">
                ·
              </span>
              <span className="text-[12px] text-[#c7b190]">
                {hotspotGateStatus === 'SURFACE_LOCKED'
                  ? '封锁（表层调查）'
                  : hotspotGateStatus === 'UNLOCKED_INTERACTIVE'
                    ? '进入特写解谜'
                    : hotspotGateStatus === 'NPC_DIALOGUE'
                      ? '立绘对话'
                      : hotspotGateStatus === 'MAHAVIRA_HALL_ENTER'
                        ? '以【镇心佛钥】推开大雄宝殿大门'
                        : hotspotGateStatus === 'BOSS_ALTAR_TRIGGER'
                          ? '直面莲台“极乐假佛”'
                          : hotspotGateStatus === 'IRON_GATE_UNLOCK'
                            ? state.schoolIronGateUnlocked
                              ? '穿过铁门前往神秘老宅'
                              : '以生锈铁钥匙开锁'
                            : nearbyHotspot.sublabel}
              </span>
            </div>
            {catAlert && (
              <span className="text-[11px] text-[#e08b7d] tracking-wide">
                黑猫脊背弓起，警惕地盯着此处动静
              </span>
            )}
          </button>
        </div>
      )}

      {/* ============ WALKABLE EDGE PORTAL SIGNPOST PROMPT ============ */}
      {!nearbyHotspot && nearbyPortal && !state.activeOverlay && !state.dialogue && !state.ceremony && (
        <div className="fixed bottom-[98px] left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
          <button
            type="button"
            onClick={onInteract}
            className={`px-4 py-2.5 flex items-center gap-2.5 text-[13px] text-[#f4e8d2] whitespace-nowrap transition-colors cursor-pointer ${
              nearbyPortal.targetZone === null
                ? 'bronze-panel-crimson hover:border-[#df6b5f]'
                : 'bronze-panel hover:border-[#e0bd82]'
            }`}
            style={{ borderRadius: '4px' }}
          >
            <span className="font-mono-num text-[11px] font-semibold px-1.5 py-0.5 border border-[#cfa76e]/70 text-[#e9c88a] bg-[#1a130e]">
              E
            </span>
            <span className="font-semibold tracking-wide">{nearbyPortal.label}</span>
          </button>
        </div>
      )}

      {/* ============ BOTTOM-CENTER: Slot 0 Hand Gear + Slots 1-4 Live Consumables + Currency ============ */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-end gap-2.5 pointer-events-auto">
        <div
          className="bronze-panel px-2.5 py-2 flex items-center gap-2"
          style={{ borderRadius: '4px' }}
        >
          {/* Slot 0: Current Hand Equipment (click opens [C] Equipment) */}
          <button
            type="button"
            onClick={() => openOverlay({ type: 'equipment' })}
            className={`relative w-[54px] h-[54px] flex flex-col items-center justify-center transition-colors cursor-pointer ${
              lampBoostActive
                ? 'bg-[#332414] border border-[#f5d07a]'
                : 'bg-[#221912] border border-[#c7a160]/75 hover:border-[#ebd090]'
            }`}
            style={{ borderRadius: '3px' }}
            title={`当前手持：${equippedHand ? equippedHand.name : '空手'}（点击打开装备 [C]）`}
          >
            <span className="font-mono-num absolute top-0.5 left-1 text-[10px] text-[#cfa76e]">
              C
            </span>
            <span className="text-[18px] font-bold leading-none text-[#f2d085]">
              {equippedHand ? equippedHand.iconGlyph : '手'}
            </span>
            <span className="text-[10px] text-[#e0cca8] mt-1 leading-none truncate w-full px-1 text-center">
              {equippedHand ? equippedHand.name.slice(0, 3) : '装备'}
            </span>
          </button>

          <div className="w-px h-9 bg-[#785e3e]/45" aria-hidden="true" />

          {/* Slots 1–4: Consumable Quickbar (click or press keys 1–4) */}
          {[0, 1, 2, 3].map((idx) => {
            const consId = state.quickConsumableSlots[idx];
            const item = consId ? CONSUMABLE_CATALOG[consId] : null;
            const count = consId ? state.consumables[consId] ?? 0 : 0;

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleUseQuickSlot(idx)}
                className={`relative w-[54px] h-[54px] flex flex-col items-center justify-center transition-colors cursor-pointer ${
                  item && count > 0
                    ? 'bg-[#17110d] border border-[#8c6e46]/70 hover:border-[#e6c484]'
                    : 'bg-[#120d0a] border border-[#4f3e2b]/45 opacity-65 hover:border-[#9e7d4e]'
                }`}
                style={{ borderRadius: '3px' }}
                title={
                  item
                    ? `[${idx + 1}] ${item.name} (×${count})：${item.effectSummary}`
                    : `快捷槽 ${idx + 1}（点击打开行囊 [I] 装入消耗品）`
                }
              >
                <span className="font-mono-num absolute top-0.5 left-1 text-[10px] text-[#9e8766]">
                  {idx + 1}
                </span>
                {item ? (
                  <>
                    <span className="text-[17px] font-bold leading-none text-[#e8c688]">
                      {item.iconGlyph}
                    </span>
                    <span className="text-[10px] text-[#cfc0a6] mt-1 leading-none whitespace-nowrap">
                      {item.shortLabel}
                    </span>
                    <span className="font-mono-num absolute top-0.5 right-1 text-[10px] text-[#d6b174]">
                      {count}
                    </span>
                  </>
                ) : (
                  <span className="text-[10px] text-[#524332]">—</span>
                )}
              </button>
            );
          })}

          {/* Compact Currency Readout (opens [I] Inventory) */}
          <button
            type="button"
            onClick={() => openOverlay({ type: 'inventory' })}
            className="hidden md:flex flex-col justify-center pl-2 pr-1.5 h-[54px] border-l border-[#785e3e]/40 text-left text-[10px] text-[#bfa886] hover:text-[#fff1d4] transition-colors cursor-pointer whitespace-nowrap"
            title="点击打开双页背包 [I]"
          >
            <span>
              铜钱 <strong className="font-mono-num text-[#e8c688]">{state.coins}</strong>
            </span>
            <span className="mt-1">
              冥纸 <strong className="font-mono-num text-[#d8a296]">{state.hellNotes}</strong>
            </span>
          </button>
        </div>
      </div>

      {/* ============ BOTTOM-RIGHT: Ultra-Minimal Keybind Legend ============ */}
      <div className="fixed bottom-4 right-4 z-20 pointer-events-auto">
        <div
          className="bronze-panel px-3 py-2 flex items-center gap-2 text-[12px] text-[#c7b394] whitespace-nowrap"
          style={{ borderRadius: '4px' }}
        >
          <button
            type="button"
            onClick={() => toggleSpiritVision()}
            className={`hover:text-[#fff1d4] transition-colors cursor-pointer ${
              state.isSpiritVision ? 'text-[#e87c72]' : ''
            }`}
          >
            <strong className="font-mono-num text-[#e6c78c] font-semibold">Q</strong> 灵视
          </button>
          <span className="text-[#5e4d37]" aria-hidden="true">|</span>
          <button
            type="button"
            onClick={() => openOverlay({ type: 'map' })}
            className="hover:text-[#fff1d4] transition-colors cursor-pointer"
          >
            <strong className="font-mono-num text-[#e6c78c] font-semibold">M</strong> 舆图
          </button>
          <span className="text-[#5e4d37]" aria-hidden="true">|</span>
          <button
            type="button"
            onClick={() => openOverlay({ type: 'inventory' })}
            className="hover:text-[#fff1d4] transition-colors cursor-pointer"
          >
            <strong className="font-mono-num text-[#e6c78c] font-semibold">I</strong> 行囊
          </button>
          <span className="text-[#5e4d37]" aria-hidden="true">|</span>
          <button
            type="button"
            onClick={() => openOverlay({ type: 'equipment' })}
            className="hover:text-[#fff1d4] transition-colors cursor-pointer"
          >
            <strong className="font-mono-num text-[#e6c78c] font-semibold">C</strong> 装备
          </button>
          <span className="text-[#5e4d37]" aria-hidden="true">|</span>
          <button
            type="button"
            onClick={() => toggleWeather()}
            className="hover:text-[#fff1d4] transition-colors cursor-pointer"
            title="调试快捷键：切换晴天硬光 / 江南细雨 / 黑灰异象"
          >
            <strong className="font-mono-num text-[#e6c78c] font-semibold">T</strong>{' '}
            {state.weather === 'rain' ? '细雨' : state.weather === 'ash' ? '黑灰' : '晴日'}
          </button>
        </div>
      </div>
    </>
  );
};

interface StatusBarProps {
  label: string;
  value: number;
  max: number;
  barColor: string;
}

const StatusBar: React.FC<StatusBarProps> = ({ label, value, max, barColor }) => {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="flex items-center gap-2">
      <span className="text-[11px] text-[#c7b190] w-7 shrink-0">{label}</span>
      <div className="flex-1 h-[7px] bg-[#0d0a08] border border-[#614c33]/60 overflow-hidden">
        <div
          className="h-full transition-all duration-300"
          style={{ width: `${pct}%`, background: barColor }}
        />
      </div>
      <span className="font-mono-num text-[11px] text-[#d6c2a1] w-8 text-right shrink-0">
        {value}
      </span>
    </div>
  );
};
