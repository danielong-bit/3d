import React, { useMemo, useState } from 'react';
import { X, Backpack } from 'lucide-react';
import { ItemIcon } from './ItemIcon';
import { useGameStore } from '../../store/gameStore';
import { EQUIPMENT_CATALOG, EQUIP_SLOT_META, EquipSlotId, computeCharacterStats } from '../../data/itemsAndEquipment';
import { ASSET_REGISTRY } from '../../data/assetRegistry';
import { audioSynth } from '../../engine/audioSynth';
import { FolkloreAssetArt } from './FolkloreAssetArt';
import { AntiqueScrollPanel } from './AntiqueScrollPanel';

const ALL_SLOTS: EquipSlotId[] = ['head', 'neck', 'body', 'hand', 'waist', 'feet', 'curio'];

export const EquipmentModal: React.FC = () => {
  const { state, dispatch, closeOverlay, openOverlay } = useGameStore();
  const [selectedSlot, setSelectedSlot] = useState<EquipSlotId>('hand');
  const stats = useMemo(() => computeCharacterStats(state.equipped), [state.equipped]);
  const currentEquipped = state.equipped[selectedSlot] ? EQUIPMENT_CATALOG[state.equipped[selectedSlot]!] : null;

  const candidateItems = useMemo(
    () => state.ownedEquipmentIds.map((id) => EQUIPMENT_CATALOG[id]).filter((item) => item && item.slot === selectedSlot),
    [state.ownedEquipmentIds, selectedSlot]
  );

  const handleEquip = (equipId: string | null) => {
    audioSynth.playChime(equipId ? 'unlock' : 'paper');
    dispatch({ type: 'EQUIP_ITEM', slot: selectedSlot, equipId });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3 md:p-6 pointer-events-auto" role="dialog" aria-label="林小盏七部位装备界面">
      <AntiqueScrollPanel sealText="器" className="w-[min(1180px,95vw)] h-[min(720px,90vh)] flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-[#a88452]/35 bg-[#150f0b]/90 shrink-0">
          <div className="flex items-baseline gap-4 min-w-0">
            <h2 className="text-[19px] font-bold tracking-[0.2em] text-[#f0dcb7] whitespace-nowrap">身佩法器 · 七部位装备</h2>
            <span className="text-[12px] text-[#a89270] hidden md:inline truncate">点击立绘四周引线槽位，即时替换并生效 3D 光照与灵视减耗增益</span>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button type="button" onClick={() => openOverlay({ type: 'inventory' })} className="px-3 py-1.5 flex items-center gap-1.5 text-[12px] text-[#e6ca96] border border-[#8f7047]/55 hover:border-[#dfb870] rounded-[3px] whitespace-nowrap cursor-pointer">
              <Backpack className="w-3.5 h-3.5" /><span>打开行囊 [I]</span>
            </button>
            <button type="button" onClick={closeOverlay} className="px-3 py-1.5 flex items-center gap-1.5 text-[12px] text-[#d6be96] border border-[#8f7047]/50 hover:border-[#d9b273] rounded-[3px] whitespace-nowrap cursor-pointer">
              <X className="w-3.5 h-3.5" /><span>返回镇中 (C / ESC)</span>
            </button>
          </div>
        </div>

        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-y-auto lg:overflow-hidden">
          <aside className="w-full lg:w-[235px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#a88452]/30 bg-[#140e0b]/45 p-5 flex flex-col justify-between gap-4 overflow-y-auto antique-scroll">
            <div className="space-y-4">
              <div>
                <div className="text-[11px] text-[#a89270] tracking-widest">提灯归乡人 · 第 {state.currentAct} 幕</div>
                <div className="text-[20px] font-bold text-[#f3e3c6] tracking-wider mt-0.5">林小盏</div>
                <div className="text-[12px] text-[#cfa76e] mt-1">总装备评分 <strong className="font-mono-num text-[15px] text-[#f5d592]">{stats.gearScore}</strong></div>
              </div>
              <div className="h-px bg-[#8f7047]/30" />
              <div className="space-y-2.5 text-[13px]">
                {([['命火上限', `${stats.maxHp}`, 'text-[#eb9b8e]'], ['阳火上限', `${stats.maxYang}`, 'text-[#efd08e]'], ['阴煞抗性', `${stats.yinResist}`, 'text-[#9cc5ce]'], ['破雾灵觉', `${stats.fogPierce}`, 'text-[#d6beff]']] as const).map(([l, v, t]) => (
                  <div key={l} className="flex items-center justify-between">
                    <span className="text-[#bda684]">{l}</span>
                    <span className={`font-mono-num font-semibold ${t}`}>{v}</span>
                  </div>
                ))}
              </div>
              <div className="h-px bg-[#8f7047]/30" />
              <div className="space-y-2">
                <div className="text-[11px] text-[#a89270] tracking-wider">当前生效法器增益</div>
                <div className="text-[12px] text-[#d9c8ab] leading-relaxed space-y-1.5">
                  <div>· 油灯照亮距离：<strong className="font-mono-num text-[#f0cf88]">+{stats.oilLampRangeBonus.toFixed(1)}m</strong></div>
                  <div>· 灵视/雨天阳火流失：<strong className="font-mono-num text-[#92e0a5]">{Math.round(stats.yangDrainMultiplier * 100)}%</strong></div>
                  <div>· 畸变惊魂减伤：<strong className="font-mono-num text-[#9ec4ce]">{Math.round(stats.eldritchResistBonus * 100)}%</strong></div>
                </div>
              </div>
            </div>
            <div className="text-[11px] text-[#8d795c] leading-relaxed border-t border-[#8f7047]/25 pt-3">
              提示：与纸扎铺孙掌柜、学校沈先生、古寺智净法师交谈，或在 [F9] 调试抽屉中可解锁【驱邪红纸伞】【残缺青铜法尺】【黑猫引灵铃】等珍稀法器。
            </div>
          </aside>

          <div
            className="relative flex-1 min-w-0 flex items-center justify-center p-3 sm:p-4 min-h-[420px] overflow-hidden"
            style={{ background: 'radial-gradient(ellipse at 50% 52%, rgba(40,32,24,0.62) 0%, rgba(16,13,11,0.88) 68%, rgba(11,9,8,0.96) 100%)' }}
          >
            <div className="relative w-full max-w-[548px] h-full max-h-[580px] flex items-center justify-center">
              {/* Transparent borderless dark-ink portrait alcove with subtle mist pedestal */}
              <div className="relative w-[196px] sm:w-[216px] h-[94%] max-h-[524px] flex items-center justify-center">
                <div
                  className="pointer-events-none absolute inset-x-3 bottom-1 h-7 rounded-full blur-md"
                  style={{ background: 'radial-gradient(ellipse, rgba(0,0,0,0.82), transparent 72%)' }}
                  aria-hidden="true"
                />
                <FolkloreAssetArt asset={ASSET_REGISTRY.linFullBody()} alt="林小盏全身立绘" className="w-full h-full object-contain" />
                {ALL_SLOTS.map((slotId) => {
                  const meta = EQUIP_SLOT_META[slotId];
                  return (
                    <span
                      key={slotId}
                      className={`pointer-events-none absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-transform ${selectedSlot === slotId ? 'bg-[#f5d58e] border-[#fff6de] scale-125 shadow-[0_0_10px_rgba(245,213,142,0.9)]' : 'bg-[#cfa45f]/85 border-[#21160d]'}`}
                      style={{ left: `${meta.anchorX}%`, top: `${meta.anchorY}%` }}
                    />
                  );
                })}
              </div>

              <svg viewBox="0 0 548 560" className="pointer-events-none absolute inset-0 w-full h-full" preserveAspectRatio="none">
                {ALL_SLOTS.map((slotId) => {
                  const m = EQUIP_SLOT_META[slotId];
                  const active = selectedSlot === slotId;
                  const px = 166 + (m.anchorX / 100) * 216, py = 18 + (m.anchorY / 100) * 524;
                  const sx = m.side === 'left' ? 148 : 400, sy = (m.cardY / 100) * 560, midX = m.side === 'left' ? 164 : 384;
                  return <polyline key={slotId} points={`${sx},${sy} ${midX},${sy} ${px},${py}`} fill="none" stroke={active ? '#f2cf82' : '#9c7b4a'} strokeWidth={active ? '1.8' : '1.1'} strokeDasharray={active ? undefined : '3 3'} opacity={active ? 0.95 : 0.65} />;
                })}
              </svg>

              {ALL_SLOTS.map((slotId) => {
                const m = EQUIP_SLOT_META[slotId];
                const eq = state.equipped[slotId] ? EQUIPMENT_CATALOG[state.equipped[slotId]!] : null;
                const active = selectedSlot === slotId;
                return (
                  <button
                    key={slotId}
                    type="button"
                    onClick={() => { audioSynth.playChime('paper'); setSelectedSlot(slotId); }}
                    className={`absolute -translate-y-1/2 w-[142px] sm:w-[152px] px-2.5 py-2 text-left rounded-[4px] transition-all cursor-pointer ${m.side === 'left' ? 'left-0' : 'right-0'} ${active ? 'bg-[#2b1f15]/95 border border-[#ecd090] shadow-[0_0_20px_rgba(218,176,94,0.28)]' : 'bg-[#17120d]/92 border border-[#7c6140]/60 hover:border-[#d6ae6c]'}`}
                    style={{ top: `${m.cardY}%` }}
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px]">
                      <span className="text-[#bfa57d] tracking-wider">{m.label}</span>
                      <span className="text-[#8d7656]">{active ? '已选' : '更换'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="w-6 h-6 shrink-0 bg-[#110c09] border border-[#9e7d4e]/55 flex items-center justify-center text-[12px] font-bold text-[#ebd09c]">{eq ? <ItemIcon id={eq.id} size={22} /> : '空'}</span>
                      <span className="text-[11.5px] leading-tight font-semibold text-[#f3e3c6] whitespace-nowrap">{eq ? eq.name : '未穿戴'}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <aside className="w-full lg:w-[330px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#a88452]/30 bg-[#16100c]/50 p-5 flex flex-col gap-4 overflow-y-auto antique-scroll">
            <div>
              <div className="text-[11px] text-[#bfa57d] tracking-widest">当前选中部位 · {EQUIP_SLOT_META[selectedSlot].label}</div>
              {currentEquipped ? (
                <div className="mt-2 p-3.5 bg-[#1e1610] border border-[#b58f58]/55 rounded-[4px] space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[15px] font-bold text-[#f5e4c6]">{currentEquipped.name}</div>
                      <div className="text-[11px] text-[#c7a574]">{currentEquipped.rarityLabel} · 评分 {currentEquipped.gearScore}</div>
                    </div>
                    <button type="button" onClick={() => handleEquip(null)} className="px-2.5 py-1 text-[11px] text-[#d6b2a6] border border-[#8c4a42]/60 hover:border-[#df6b5f] rounded-[2px] cursor-pointer whitespace-nowrap">卸下</button>
                  </div>
                  <p className="text-[12px] text-[#efd397] leading-relaxed">{currentEquipped.specialEffectText}</p>
                  <p className="text-[11px] text-[#b39e7f] leading-relaxed">{currentEquipped.lore}</p>
                </div>
              ) : (
                <div className="mt-2 p-3.5 bg-[#120d0a] border border-[#5e4a32]/45 text-[12px] text-[#8d795c]">该部位暂未穿戴装备，可从下方列表择一佩戴。</div>
              )}
            </div>
            <div className="h-px bg-[#8f7047]/30" />
            <div className="space-y-2.5">
              <div className="text-[12px] font-semibold text-[#dfc086] tracking-wider">可替换【{EQUIP_SLOT_META[selectedSlot].label}】装备 ({candidateItems.length})</div>
              {candidateItems.map((item) => {
                const isHere = currentEquipped?.id === item.id;
                const deltas: Array<[string, number]> = [
                  ['命火', item.maxHpBonus - (currentEquipped?.maxHpBonus ?? 0)],
                  ['阳火', item.maxYangBonus - (currentEquipped?.maxYangBonus ?? 0)],
                  ['阴抗', item.yinResist - (currentEquipped?.yinResist ?? 0)],
                  ['破雾', item.fogPierce - (currentEquipped?.fogPierce ?? 0)],
                ];
                return (
                  <div key={item.id} className={`p-3 border rounded-[4px] space-y-2 ${isHere ? 'bg-[#261c14] border-[#d9b26f]' : 'bg-[#120d0a] border-[#6e5638]/50 hover:border-[#b5915b]'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 shrink-0 bg-[#1a130e] border border-[#9e7d4e]/55 flex items-center justify-center"><ItemIcon id={item.id} size={28} /></span>
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-[#f3e3c6] truncate">{item.name}</div>
                          <div className="text-[10px] text-[#a89270]">{item.rarityLabel} · 评分 {item.gearScore}</div>
                        </div>
                      </div>
                      {isHere ? (
                        <span className="text-[11px] text-[#e6c484] whitespace-nowrap">已装备</span>
                      ) : (
                        <button type="button" onClick={() => handleEquip(item.id)} className="px-3 py-1 text-[11px] font-semibold text-[#19110a] bg-[#cfa45f] hover:bg-[#e5be78] rounded-[2px] cursor-pointer whitespace-nowrap">装备</button>
                      )}
                    </div>
                    <p className="text-[11px] text-[#d6c2a2] leading-relaxed">{item.specialEffectText}</p>
                    {!isHere && (
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono-num pt-1 border-t border-[#5e4a32]/35">
                        {deltas.filter(([, d]) => d !== 0).map(([lbl, d]) => (
                          <span key={lbl} className={d > 0 ? 'text-[#7ce098]' : 'text-[#eb7b71]'}>{lbl} {d > 0 ? `+${d}` : d}</span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      </AntiqueScrollPanel>
    </div>
  );
};
