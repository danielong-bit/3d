import React from 'react';
import { useGameStore } from '../../store/gameStore';
import { AntiqueScrollPanel } from './AntiqueScrollPanel';

export const DialogueBox: React.FC = () => {
  const { state, showDialogue } = useGameStore();
  if (!state.dialogue) return null;

  const { speaker, text, secondaryNote, isCatWarning, isSpiritTruth } = state.dialogue;

  return (
    <div
      className="fixed bottom-[96px] left-1/2 -translate-x-1/2 z-30 w-[min(740px,92vw)] pointer-events-auto"
      role="dialog"
      aria-label={speaker}
    >
      <AntiqueScrollPanel
        onClick={() => showDialogue(null)}
        variant={isCatWarning || isSpiritTruth ? 'crimson' : 'bronze'}
        className="px-6 py-4 cursor-pointer transition-colors"
      >
        <div className="flex items-center justify-between gap-4 mb-2">
          <h3
            className={`text-[14px] font-semibold tracking-widest ${
              isCatWarning || isSpiritTruth ? 'text-[#e89488]' : 'text-[#e5c487]'
            }`}
          >
            {speaker}
          </h3>
          <span className="text-[11px] text-[#9c8667] whitespace-nowrap">
            按 E / 空格或点击关闭
          </span>
        </div>

        <p className="text-[15px] leading-relaxed text-[#efe5d5] tracking-wide">{text}</p>

        {secondaryNote && (
          <p className="mt-2.5 pt-2.5 border-t border-[#9c4239]/40 text-[13px] leading-relaxed text-[#e6a194]">
            {secondaryNote}
          </p>
        )}
      </AntiqueScrollPanel>
    </div>
  );
};
