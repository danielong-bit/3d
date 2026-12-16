import React from 'react';
import { useGameStore } from '../../store/gameStore';

export const BloodSealCeremony: React.FC = () => {
  const { state, dispatch } = useGameStore();
  if (!state.ceremony) return null;

  const { sealNumber, title, subtitle, consequence } = state.ceremony;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-6 pointer-events-auto"
      role="dialog"
      aria-label={title}
    >
      <div
        className="bronze-panel-crimson w-full max-w-[620px] p-8 text-center flex flex-col items-center gap-5"
        style={{ borderRadius: '6px' }}
      >
        {/* Ritual Cracked Seal Medallion */}
        <div className="relative w-24 h-24 rounded-full border-2 border-[#d94d41] bg-[#2a0c0e] flex items-center justify-center shadow-[0_0_45px_rgba(217,77,65,0.45)]">
          <span className="text-[36px] font-bold text-[#f7b4a6] tracking-widest">封</span>
          {/* Diagonal shatter crack */}
          <span className="absolute w-[108%] h-[2px] bg-[#ffcf9e] rotate-[34deg]" />
        </div>

        <div>
          <div className="text-[12px] tracking-[0.28em] text-[#e0897d] mb-1">
            古刹血封异变演出 · 第 {sealNumber} 印碎裂
          </div>
          <h2 className="text-[26px] font-bold tracking-[0.22em] text-[#f7e2c4]">{title}</h2>
          <p className="text-[14px] text-[#e3b18a] tracking-widest mt-1.5">{subtitle}</p>
        </div>

        <p className="text-[14px] leading-relaxed text-[#ebd9c7] max-w-[480px] border-y border-[#a8463e]/40 py-4">
          {consequence}
        </p>

        <button
          type="button"
          onClick={() => dispatch({ type: 'SHOW_CEREMONY', ceremony: null })}
          className="px-8 py-2.5 text-[13px] font-semibold tracking-[0.22em] text-[#fcebd8] bg-[#7d221c] border border-[#e3a871] hover:bg-[#992a23] transition-colors cursor-pointer"
          style={{ borderRadius: '3px' }}
        >
          提灯继续前行
        </button>
      </div>
    </div>
  );
};
