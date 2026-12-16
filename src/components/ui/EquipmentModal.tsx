import {ItemIcon} from '../ui/ItemIcon';
import React, { useMemo, useState } from 'react';
import { X, Backpack } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';
import {
  EQUIPMENT_CATALOG,
  EQUIP_SLOT_META,
  EquipSlotId,
  computeCharacterStats,
} from '../../data/itemsAndEquipment';
import { ASSET_REGISTRY } from '../../data/assetRegistry';
import { audioSynth } from '../../engine/audioSynth';
import { FolkloreAssetArt } from './FolkloreAssetArt';

const ALL_SLOTS: EquipSlotId[] = ['head', 'neck', 'body', 'hand', 'waist', 'feet', 'curio'];

export const EquipmentModal: React.FC = () => {
  const { state, dispatch, closeOverlay, openOverlay } = useGameStore();
  // Default focus on 【手持】 as specified in Pack 2
  const [selectedSlot, setSelectedSlot] = useState<EquipSlotId>('hand');

  const stats = useMemo(() => computeCharacterStats(state.equipped), [state.equipped]);

  const currentEquippedId = state.equipped[selectedSlot];
  const currentEquipped = currentEquippedId ? EQUIPMENT_CATALOG[currentEquippedId] : null;

  const candidateItems = useMemo(() => {
    return state.ownedEquipmentIds
      .map((id) => EQUIPMENT_CATALOG[id])
      .filter((item) => item && item.slot === selectedSlot);
  }, [state.ownedEquipmentIds, selectedSlot]);

  const handleEquip = (equipId: string | null) => {
    audioSynth.playChime(equipId ? 'unlock' : 'paper');
    dispatch({ type: 'EQUIP_ITEM', slot: selectedSlot, equipId });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-4 md:p-6 pointer-events-auto"
      role="dialog"
      aria-label="林小盏七部位装备界面"
    >
      <div
        className="bronze-panel relative w-full max-w-[1160px] h-[min(720px,90vh)] flex flex-col overflow-hidden"
        style={{ borderRadius: '6px' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#a88452]/35 bg-[#150f0b]">
          <div className="flex items-baseline gap-4">
            <h2 className="text-[19px] font-bold tracking-[0.2em] text-[#f0dcb7] whitespace-nowrap">
              身佩法器 · 七部位装备
            </h2>
            <span className="text-[12px] text-[#a89270] hidden sm:inline">
              点击立绘四周引线槽位，即时替换并生效 3D 光照与灵视减耗增益
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => openOverlay({ type: 'inventory' })}
              className="px-3 py-1.5 flex items-center gap-1.5 text-[12px] text-[#e6ca96] border border-[#8f7047]/55 hover:border-[#dfb870] transition-colors whitespace-nowrap cursor-pointer"
              style={{ borderRadius: '3px' }}
            >
              <Backpack className="w-3.5 h-3.5" />
              <span>打开行囊 [I]</span>
            </button>
            <button
              type="button"
              onClick={closeOverlay}
              className="px-3 py-1.5 flex items-center gap-1.5 text-[12px] text-[#d6be96] border border-[#8f7047]/50 hover:border-[#d9b273] transition-colors whitespace-nowrap cursor-pointer"
              style={{ borderRadius: '3px' }}
            >
              <X className="w-3.5 h-3.5" />
              <span>返回镇中 (C / ESC)</span>
            </button>
          </div>
        </div>

        {/* 3-Column Body: Left Stats | Center Full-Body Leader-Line Paperdoll | Right Swap Panel */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-y-auto">
          {/* LEFT: Live Character Attributes & Active Passives */}
          <aside className="w-full lg:w-[250px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#a88452]/30 bg-[#140e0b]/50 p-5 flex flex-col justify-between gap-4 overflow-y-auto antique-scroll">
            <div className="space-y-4">
              <div>
                <div className="text-[11px] text-[#a89270] tracking-widest">
                  提灯归乡人 · 第 {state.currentAct} 幕
                </div>
                <div className="text-[20px] font-bold text-[#f3e3c6] tracking-wider mt-0.5">
                  林小盏
                </div>
                <div className="text-[12px] text-[#cfa76e] mt-1">
                  总装备评分 <strong className="font-mono-num text-[15px] text-[#f5d592]">{stats.gearScore}</strong>
                </div>
              </div>

              <div className="h-px bg-[#8f7047]/30" />

              {/* Core 4 Computed Stats */}
              <div className="space-y-2.5 text-[13px]">
                <StatRow label="命火上限" value={`${stats.maxHp}`} tone="text-[#eb9b8e]" />
                <StatRow label="阳火上限" value={`${stats.maxYang}`} tone="text-[#efd08e]" />
                <StatRow label="阴煞抗性" value={`${stats.yinResist}`} tone="text-[#9cc5ce]" />
                <StatRow label="破雾灵觉" value={`${stats.fogPierce}`} tone="text-[#d6beff]" />
              </div>

              <div className="h-px bg-[#8f7047]/30" />

              {/* Active Real Gameplay Modifiers */}
              <div className="space-y-2">
                <div className="text-[11px] text-[#a89270] tracking-wider">当前生效法器增益</div>
                <div className="text-[12px] text-[#d9c8ab] leading-relaxed space-y-1.5">
                  <div>
                    · 油灯照亮距离：<strong className="font-mono-num text-[#f0cf88]">+{(stats.oilLampRangeBonus).toFixed(1)}m</strong>
                  </div>
                  <div>
                    · 灵视/雨天阳火流失：<strong className="font-mono-num text-[#92e0a5]">{Math.round(stats.yangDrainMultiplier * 100)}%</strong>
                  </div>
                  <div>
                    · 畸变惊魂减伤：<strong className="font-mono-num text-[#9ec4ce]">{Math.round(stats.eldritchResistBonus * 100)}%</strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="text-[11px] text-[#8d795c] leading-relaxed border-t border-[#8f7047]/25 pt-3">
              提示：与纸扎铺孙掌柜、学校沈先生、古寺智净法师交谈，或在 [F9] 调试抽屉中可解锁【驱邪红纸伞】【残缺青铜法尺】【黑猫引灵铃】等珍稀法器。
            </div>
          </aside>

          {/* CENTER: Full-Body Portrait with 7 Dark-Gold Leader Lines */}
          <div className="relative flex-1 bg-[#110c09]/40 flex items-center justify-center p-4 min-h-[380px] overflow-hidden">
            <div className="relative w-full max-w-[500px] h-full max-h-[580px] flex items-center justify-center">
              {/* Centered Full-Body Vertical Portrait */}
              <div
                className="relative w-[225px] sm:w-[255px] h-[94%] max-h-[520px] overflow-hidden border border-[#a88452]/55 shadow-[0_0_50px_rgba(0,0,0,0.85)]"
                style={{ borderRadius: '6px' }}
              >
                <FolkloreAssetArt
                  asset={ASSET_REGISTRY.linFullBody()}
                  alt="林小盏全身立绘"
                  className="w-full h-full object-cover"
                />
                {/* Subtle golden anchor dots on body */}
                {ALL_SLOTS.map((slotId) => {
                  const meta = EQUIP_SLOT_META[slotId];
                  const active = selectedSlot === slotId;
                  return (
                    <span
                      key={slotId}
                      className={`pointer-events-none absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-transform ${
                        active
                          ? 'bg-[#f5d58e] border-[#fff6de] scale-125'
                          : 'bg-[#cfa45f]/85 border-[#21160d]'
                      }`}
                      style={{ left: `${meta.anchorX}%`, top: `${meta.anchorY}%` }}
                    />
                  );
                })}
              </div>

              {/* SVG Thin Antique-Gold Leader Lines connecting body anchors to the 7 side slot boxes */}
              <svg
                viewBox="0 0 500 560"
                className="pointer-events-none absolute inset-0 w-full h-full"
                preserveAspectRatio="none"
              >
                {ALL_SLOTS.map((slotId) => {
                  const meta = EQUIP_SLOT_META[slotId];
                  const active = selectedSlot === slotId;
                  // Portrait box sits roughly at x: 125..375, y: 20..540
                  const px = 125 + (meta.anchorX / 100) * 250;
                  const py = 20 + (meta.anchorY / 100) * 520;
                  const sx = meta.side === 'left' ? 104 : 396;
                  const sy = (meta.cardY / 100) * 560;
                  const midX = meta.side === 'left' ? 122 : 378;
                  return (
                    <polyline
                      key={slotId}
                      points={`${sx},${sy} ${midX},${sy} ${px},${py}`}
                      fill="none"
                      stroke={active ? '#f2cf82' : '#9c7b4a'}
                      strokeWidth={active ? '1.8' : '1.1'}
                      strokeDasharray={active ? undefined : '3 3'}
                      opacity={active ? 0.95 : 0.65}
                    />
                  );
                })}
              </svg>

              {/* 7 Clickable Body Slot Cards */}
              {ALL_SLOTS.map((slotId) => {
                const meta = EQUIP_SLOT_META[slotId];
                const eqId = state.equipped[slotId];
                const eq = eqId ? EQUIPMENT_CATALOG[eqId] : null;
                const active = selectedSlot === slotId;

                return (
                  <button
                    key={slotId}
                    type="button"
                    onClick={() => {
                      audioSynth.playChime('paper');
                      setSelectedSlot(slotId);
                    }}
                    className={`absolute -translate-y-1/2 w-[112px] sm:w-[122px] px-2.5 py-2 text-left transition-all cursor-pointer ${
                      meta.side === 'left' ? 'left-0' : 'right-0'
                    } ${
                      active
                        ? 'bg-[#2e2116] border border-[#ecd090] shadow-[0_0_20px_rgba(218,176,94,0.28)]'
                        : 'bg-[#18120d]/95 border border-[#7c6140]/60 hover:border-[#d6ae6c]'
                    }`}
                    style={{ top: `${meta.cardY}%`, borderRadius: '4px' }}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-[#bfa57d] tracking-wider">
                        {meta.label}
                      </span>
                      <span className="text-[10px] text-[#8d7656]">
                        {active ? '已选' : '更换'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="w-6 h-6 shrink-0 bg-[#110c09] border border-[#9e7d4e]/55 flex items-center justify-center text-[12px] font-bold text-[#ebd09c]">
                        {eq ? <ItemIcon id={eq.id} size={22}/> : '空'}
                      </span>
                      <span className="text-[12px] font-semibold text-[#f3e3c6] truncate">
                        {eq ? eq.name : '未穿戴'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Slide-Out Slot Replacement Panel with Stat Comparison */}
          <aside className="w-full lg:w-[340px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#a88452]/30 bg-[#16100c]/50 p-5 flex flex-col gap-4 overflow-y-auto antique-scroll">
            <div>
              <div className="text-[11px] text-[#bfa57d] tracking-widest">
                当前选中部位 · {EQUIP_SLOT_META[selectedSlot].label}
              </div>
              {currentEquipped ? (
                <div className="mt-2 p-3.5 bg-[#1e1610] border border-[#b58f58]/55 space-y-2" style={{ borderRadius: '4px' }}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[15px] font-bold text-[#f5e4c6]">
                        {currentEquipped.name}
                      </div>
                      <div className="text-[11px] text-[#c7a574]">
                        {currentEquipped.rarityLabel} · 评分 {currentEquipped.gearScore}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleEquip(null)}
                      className="px-2.5 py-1 text-[11px] text-[#d6b2a6] border border-[#8c4a42]/60 hover:border-[#df6b5f] transition-colors cursor-pointer whitespace-nowrap"
                      style={{ borderRadius: '2px' }}
                    >
                      卸下
                    </button>
                  </div>
                  <p className="text-[12px] text-[#efd397] leading-relaxed">
                    {currentEquipped.specialEffectText}
                  </p>
                  <p className="text-[11px] text-[#b39e7f] leading-relaxed">
                    {currentEquipped.lore}
                  </p>
                </div>
              ) : (
                <div className="mt-2 p-3.5 bg-[#120d0a] border border-[#5e4a32]/45 text-[12px] text-[#8d795c]">
                  该部位暂未穿戴装备，可从下方列表择一佩戴。
                </div>
              )}
            </div>

            <div className="h-px bg-[#8f7047]/30" />

            {/* Swappable Equipment List for This Slot */}
            <div className="space-y-2.5">
              <div className="text-[12px] font-semibold text-[#dfc086] tracking-wider">
                可替换【{EQUIP_SLOT_META[selectedSlot].label}】装备 ({candidateItems.length})
              </div>

              {candidateItems.map((item) => {
                const isEquippedHere = currentEquipped?.id === item.id;
                const dHp = item.maxHpBonus - (currentEquipped?.maxHpBonus ?? 0);
                const dYang = item.maxYangBonus - (currentEquipped?.maxYangBonus ?? 0);
                const dYin = item.yinResist - (currentEquipped?.yinResist ?? 0);
                const dFog = item.fogPierce - (currentEquipped?.fogPierce ?? 0);

                return (
                  <div
                    key={item.id}
                    className={`p-3 border transition-colors space-y-2 ${
                      isEquippedHere
                        ? 'bg-[#261c14] border-[#d9b26f]'
                        : 'bg-[#120d0a] border-[#6e5638]/50 hover:border-[#b5915b]'
                    }`}
                    style={{ borderRadius: '4px' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 shrink-0 bg-[#1a130e] border border-[#9e7d4e]/55 flex items-center justify-center text-[15px] font-bold text-[#ebd09c]">
                          <ItemIcon id={item.id} size={28}/>
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-[#f3e3c6] truncate">
                            {item.name}
                          </div>
                          <div className="text-[10px] text-[#a89270]">
                            {item.rarityLabel} · 评分 {item.gearScore}
                          </div>
                        </div>
                      </div>

                      {isEquippedHere ? (
                        <span className="text-[11px] text-[#e6c484] whitespace-nowrap">已装备</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleEquip(item.id)}
                          className="px-3 py-1 text-[11px] font-semibold text-[#19110a] bg-[#cfa45f] hover:bg-[#e5be78] transition-colors cursor-pointer whitespace-nowrap"
                          style={{ borderRadius: '2px' }}
                        >
                          装备
                        </button>
                      )}
                    </div>

                    <p className="text-[11px] text-[#d6c2a2] leading-relaxed">
                      {item.specialEffectText}
                    </p>

                    {/* Green / Red Stat Delta Comparison */}
                    {!isEquippedHere && (
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono-num pt-1 border-t border-[#5e4a32]/35">
                        <DeltaChip label="命火" delta={dHp} />
                        <DeltaChip label="阳火" delta={dYang} />
                        <DeltaChip label="阴抗" delta={dYin} />
                        <DeltaChip label="破雾" delta={dFog} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

const StatRow: React.FC<{ label: string; value: string; tone: string }> = ({
  label,
  value,
  tone,
}) => (
  <div className="flex items-center justify-between">
    <span className="text-[#bda684]">{label}</span>
    <span className={`font-mono-num font-semibold ${tone}`}>{value}</span>
  </div>
);

const DeltaChip: React.FC<{ label: string; delta: number }> = ({ label, delta }) => {
  if (delta === 0) return null;
  const positive = delta > 0;
  return (
    <span className={positive ? 'text-[#7ce098]' : 'text-[#eb7b71]'}>
      {label} {positive ? `+${delta}` : delta}
    </span>
  );
};
