import React, { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';
import { ZONE_BY_ID, WalkPortal } from '../../data/worldMap';
import { HotspotDefinition, ITEM_CATALOG, evaluateHotspotGate } from '../../data/questsAndGates';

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
  const slots = [0, 1, 2, 3, 4];

  const hotspotGateStatus = nearbyHotspot
    ? evaluateHotspotGate(nearbyHotspot, {
        currentAct: state.currentAct,
        inventoryIds: state.inventoryIds,
        schoolIronGateUnlocked: state.schoolIronGateUnlocked,
        templeCenserLit: state.templeCenserLit,
      })
    : null;

  const weatherLabel =
    state.weather === 'rain' ? '江南细雨' : state.weather === 'ash' ? '黑灰漫天' : '晴日硬光';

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

      {/* ============ TOP-LEFT: Portrait + 3 Antique Dark-Gold Status Bars ============ */}
      <div className="fixed top-4 left-4 z-20 flex items-start gap-3 pointer-events-auto">
        {/* Carved bronze portrait frame */}
        <div
          className={`relative w-[76px] h-[76px] shrink-0 overflow-hidden transition-colors duration-200 ${
            state.isSpiritVision ? 'bronze-panel-crimson' : 'bronze-panel'
          }`}
          style={{ borderRadius: '4px' }}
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
          {/* Inner corner brass rivets */}
          <span className="pointer-events-none absolute top-1 left-1 w-1.5 h-1.5 border-t border-l border-[#d4ae72]/80" />
          <span className="pointer-events-none absolute top-1 right-1 w-1.5 h-1.5 border-t border-r border-[#d4ae72]/80" />
          <span className="pointer-events-none absolute bottom-1 left-1 w-1.5 h-1.5 border-b border-l border-[#d4ae72]/80" />
          <span className="pointer-events-none absolute bottom-1 right-1 w-1.5 h-1.5 border-b border-r border-[#d4ae72]/80" />
        </div>

        {/* Status bars & quiet unboxed location line */}
        <div
          className={`px-3.5 py-2.5 min-w-[218px] ${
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
              value={state.hp}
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
          onClick={() => openOverlay({ type: 'codex' })}
          className="bronze-panel px-4 py-2 flex items-center gap-2 text-[13px] tracking-[0.14em] text-[#ecdcc0] hover:text-[#fff2d6] hover:border-[#d9b273] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          style={{ borderRadius: '4px' }}
          title="打开《灵佛烟火志》与行囊图鉴"
        >
          {/* Hand-drawn antique codex icon */}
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
          title="查看序章与当前主线幕次"
        >
          {/* Gold-thread ancient scroll icon */}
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

      {/* Subtle audio mute toggle tucked unobtrusively at top-right */}
      <div className="fixed top-4 right-4 z-20 pointer-events-auto">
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
      {nearbyHotspot && !state.activeOverlay && !state.dialogue && !state.ceremony && (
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

      {/* ============ BOTTOM-CENTER: Permanent 0–4 Quick Inventory Preview Bar ============ */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 pointer-events-auto">
        <div
          className="bronze-panel px-2.5 py-2 flex items-center gap-2"
          style={{ borderRadius: '4px' }}
        >
          {slots.map((slotIndex) => {
            const itemId = state.inventoryIds[slotIndex];
            const item = itemId ? ITEM_CATALOG[itemId] : null;
            const isSelected = state.selectedSlot === slotIndex;

            return (
              <button
                key={slotIndex}
                type="button"
                onClick={() => {
                  dispatch({ type: 'SELECT_SLOT', index: slotIndex });
                  if (item) {
                    dispatch({
                      type: 'SET_TOAST',
                      message: `【${item.name}】${item.description}`,
                    });
                  }
                }}
                className={`relative w-[54px] h-[54px] flex flex-col items-center justify-center transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#2a1f16] border border-[#dfc088]'
                    : 'bg-[#130e0b] border border-[#6e5638]/50 hover:border-[#b5915b]'
                }`}
                style={{ borderRadius: '3px' }}
                title={item ? `${item.name}：${item.description}` : `空槽位 ${slotIndex}`}
              >
                <span className="font-mono-num absolute top-0.5 left-1 text-[10px] text-[#8e7858]">
                  {slotIndex}
                </span>
                {item ? (
                  <>
                    <span
                      className={`text-[18px] font-bold leading-none ${
                        item.category === 'clue' ? 'text-[#e59882]' : 'text-[#e3c07e]'
                      }`}
                    >
                      {item.iconGlyph}
                    </span>
                    <span className="text-[10px] text-[#cfc0a6] mt-1 leading-none whitespace-nowrap">
                      {item.shortLabel}
                    </span>
                  </>
                ) : (
                  <span className="text-[10px] text-[#4b3d2d]">—</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ============ BOTTOM-RIGHT: Ultra-Minimal Keybind Legend (Interactive Clickable Too) ============ */}
      <div className="fixed bottom-4 right-4 z-20 pointer-events-auto">
        <div
          className="bronze-panel px-3.5 py-2 flex items-center gap-2.5 text-[12px] text-[#c7b394] whitespace-nowrap"
          style={{ borderRadius: '4px' }}
        >
          <span className="text-[#a89374]">
            <strong className="font-mono-num text-[#e6c78c] font-semibold">WASD</strong> 移动
          </span>
          <span className="text-[#5e4d37]" aria-hidden="true">
            |
          </span>
          <button
            type="button"
            onClick={onInteract}
            className="hover:text-[#fff1d4] transition-colors cursor-pointer"
          >
            <strong className="font-mono-num text-[#e6c78c] font-semibold">E</strong> 交互
          </button>
          <span className="text-[#5e4d37]" aria-hidden="true">
            |
          </span>
          <button
            type="button"
            onClick={() => toggleSpiritVision()}
            className={`hover:text-[#fff1d4] transition-colors cursor-pointer ${
              state.isSpiritVision ? 'text-[#e87c72]' : ''
            }`}
          >
            <strong className="font-mono-num text-[#e6c78c] font-semibold">Q</strong> 灵视
          </button>
          <span className="text-[#5e4d37]" aria-hidden="true">
            |
          </span>
          <button
            type="button"
            onClick={() => openOverlay({ type: 'map' })}
            className="hover:text-[#fff1d4] transition-colors cursor-pointer"
          >
            <strong className="font-mono-num text-[#e6c78c] font-semibold">M</strong> 舆图
          </button>
          <span className="text-[#5e4d37]" aria-hidden="true">
            |
          </span>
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
      <span className="font-mono-num text-[11px] text-[#d6c2a1] w-7 text-right shrink-0">
        {value}
      </span>
    </div>
  );
};
