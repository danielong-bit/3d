import React from 'react';
import { X } from 'lucide-react';
import { WARMTH_BY_ID, WARMTH_MEMORIES } from '../../data/warmthMemories';
import { useGameStore } from '../../store/gameStore';

interface WarmthMemoryModalProps {
  memoryId: string;
}

export const WarmthMemoryModal: React.FC<WarmthMemoryModalProps> = ({ memoryId }) => {
  const { state, closeOverlay } = useGameStore();
  const memory = WARMTH_BY_ID[memoryId];
  if (!memory) return null;

  const collectedCount = state.collectedWarmthIds.length;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4 md:p-6 pointer-events-auto"
      role="dialog"
      aria-label={memory.title}
    >
      <div
        className="parchment-scroll relative w-full max-w-[680px] max-h-[88vh] flex flex-col overflow-hidden"
        style={{
          borderRadius: '6px',
          boxShadow: '0 0 65px rgba(214, 158, 76, 0.22), 0 24px 60px rgba(0,0,0,0.88)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#a88452]/40 bg-[#17110c]">
          <div>
            <div className="text-[11px] text-[#c7a574] tracking-widest">
              《灵佛烟火志》第 <strong className="font-mono-num text-[#f0cf90]">{memory.indexNumber}</strong> / {WARMTH_MEMORIES.length} 则
              <span className="mx-2 text-[#69543c]">·</span>
              已收录 <strong className="font-mono-num text-[#f0cf90]">{collectedCount}</strong> / {WARMTH_MEMORIES.length}
            </div>
            <h2 className="text-[19px] font-bold tracking-wider text-[#f5e6ca] mt-0.5">
              {memory.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={closeOverlay}
            className="px-3 py-1.5 flex items-center gap-1.5 text-[12px] text-[#d6be96] border border-[#8f7047]/50 hover:border-[#d9b273] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={{ borderRadius: '3px' }}
          >
            <X className="w-3.5 h-3.5" />
            <span>收起手札 (ESC)</span>
          </button>
        </div>

        {/* Warm Amber Parchment Content */}
        <div className="flex-1 overflow-y-auto antique-scroll p-6 space-y-4">
          <div className="text-[12px] text-[#b89d76]">
            {memory.locationLabel}
            <span className="mx-2 text-[#6e583e]">·</span>
            {memory.objectType}
          </div>

          <blockquote className="px-4 py-3.5 bg-[#1b140d] border border-[#b88f54]/45 text-[15px] text-[#f2dba9] leading-relaxed">
            {memory.excerpt}
          </blockquote>

          <div className="space-y-3 text-[14px] leading-8 text-[#e7dbc6]">
            {memory.body.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          {/* Dark-Red Carved Republic-Era Stamp + Signature */}
          <div className="pt-3 flex items-center justify-end gap-4">
            <span className="text-[13px] tracking-[0.14em] text-[#cfa76b]">
              {memory.inscriptionDate}
            </span>
            <div
              className="px-2.5 py-1 border-2 border-[#a8312b] bg-[#2a0e0d] text-[#e6695e] text-[12px] font-bold tracking-[0.18em] select-none shrink-0"
              style={{ borderRadius: '2px' }}
            >
              {memory.stampText}
            </div>
          </div>

          {/* Lin Xiaozhan / Black Cat Poignant Chill Afterthought */}
          <div className="pt-4 border-t border-[#8f7047]/35 space-y-1.5">
            <div className="text-[12px] font-semibold tracking-widest text-[#d4a66a]">
              {memory.afterthoughtSpeaker}轻叹
            </div>
            <p className="text-[13px] leading-relaxed text-[#c7b398]">
              {memory.afterthought}
            </p>
          </div>

          {collectedCount >= 6 && (
            <div className="px-4 py-2.5 bg-[#23190f] border border-[#d6ab60]/55 text-[12px] text-[#f2d28e] tracking-wider">
              人间烟火已聚（{collectedCount}/10）——这份百年温情将成为第 5 幕唤醒真相的关键筹码。
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
