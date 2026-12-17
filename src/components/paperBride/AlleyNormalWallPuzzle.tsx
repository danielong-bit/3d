import React, { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { audioSynth } from '../../engine/audioSynth';

interface AlleyNormalWallPuzzleProps {
  isSpiritVision: boolean;
  onNarrative: (text: string) => void;
}

const CARVINGS = [
  { id: 'carve_1', x: 225, y: 165, lampX: 165, lampY: 135, lines: ['民国廿四年', '全镇押名'], discoverNote: '油灯斜照砖缝，墙面浮现阴刻字迹：“民国廿四年，全镇押名”！' },
  { id: 'carve_2', x: 455, y: 285, lampX: 395, lampY: 250, lines: ['许愿必应', '以魂抵债'], discoverNote: '凹陷砖面显出惨烈血刻：“许愿必应，以魂抵债”！' },
  { id: 'carve_3', x: 685, y: 175, lampX: 745, lampY: 145, lines: ['名册藏砖', '往生纸扎'], discoverNote: '东侧残砖显影：“名册藏砖，往生纸扎”——三处阴刻已尽数照出，正中暗砖发出松动声响！' },
];

const BRICKS = Array.from({ length: 10 }, (_, r) =>
  Array.from({ length: 11 }, (_, c) => {
    const seed = Math.sin(r * 31.7 + c * 17.3) * 0.5 + 0.5;
    return { x: (r % 2 === 0 ? 0 : -45) + c * 92, y: r * 48, w: 88, h: 44, shade: 34 + Math.floor(seed * 24) };
  })
).flat();

export const AlleyNormalWallPuzzle: React.FC<AlleyNormalWallPuzzleProps> = ({ isSpiritVision, onNarrative }) => {
  const { state, dispatch } = useGameStore();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lampPosRef = useRef({ x: 140, y: 340 });
  const chargeRef = useRef<Record<string, number>>({ carve_1: 0, carve_2: 0, carve_3: 0 });
  const alreadyHasLedger = state.inventoryIds.includes('item_wish_ledger_page');

  const [foundIds, setFoundIds] = useState<string[]>(alreadyHasLedger ? CARVINGS.map((c) => c.id) : []);
  const foundRef = useRef(foundIds);
  foundRef.current = foundIds;

  useEffect(() => {
    onNarrative(alreadyHasLedger
      ? '三处阴刻已照出，暗砖里的【镇民许愿名册残页】已收进行囊。现在可前往⑤林家老宅与⑥纸扎铺深入调查。'
      : '移动鼠标操控【老式油灯】，斜照青砖墙面寻找 3 处凹陷阴刻（在光斑映亮刻字处稍作停留即可显影）。');
  }, [alreadyHasLedger, onNarrative]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let rafId = 0;

    const render = (now: number) => {
      const { x: lx, y: ly } = lampPosRef.current;
      const flicker = Math.sin(now * 0.012) * 8 + Math.sin(now * 0.023) * 4;
      ctx.fillStyle = isSpiritVision ? '#12080a' : '#111214';
      ctx.fillRect(0, 0, 900, 480);

      for (const b of BRICKS) {
        const dx = lx - (b.x + b.w * 0.5);
        const dy = ly - (b.y + b.h * 0.5);
        const atten = Math.max(0, 1 - Math.hypot(dx, dy) / (255 + flicker));
        const r = Math.min(255, Math.floor(b.shade * (isSpiritVision ? 0.55 : 0.4) + atten * (isSpiritVision ? 175 : 165)));
        const g = Math.min(255, Math.floor(b.shade * (isSpiritVision ? 0.25 : 0.42) + atten * (isSpiritVision ? 58 : 122)));
        const bl = Math.min(255, Math.floor(b.shade * (isSpiritVision ? 0.28 : 0.46) + atten * (isSpiritVision ? 52 : 76)));
        ctx.fillStyle = `rgb(${r},${g},${bl})`;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        if (atten > 0.08) {
          ctx.strokeStyle = isSpiritVision ? `rgba(235,92,76,${atten * 0.5})` : `rgba(255,214,140,${atten * 0.55})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          const ex = dx > 0 ? b.x + b.w : b.x;
          const ey = dy > 0 ? b.y + b.h : b.y;
          ctx.moveTo(ex, b.y);
          ctx.lineTo(ex, b.y + b.h);
          ctx.moveTo(b.x, ey);
          ctx.lineTo(b.x + b.w, ey);
          ctx.stroke();
        }
      }

      for (const c of CARVINGS) {
        const isFound = foundRef.current.includes(c.id);
        const dOpt = Math.hypot(lx - c.lampX, ly - c.lampY);
        const dCarve = Math.hypot(lx - c.x, ly - c.y);
        if (!isFound) {
          if (dOpt < 98 || dCarve < 82) {
            chargeRef.current[c.id] = Math.min(1, (chargeRef.current[c.id] ?? 0) + 0.028);
            if (chargeRef.current[c.id] >= 1) {
              audioSynth.playChime('unlock');
              const next = [...foundRef.current, c.id];
              foundRef.current = next;
              setFoundIds(next);
              onNarrative(c.discoverNote);
            }
          } else {
            chargeRef.current[c.id] = Math.max(0, (chargeRef.current[c.id] ?? 0) - 0.008);
          }
          if (dCarve < 185) {
            ctx.strokeStyle = `rgba(232,184,102,${(1 - dCarve / 185) * 0.45})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(c.x, c.y, 44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (chargeRef.current[c.id] ?? 0));
            ctx.stroke();
          }
        }
        const reveal = isFound ? 1 : Math.max(chargeRef.current[c.id] ?? 0, Math.max(0, 1 - dCarve / 170) * 0.55);
        if (reveal > 0.08) {
          ctx.save();
          ctx.font = 'bold 24px "Noto Serif SC", serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const sx = (c.x - lx) * 0.025;
          const sy = (c.y - ly) * 0.025;
          c.lines.forEach((line, li) => {
            const ty = c.y - 16 + li * 34;
            ctx.fillStyle = `rgba(8,5,4,${reveal * 0.9})`;
            ctx.fillText(line, c.x + sx, ty + sy);
            ctx.fillStyle = isFound || isSpiritVision ? `rgba(218,72,58,${reveal * 0.95})` : `rgba(238,198,134,${reveal * 0.85})`;
            ctx.fillText(line, c.x, ty);
          });
          ctx.restore();
        }
      }

      if (foundRef.current.length >= 3) {
        ctx.save();
        ctx.strokeStyle = '#e8ba6b';
        ctx.lineWidth = 3;
        ctx.fillStyle = alreadyHasLedger ? '#181210' : '#2c1e16';
        ctx.fillRect(390, 145, 120, 74);
        ctx.strokeRect(390, 145, 120, 74);
        ctx.fillStyle = alreadyHasLedger ? '#8c7a62' : '#f2d9a8';
        ctx.font = 'bold 16px "Noto Serif SC", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(alreadyHasLedger ? '暗格已取空' : '点击取出名册残页', 450, 182);
        ctx.restore();
      }

      const grad = ctx.createRadialGradient(lx, ly, 8, lx, ly, 235 + flicker);
      grad.addColorStop(0, isSpiritVision ? 'rgba(255,148,112,0.36)' : 'rgba(255,224,150,0.34)');
      grad.addColorStop(0.48, isSpiritVision ? 'rgba(186,46,38,0.14)' : 'rgba(212,138,54,0.12)');
      grad.addColorStop(1, isSpiritVision ? 'rgba(8,4,5,0.84)' : 'rgba(8,7,6,0.86)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 900, 480);

      ctx.fillStyle = '#fff5cc';
      ctx.beginPath();
      ctx.arc(lx, ly, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(232,184,96,0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(lx, ly, 14, 0, Math.PI * 2);
      ctx.stroke();

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [isSpiritVision, alreadyHasLedger, onNarrative]);

  const toCanvas = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) * 900) / rect.width, y: ((e.clientY - rect.top) * 480) / rect.height };
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (foundIds.length < 3 || alreadyHasLedger) return;
    const { x, y } = toCanvas(e);
    if (x >= 380 && x <= 520 && y >= 135 && y <= 225) {
      audioSynth.playChime('unlock');
      dispatch({ type: 'ADD_ITEMS', itemIds: ['item_wish_ledger_page'], toast: '获得第 1 幕关键信物【镇民许愿名册残页】！已推进至第 2 幕' });
      dispatch({ type: 'COMPLETE_PUZZLE', puzzleId: 'alley_normal_wall', advanceActTo: 2 });
      onNarrative('暗砖应声滑落！你取得【镇民许愿名册残页】——主线推进至第 2 幕，⑤林家老宅与⑥纸扎铺的室内调查现已解除封锁！');
    }
  };

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center p-4">
      <div className="absolute top-3 left-4 z-10 text-[12px] text-[#d9c196] bg-[#140e0b]/90 px-3 py-1.5 border border-[#8f7047]/45">
        油灯斜照显影进度：<strong className="font-mono-num text-[#f0cb83]">{foundIds.length} / 3</strong>
      </div>
      <canvas
        ref={canvasRef}
        width={900}
        height={480}
        onMouseMove={(e) => { lampPosRef.current = toCanvas(e); }}
        onClick={handleCanvasClick}
        className="w-full max-w-[860px] aspect-[15/8] border border-[#8f7047]/50 cursor-none"
      />
    </div>
  );
};
