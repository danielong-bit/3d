import React, { useEffect, useState } from 'react';
import {
  NORMALIZED_FOOT_MARGIN,
  NORMALIZED_FRAME_SIZE,
  NormalizedSpriteSheet,
  getCachedNormalizedLinSheet,
  subscribeNormalizedLinSheet,
} from '../../engine/SpriteSheetNormalizer';

const ROW_LABELS = ['正面 R0', '右侧 R1', '背面 R2'] as const;
const FOOT_LINE_PCT = (NORMALIZED_FOOT_MARGIN / NORMALIZED_FRAME_SIZE) * 100;

/**
 * Self-check preview strip inside the [F9] DevConsole displaying all 3x4
 * normalized 256x256 transparent Lin Xiaozhan frames with a red foot baseline.
 */
export const SpritePreviewStrip: React.FC = () => {
  const [sheet, setSheet] = useState<NormalizedSpriteSheet | null>(() => getCachedNormalizedLinSheet());

  useEffect(() => subscribeNormalizedLinSheet(setSheet), []);

  return (
    <div className="mt-3 p-2.5 bg-[#120e0a] border border-[#8f7047]/45 rounded-[2px] space-y-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[#e8c688] font-semibold">林小盏 12 帧对齐自检预览条</span>
        <span className="text-[10px] font-mono-num text-[#a99374]">
          {sheet ? `256×256 · 统一比 ${(sheet.globalScale * 100).toFixed(0)}% (max ${sheet.maxDim}px)` : '等待精灵表载入…'}
        </span>
      </div>

      {sheet ? (
        <div className="space-y-1.5">
          {sheet.previewDataUrls.map((rowUrls, rIdx) => (
            <div key={rIdx} className="grid grid-cols-[44px_repeat(4,1fr)] gap-1 items-center">
              <span className="text-[10px] text-[#bda582] font-mono-num">{ROW_LABELS[rIdx]}</span>
              {rowUrls.map((dataUrl, cIdx) => {
                const box = sheet.boxes[rIdx]?.[cIdx];
                return (
                  <div
                    key={cIdx}
                    title={`R${rIdx}C${cIdx} 原包围盒 ${box?.w ?? 0}×${box?.h ?? 0}px`}
                    className="relative aspect-square rounded-[2px] overflow-hidden border border-[#6e5536]/55 bg-[repeating-conic-gradient(#1f1a15_0%_25%,#2b241d_0%_50%)] bg-[length:8px_8px]"
                  >
                    <img
                      src={dataUrl}
                      alt={`Lin R${rIdx}C${cIdx}`}
                      className="w-full h-full object-contain [image-rendering:pixelated] select-none pointer-events-none"
                    />
                    {/* Crisp blue center vertical guide (upper-body center-of-mass = x 128) */}
                    <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-sky-400/75" />
                    {/* Crisp red foot baseline at exact y = 252 / 256 */}
                    <div
                      className="pointer-events-none absolute inset-x-0 h-px bg-red-500/90"
                      style={{ bottom: `${FOOT_LINE_PCT}%` }}
                    />
                    <span className="pointer-events-none absolute top-0.5 left-1 text-[9px] font-mono-num text-[#d8c19e]/75">
                      {cIdx}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ) : (
        <div className="py-4 text-center text-[11px] text-[#8f7a5e]">
          尚未生成 12 帧归一化切图，进入游戏场景或拖入 3×4 绿底精灵表后自动展示。
        </div>
      )}
    </div>
  );
};
