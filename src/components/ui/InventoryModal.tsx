import React, { useMemo, useState } from 'react';
import { X, Shield } from 'lucide-react';
import { ItemIcon } from './ItemIcon';
import { useGameStore } from '../../store/gameStore';
import { CONSUMABLE_CATALOG, CONSUMABLE_LIST } from '../../data/itemsAndEquipment';
import { ITEM_CATALOG } from '../../data/questsAndGates';
import { audioSynth } from '../../engine/audioSynth';
import { AntiqueScrollPanel } from './AntiqueScrollPanel';

export const InventoryModal: React.FC = () => {
  const { state, dispatch, closeOverlay, openOverlay } = useGameStore();
  const [page, setPage] = useState<'consumables' | 'quest'>('consumables');
  const [selectedId, setSelectedId] = useState<string>('cons_coarse_tea');
  const [inspectExpanded, setInspectExpanded] = useState(false);

  const ownedConsumables = useMemo(() => CONSUMABLE_LIST.filter((c) => (state.consumables[c.id] ?? 0) > 0), [state.consumables]);
  const ownedQuestItems = useMemo(() => state.inventoryIds.map((id) => ITEM_CATALOG[id]).filter(Boolean), [state.inventoryIds]);

  const activeConsumable = page === 'consumables' ? CONSUMABLE_CATALOG[selectedId] ?? ownedConsumables[0] ?? CONSUMABLE_LIST[0] : null;
  const activeQuestItem = page === 'quest' ? ITEM_CATALOG[selectedId] ?? ownedQuestItems[0] ?? null : null;

  const handleTabSwitch = (nextPage: 'consumables' | 'quest') => {
    setPage(nextPage);
    setInspectExpanded(false);
    setSelectedId(nextPage === 'consumables' ? ownedConsumables[0]?.id ?? CONSUMABLE_LIST[0].id : ownedQuestItems[0]?.id ?? '');
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3 md:p-6 pointer-events-auto" role="dialog" aria-label="双页行囊背包">
      <AntiqueScrollPanel sealText="囊" className="w-[min(1080px,94vw)] h-[min(690px,88vh)] flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-[#a88452]/35 bg-[#150f0b]/92 shrink-0">
          <div className="flex items-center gap-6">
            <h2 className="text-[19px] font-bold tracking-[0.2em] text-[#f0dcb7] whitespace-nowrap">随身行囊</h2>
            <div className="flex items-center gap-1 p-1 bg-[#0d0907] border border-[#6e5638]/55 rounded">
              {([['consumables', `消耗品 (${ownedConsumables.length}/24)`], ['quest', `任务道具 (${ownedQuestItems.length})`]] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleTabSwitch(id)}
                  className={`px-4 py-1.5 text-[12px] tracking-wider transition-colors whitespace-nowrap cursor-pointer ${page === id ? 'bg-[#342519] text-[#f7e4c1] font-semibold' : 'text-[#9e8969] hover:text-[#e6d5b8]'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => openOverlay({ type: 'equipment' })} className="px-3 py-1.5 flex items-center gap-1.5 text-[12px] text-[#e6ca96] border border-[#8f7047]/55 hover:border-[#dfb870] rounded-[3px] whitespace-nowrap cursor-pointer">
              <Shield className="w-3.5 h-3.5" /><span>切换装备 [C]</span>
            </button>
            <button type="button" onClick={closeOverlay} className="px-3 py-1.5 flex items-center gap-1.5 text-[12px] text-[#d6be96] border border-[#8f7047]/50 hover:border-[#d9b273] rounded-[3px] whitespace-nowrap cursor-pointer">
              <X className="w-3.5 h-3.5" /><span>合上行囊 (I / ESC)</span>
            </button>
          </div>
        </div>

        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-y-auto">
          <div className="flex-1 max-lg:min-h-[310px] p-5 overflow-y-auto antique-scroll bg-[#120d0a]/35">
            {page === 'consumables' ? (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                {Array.from({ length: 24 }, (_, idx) => ownedConsumables[idx] ?? null).map((item, idx) => {
                  const count = item ? state.consumables[item.id] ?? 0 : 0;
                  const quickIdx = item ? state.quickConsumableSlots.indexOf(item.id) : -1;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!item}
                      onClick={() => { if (item) { setSelectedId(item.id); setInspectExpanded(false); } }}
                      className={`relative aspect-square p-2 flex flex-col items-center justify-center rounded-[4px] transition-colors ${
                        item ? (activeConsumable?.id === item.id ? 'bg-[#2c2016] border border-[#e3be7a] cursor-pointer' : 'bg-[#1a130e] border border-[#6e5638]/55 hover:border-[#c49d5e] cursor-pointer') : 'bg-[#110c09]/50 border border-[#3a2d20]/40 cursor-default'
                      }`}
                    >
                      {item ? (
                        <>
                          {quickIdx >= 0 && <span className="font-mono-num absolute top-1 left-1.5 text-[10px] text-[#e6c484] font-semibold">[{quickIdx + 1}]</span>}
                          <span className="text-[22px] font-bold text-[#ebd09c] leading-none"><ItemIcon id={item.id} size={38} /></span>
                          <span className="text-[11px] text-[#d6c2a2] mt-1.5 truncate w-full text-center">{item.shortLabel}</span>
                          <span className="font-mono-num absolute bottom-1 right-1.5 text-[11px] text-[#cfa76e]">×{count}</span>
                        </>
                      ) : <span className="text-[11px] text-[#3a2d20]">—</span>}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ownedQuestItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => { setSelectedId(item.id); setInspectExpanded(false); }}
                    className={`p-3.5 text-left flex items-center gap-3.5 rounded-[4px] transition-colors cursor-pointer ${activeQuestItem?.id === item.id ? 'bg-[#2b1f16] border border-[#e3be7a]' : 'bg-[#1a130e] border border-[#6e5638]/50 hover:border-[#c49d5e]'}`}
                  >
                    <div className="w-12 h-12 shrink-0 bg-[#120d0a] border border-[#9e7d4e]/55 flex items-center justify-center text-[22px] font-bold text-[#ebd09c]">
                      <ItemIcon id={item.id} size={38} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold text-[#f3e3c6] truncate">{item.name}</div>
                      <div className="text-[11px] text-[#a89270] mt-0.5">{item.category === 'key' ? '关键信物' : '民俗线索'}{item.spiritNote ? ' · 可翻转细查' : ''}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <aside className="w-full lg:w-[360px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#a88452]/30 bg-[#16100c]/50 p-5 flex flex-col justify-between gap-4 overflow-y-auto antique-scroll">
            {page === 'consumables' && activeConsumable ? (
              <>
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <div className="w-20 h-20 shrink-0 overflow-hidden border border-[#a88452]/55 bg-[#120d0a] rounded-[4px]"><ItemIcon id={activeConsumable.id} size={78} /></div>
                    <div className="min-w-0">
                      <div className="text-[11px] text-[#bfa57d] tracking-wider">{activeConsumable.categoryTag}</div>
                      <h3 className="text-[18px] font-bold text-[#f4e4c7] mt-0.5">{activeConsumable.name}</h3>
                      <div className="text-[12px] text-[#cfa76e] font-mono-num mt-1">当前持有：{state.consumables[activeConsumable.id] ?? 0}</div>
                    </div>
                  </div>
                  <div className="h-px bg-[#8f7047]/30" />
                  <div>
                    <div className="text-[11px] text-[#a8906e] mb-1">器物效用</div>
                    <p className="text-[13px] leading-relaxed text-[#ecdcb8]">{activeConsumable.effectSummary}</p>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#a8906e] mb-1">民俗考据</div>
                    <p className="text-[12px] leading-relaxed text-[#bfa989]">{activeConsumable.lore}</p>
                  </div>
                  {inspectExpanded && (
                    <div className="p-3 bg-[#120d0a] border border-[#8f7047]/45 text-[12px] text-[#d6c2a0] leading-relaxed">
                      详细检视：物品保存完好，携于身侧按数字键 1–4 可随时在 2.5D 镇域探索中快速取用。
                    </div>
                  )}
                </div>
                <div className="space-y-2.5 pt-3 border-t border-[#8f7047]/30">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={(state.consumables[activeConsumable.id] ?? 0) <= 0}
                      onClick={() => {
                        if ((state.consumables[activeConsumable.id] ?? 0) <= 0) return audioSynth.playChime('locked');
                        audioSynth.playChime('unlock');
                        dispatch({ type: 'USE_CONSUMABLE', consumableId: activeConsumable.id });
                      }}
                      className="py-2 px-3 text-[13px] font-semibold tracking-widest text-[#19110a] bg-[#cfa45f] hover:bg-[#e4bc76] disabled:opacity-40 rounded-[3px] cursor-pointer"
                    >
                      立即使用
                    </button>
                    <button type="button" onClick={() => setInspectExpanded((v) => !v)} className="py-2 px-3 text-[13px] tracking-wider text-[#e8d5b3] bg-[#221912] border border-[#8f7047]/60 hover:border-[#dfb870] rounded-[3px] cursor-pointer">
                      {inspectExpanded ? '收起检视' : '详细检视'}
                    </button>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#a8906e] mb-1.5">装入底部快捷栏（按 1–4 使用）</div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[0, 1, 2, 3].map((slotIdx) => (
                        <button
                          key={slotIdx}
                          type="button"
                          onClick={() => { audioSynth.playChime('paper'); dispatch({ type: 'ASSIGN_QUICK_SLOT', slotIndex: slotIdx, consumableId: activeConsumable.id }); }}
                          className={`py-1.5 font-mono-num text-[11px] border rounded-[2px] transition-colors cursor-pointer ${
                            state.quickConsumableSlots[slotIdx] === activeConsumable.id ? 'bg-[#362619] border-[#e6c484] text-[#fff1d4]' : 'bg-[#120d0a] border-[#6e5638]/55 text-[#c7b190] hover:border-[#cfa76e]'
                          }`}
                        >
                          槽位 {slotIdx + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            ) : activeQuestItem ? (
              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="w-20 h-20 shrink-0 overflow-hidden border border-[#a88452]/55 bg-[#120d0a] rounded-[4px]"><ItemIcon id={activeQuestItem.id} size={78} /></div>
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#bfa57d] tracking-wider">{activeQuestItem.category === 'key' ? '任务道具 · 关键信物' : '任务道具 · 民俗线索'}</div>
                    <h3 className="text-[18px] font-bold text-[#f4e4c7] mt-0.5">{activeQuestItem.name}</h3>
                  </div>
                </div>
                <div className="h-px bg-[#8f7047]/30" />
                <p className="text-[13px] leading-relaxed text-[#e3d4bc]">{activeQuestItem.description}</p>
                {activeQuestItem.spiritNote && (
                  <div className="space-y-2">
                    <button type="button" onClick={() => setInspectExpanded((v) => !v)} className="w-full py-2 px-3 text-[12px] tracking-widest text-[#f2bfb5] bg-[#291314] border border-[#b5483e]/65 hover:border-[#e67367] rounded-[3px] cursor-pointer">
                      {inspectExpanded ? '翻回正面' : '详细检视 · 翻转查看背面暗纹'}
                    </button>
                    {inspectExpanded && <div className="p-3 bg-[#1b0b0c] border border-[#c44b40]/60 text-[13px] text-[#f5a498] leading-relaxed">{activeQuestItem.spiritNote}</div>}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-[13px] text-[#8d795c] py-8 text-center">当前页暂无物品</div>
            )}
          </aside>
        </div>

        <div className="px-6 py-3 border-t border-[#a88452]/30 bg-[#140e0b] flex flex-wrap items-center justify-between gap-4 text-[12px] text-[#c7b190]">
          <div className="flex items-center gap-5">
            <span>民国铜钱：<strong className="font-mono-num text-[#e8c688]">{state.coins}</strong> 文</span>
            <span className="text-[#5e4c36]">·</span>
            <span>往生冥纸：<strong className="font-mono-num text-[#d8a296]">{state.hellNotes}</strong> 叠</span>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-[#a89270]">
            <span>命火 <strong className="font-mono-num text-[#e39388]">{Math.round(state.hp)}/{state.maxHp}</strong></span>
            <span>·</span>
            <span>阳火 <strong className="font-mono-num text-[#e8c688]">{Math.round(state.yang)}/{state.maxYang}</strong></span>
            <span>·</span>
            <span>心智 <strong className="font-mono-num text-[#98bcc4]">{Math.round(state.sanity)}/{state.maxSanity}</strong></span>
          </div>
        </div>
      </AntiqueScrollPanel>
    </div>
  );
};
