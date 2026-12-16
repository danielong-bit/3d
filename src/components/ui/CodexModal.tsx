import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';
import { WARMTH_MEMORIES } from '../../data/warmthMemories';
import { ITEM_CATALOG } from '../../data/questsAndGates';

export const CodexModal: React.FC = () => {
  const { state, closeOverlay } = useGameStore();
  const [tab, setTab] = useState<'warmth' | 'bag'>('warmth');
  const [flippedIds, setFlippedIds] = useState<string[]>([]);

  const toggleFlip = (id: string) => {
    setFlippedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const collectedSet = new Set(state.collectedWarmthIds);
  const ownedItems = state.inventoryIds.map((id) => ITEM_CATALOG[id]).filter(Boolean);
  const keyItems = ownedItems.filter((i) => i.category === 'key');
  const clueItems = ownedItems.filter((i) => i.category === 'clue');

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4 md:p-6 pointer-events-auto"
      role="dialog"
      aria-label="灵佛烟火志与行囊图鉴"
    >
      <div
        className="parchment-scroll w-full max-w-[920px] max-h-[86vh] flex flex-col overflow-hidden"
        style={{ borderRadius: '6px' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#a88452]/35 bg-[#16100c]">
          <div className="flex items-center gap-6">
            <h2 className="text-[19px] font-bold tracking-[0.18em] text-[#ecd7b2] whitespace-nowrap">
              典籍图鉴
            </h2>
            <div className="flex items-center gap-1 p-1 bg-[#0e0a08] border border-[#6e5538]/45 rounded">
              <button
                type="button"
                onClick={() => setTab('warmth')}
                className={`px-3.5 py-1 text-[12px] tracking-wider transition-colors whitespace-nowrap cursor-pointer ${
                  tab === 'warmth'
                    ? 'bg-[#31241a] text-[#f3dfb9]'
                    : 'text-[#9e8969] hover:text-[#dfd0b8]'
                }`}
              >
                灵佛烟火志 ({state.collectedWarmthIds.length}/{WARMTH_MEMORIES.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('bag')}
                className={`px-3.5 py-1 text-[12px] tracking-wider transition-colors whitespace-nowrap cursor-pointer ${
                  tab === 'bag'
                    ? 'bg-[#31241a] text-[#f3dfb9]'
                    : 'text-[#9e8969] hover:text-[#dfd0b8]'
                }`}
              >
                行囊典物 ({ownedItems.length})
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={closeOverlay}
            className="px-3 py-1.5 flex items-center gap-1.5 text-[12px] text-[#d6be96] border border-[#8f7047]/50 hover:border-[#d9b273] transition-colors whitespace-nowrap cursor-pointer"
            style={{ borderRadius: '3px' }}
          >
            <X className="w-3.5 h-3.5" />
            <span>合卷 (ESC)</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto antique-scroll p-6">
          {tab === 'warmth' ? (
            <div className="space-y-5">
              <p className="text-[13px] text-[#b8a180] leading-relaxed">
                《灵佛烟火志》记叙灵佛镇尘封百年的市井温情。这些残碑木牌不受主线封锁，皆停笔于民国年间——人已作古，唯余一缕旧日热气。
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {WARMTH_MEMORIES.map((mem) => {
                  const found = collectedSet.has(mem.id);
                  return (
                    <article
                      key={mem.id}
                      className={`p-5 border transition-colors ${
                        found
                          ? 'bg-[#1d1611] border-[#a88452]/45'
                          : 'bg-[#140f0c] border-[#4e3e2d]/40 opacity-70'
                      }`}
                      style={{ borderRadius: '4px' }}
                    >
                      <div className="text-[11px] text-[#9b8463] mb-1">
                        {mem.locationLabel}
                        <span className="mx-1.5">·</span>
                        {found ? mem.objectType : '尚未收录'}
                      </div>
                      <h3 className="text-[16px] font-semibold text-[#f1e1c4] tracking-wide mb-2">
                        {found ? mem.title : '未辨之旧日遗物'}
                      </h3>
                      {found ? (
                        <>
                          <p className="text-[13px] text-[#d7c6ab] leading-relaxed mb-3">
                            {mem.excerpt}
                          </p>
                          <div className="text-[12px] text-[#cfa76e] mb-2">
                            {mem.inscriptionDate}
                          </div>
                          <p className="text-[12px] text-[#a9967a] leading-relaxed border-t border-[#755c3c]/30 pt-2.5">
                            {mem.afterthought}
                          </p>
                        </>
                      ) : (
                        <p className="text-[12px] text-[#7c6a52] leading-relaxed">
                          前往对应街巷调查路边旧碑或木牌（按 E 交互），即可将此段民国烟火收录入志。
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Page 1: 关键信物 */}
              <section>
                <h3 className="text-[14px] font-semibold tracking-widest text-[#dfc086] pb-2 mb-3 border-b border-[#8f7047]/35">
                  第一页 · 随身器物与信物
                </h3>
                <div className="space-y-3">
                  {keyItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 bg-[#1c1510] border border-[#8f7047]/35 flex gap-3.5"
                      style={{ borderRadius: '4px' }}
                    >
                      <div className="w-11 h-11 shrink-0 bg-[#120d0a] border border-[#b89259]/55 flex items-center justify-center text-[20px] font-bold text-[#e3c07e]">
                        {item.iconGlyph}
                      </div>
                      <div>
                        <div className="text-[14px] font-semibold text-[#f1e3ca]">{item.name}</div>
                        <p className="text-[12px] text-[#bfa989] leading-relaxed mt-1">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Page 2: 民俗线索 */}
              <section>
                <h3 className="text-[14px] font-semibold tracking-widest text-[#e29584] pb-2 mb-3 border-b border-[#8f7047]/35">
                  第二页 · 民俗残卷与线索
                </h3>
                {clueItems.length === 0 ? (
                  <p className="text-[13px] text-[#8d795d] py-6">
                    暂未寻得纸质残卷。请调查【① 主要大街】小巷中的法线暗墙。
                  </p>
                ) : (
                  <div className="space-y-3">
                    {clueItems.map((item) => {
                      const isFlipped = flippedIds.includes(item.id);
                      return (
                        <div
                          key={item.id}
                          className="p-4 bg-[#221413] border border-[#a84a40]/45 flex gap-3.5"
                          style={{ borderRadius: '4px' }}
                        >
                          <div className="w-11 h-11 shrink-0 bg-[#140b0b] border border-[#c76458]/55 flex items-center justify-center text-[20px] font-bold text-[#e59882]">
                            {item.iconGlyph}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <div className="text-[14px] font-semibold text-[#f5ddd6]">
                                {item.name}
                              </div>
                              {item.spiritNote && (
                                <button
                                  type="button"
                                  onClick={() => toggleFlip(item.id)}
                                  className="px-2 py-0.5 text-[11px] border border-[#c76458]/60 text-[#f0b4a8] hover:bg-[#3a1a19] transition-colors cursor-pointer whitespace-nowrap"
                                  style={{ borderRadius: '2px' }}
                                >
                                  {isFlipped ? '翻回正面' : '翻转细查'}
                                </button>
                              )}
                            </div>
                            <p className="text-[12px] text-[#d1b0a7] leading-relaxed mt-1">
                              {item.description}
                            </p>
                            {item.spiritNote && isFlipped && (
                              <div className="mt-2 p-2 bg-[#160a0b] border border-[#b53e35]/60 text-[12px] text-[#f59c8e]">
                                {item.spiritNote}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
