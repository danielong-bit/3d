import React from 'react';
import { X } from 'lucide-react';
import { WARMTH_BY_ID } from '../../data/warmthMemories';
import { useGameStore } from '../../store/gameStore';

interface WarmthMemoryModalProps {
  memoryId: string;
}

export const WarmthMemoryModal: React.FC<WarmthMemoryModalProps> = ({ memoryId }) => {
  const { closeOverlay } = useGameStore();
  const memory = WARMTH_BY_ID[memoryId];
  if (!memory) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4 md:p-6 pointer-events-auto"
      role="dialog"
      aria-label={memory.title}
    >
      <div
        className="parchment-scroll w-full max-w-[660px] max-h-[86vh] flex flex-col overflow-hidden"
        style={{ borderRadius: '6px' }}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#a88452]/35 bg-[#16100c]">
          <div>
            <div className="text-[11px] text-[#a88f6c] tracking-widest">
              过去的人间烟火气 · 已收录至《灵佛烟火志》
            </div>
            <h2 className="text-[19px] font-bold tracking-wider text-[#f2e2c4] mt-0.5">
              {memory.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={closeOverlay}
            className="px-3 py-1.5 flex items-center gap-1.5 text-[12px] text-[#d6be96] border border-[#8f7047]/50 hover:border-[#d9b273] transition-colors cursor-pointer"
            style={{ borderRadius: '3px' }}
          >
            <X className="w-3.5 h-3.5" />
            <span>返回长街 (ESC)</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto antique-scroll p-6 space-y-4">
          <div className="text-[12px] text-[#b39871]">
            {memory.locationLabel}
            <span className="mx-2">·</span>
            {memory.objectType}
          </div>

          <blockquote className="px-4 py-3 bg-[#140f0c] border border-[#8f7047]/35 text-[15px] text-[#ebd5ad] leading-relaxed">
            {memory.excerpt}
          </blockquote>

          <div className="space-y-3 text-[14px] leading-7 text-[#e3d7c3]">
            {memory.body.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          {/* Stark Republic-era signature that delivers the poignant chill */}
          <div className="pt-3 text-right text-[14px] font-semibold tracking-[0.16em] text-[#d8ae6a]">
            {memory.inscriptionDate}
          </div>

          <div className="pt-4 border-t border-[#8f7047]/30 text-[13px] leading-relaxed text-[#baa68b] italic">
            {memory.afterthought}
          </div>
        </div>
      </div>
    </div>
  );
};
