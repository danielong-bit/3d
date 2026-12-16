import React, { useEffect, useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { audioSynth } from '../../engine/audioSynth';

interface PaperShopPuzzleProps {
  isSpiritVision: boolean;
  onNarrative: (text: string) => void;
}

interface CounterFigure {
  id: 'sun' | 'boy_left' | 'bride_center' | 'boy_right';
  name: string;
  role: string;
  depthCm: string;
  depthNote: string;
  isLivingAnomaly: boolean;
  robeColor: string;
}

const FIGURES: CounterFigure[] = [
  {
    id: 'sun',
    name: '孙掌柜',
    role: '柜台账房先生',
    depthCm: '0.02 cm',
    depthNote: '完全扁平如薄宣纸，毫无血肉厚度！',
    isLivingAnomaly: false,
    robeColor: '#3d342d',
  },
  {
    id: 'boy_left',
    name: '青衣纸童',
    role: '左侧扎纸摆件',
    depthCm: '0.05 cm',
    depthNote: '空心竹篾糊纸，死寂无息。',
    isLivingAnomaly: false,
    robeColor: '#2c4f44',
  },
  {
    id: 'bride_center',
    name: '红嫁衣纸人',
    role: '中央陈列纸人',
    depthCm: '18.6 cm',
    depthNote: '异常立体起伏！胸腔竟在微弱呼吸，瞳孔正缓缓转向你！',
    isLivingAnomaly: true,
    robeColor: '#7a201f',
  },
  {
    id: 'boy_right',
    name: '提灯纸童',
    role: '右侧扎纸摆件',
    depthCm: '0.04 cm',
    depthNote: '纸糊竹架，一戳即破。',
    isLivingAnomaly: false,
    robeColor: '#3a4152',
  },
];

// Stage 2: 5-node Red Thread Cinnabar Array (Order from Wish Ledger: 乾 → 离 → 震 → 坎 → 坤)
interface ArrayNode {
  id: string;
  label: string;
  sub: string;
  x: number;
  y: number;
}

const ARRAY_NODES: ArrayNode[] = [
  { id: 'qian', label: '乾', sub: '天', x: 300, y: 58 },
  { id: 'li', label: '离', sub: '火', x: 485, y: 155 },
  { id: 'zhen', label: '震', sub: '雷', x: 425, y: 318 },
  { id: 'kan', label: '坎', sub: '水', x: 175, y: 318 },
  { id: 'kun', label: '坤', sub: '地', x: 115, y: 155 },
];
const TARGET_SEQ = ['qian', 'li', 'zhen', 'kan', 'kun'];

/**
 * 第 2 幕 B · ⑥纸扎铺双阶段特写
 * Stage 1: Depth / Spirit Vision counterfeit detection (Shopkeeper Sun is 0.02cm paper-thin while
 *          the center bride effigy breathes with 18.6cm living depth & tracking eyes -> horror shake!)
 * Stage 2: 5-node Red Thread Cinnabar Array workbench (乾→离→震→坎→坤 + Cinnabar Stamp) ->
 *          awards 【生锈铁钥匙】 & 【朱砂黄符】, advances to Act 3!
 */
export const PaperShopPuzzle: React.FC<PaperShopPuzzleProps> = ({
  isSpiritVision,
  onNarrative,
}) => {
  const { state, dispatch } = useGameStore();
  const alreadySolved = state.inventoryIds.includes('item_rusty_iron_key');

  const [stage, setStage] = useState<1 | 2>(alreadySolved ? 2 : 1);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);

  // Stage 2 state
  const [linkedNodes, setLinkedNodes] = useState<string[]>(alreadySolved ? TARGET_SEQ : []);
  const [stamped, setStamped] = useState<boolean>(alreadySolved);

  useEffect(() => {
    if (stage === 1) {
      onNarrative(
        '柜台后立着孙掌柜与三尊笑脸纸人。按 [Q] 开启灵视/深度检视，移动鼠标测探各人的真实深度波纹，指认出唯一拥有“活人起伏”的异常纸人！'
      );
    } else {
      onNarrative(
        alreadySolved
          ? '红线朱砂阵已成，暗匣中的【生锈铁钥匙】与【朱砂黄符】已收齐。现可前往③古镇学校西侧开启封锁铁门！'
          : '后方工作台摆着五方扎纸钉位。依《许愿名册残页》阵序（乾→离→震→坎→坤）依次连结红线，再点击朱砂木印盖章破匣！'
      );
    }
  }, [stage, alreadySolved, onNarrative]);

  const handleExposeFigure = (fig: CounterFigure) => {
    if (!isSpiritVision) {
      audioSynth.playChime('locked');
      onNarrative('肉眼看去孙掌柜笑容可掬，纸人一动不动。请先按 [Q] 开启灵视/深度检视模式再行辨伪！');
      return;
    }

    if (!fig.isLivingAnomaly) {
      audioSynth.playChime('locked');
      onNarrative(`深度波纹显示【${fig.name}】厚度仅 ${fig.depthCm} —— ${fig.depthNote}`);
      return;
    }

    // Living paper effigy horror sting + screen shake + minor Yang drain!
    audioSynth.playSpiritToggle(true);
    setShaking(true);
    dispatch({ type: 'ADJUST_YANG', delta: -12 });
    onNarrative(
      '“咯咯……” 红嫁衣纸人骤然转过眼珠直勾勾盯住你的油灯！一声凄厉纸裂震响，孙掌柜化作薄纸滑倒，后方工作台随之显露！（阳火 -12）'
    );
    window.setTimeout(() => {
      setShaking(false);
      setStage(2);
    }, 950);
  };

  const handleNodeClick = (nodeId: string) => {
    if (stamped) return;
    const expectedNext = TARGET_SEQ[linkedNodes.length];

    if (nodeId === expectedNext) {
      audioSynth.playChime('paper');
      const next = [...linkedNodes, nodeId];
      setLinkedNodes(next);
      if (next.length === TARGET_SEQ.length) {
        onNarrative('五方红线已首尾相连、丝丝紧绷！请点击中央【朱砂木印】落印镇阵！');
      } else {
        const nextLabel = ARRAY_NODES.find((n) => n.id === TARGET_SEQ[next.length])?.label;
        onNarrative(`红线已牵至【${ARRAY_NODES.find((n) => n.id === nodeId)?.label}】位，下一方位为【${nextLabel}】。`);
      }
    } else {
      audioSynth.playChime('locked');
      setLinkedNodes([]);
      onNarrative('红线牵引次序错乱，丝线应声崩断！请依残页顺序（乾→离→震→坎→坤）重新连线。');
    }
  };

  const handleCinnabarStamp = () => {
    if (stamped) return;
    if (linkedNodes.length < TARGET_SEQ.length) {
      audioSynth.playChime('locked');
      onNarrative('五方红线尚未牵成完整符阵，此时落印无济于事。');
      return;
    }

    audioSynth.playChime('unlock');
    setStamped(true);
    dispatch({
      type: 'ADD_ITEMS',
      itemIds: ['item_rusty_iron_key', 'item_cinnabar_talisman'],
      toast: '暗匣开启！获得【生锈铁钥匙】与【朱砂黄符】，推进至第 3 幕',
    });
    dispatch({
      type: 'COMPLETE_PUZZLE',
      puzzleId: 'paper_shop_dual',
      advanceActTo: 3,
    });
    onNarrative(
      '朱砂重印落下，纸扎工作台暗匣轰然弹出！你取得【生锈铁钥匙】与【朱砂黄符】——第 3 幕开启，速去③古镇学校西端打开封锁铁门！'
    );
  };

  const hoveredFig = FIGURES.find((f) => f.id === hoveredId) ?? null;

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center p-4 transition-transform ${
        shaking ? 'translate-x-2 -translate-y-1 scale-[1.02]' : ''
      }`}
    >
      {stage === 1 ? (
        <div className="w-full max-w-[860px] flex flex-col items-center gap-4">
          <div className="flex items-center justify-between w-full px-2 text-[12px]">
            <span className="text-[#c7b08a]">阶段一 · 柜台深度辨伪</span>
            <span className={isSpiritVision ? 'text-[#ee8678] font-semibold' : 'text-[#8e7a5c]'}>
              {isSpiritVision
                ? hoveredFig
                  ? `深度波纹测绘：${hoveredFig.name} — ${hoveredFig.depthCm}（${hoveredFig.depthNote}）`
                  : '灵视深度测绘已就绪：悬停各人察看厚度波纹'
                : '提示：按 [Q] 切换灵视/深度检视模式'}
            </span>
          </div>

          {/* Shop Counter Stage */}
          <div className="relative w-full h-[310px] bg-gradient-to-b from-[#171a1e] via-[#131417] to-[#1f1611] border border-[#7c613e]/50 flex items-end justify-around px-6 pb-8 overflow-hidden">
            {/* Wooden Countertop Front */}
            <div className="absolute bottom-0 inset-x-0 h-10 bg-[#2a1d14] border-t-2 border-[#6e5034]" />

            {FIGURES.map((fig) => {
              const isHover = hoveredId === fig.id;
              return (
                <button
                  key={fig.id}
                  type="button"
                  onMouseEnter={() => setHoveredId(fig.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => handleExposeFigure(fig)}
                  className="relative z-10 flex flex-col items-center group cursor-pointer focus:outline-none"
                >
                  {/* Depth contour ripple overlay in Spirit Vision */}
                  {isSpiritVision && isHover && (
                    <div
                      className={`absolute -inset-3 border-2 pointer-events-none ${
                        fig.isLivingAnomaly
                          ? 'border-[#ff5a4d] bg-[#a8241e]/20'
                          : 'border-[#7da4b8]/65 bg-[#364d59]/15'
                      }`}
                      style={{ borderRadius: '6px' }}
                    >
                      <div className="absolute -top-5 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-[#120b0a] text-[11px] font-mono-num whitespace-nowrap border border-current">
                        深度 {fig.depthCm}
                      </div>
                    </div>
                  )}

                  {/* Stylized Paper Effigy / Shopkeeper Silhouette */}
                  <div
                    className={`w-[76px] h-[165px] flex flex-col items-center justify-start pt-3 transition-transform duration-200 ${
                      isSpiritVision && !fig.isLivingAnomaly
                        ? 'scale-x-[0.72] opacity-85'
                        : isSpiritVision && fig.isLivingAnomaly
                          ? 'scale-105'
                          : ''
                    }`}
                  >
                    {/* Head */}
                    <div className="relative w-12 h-14 rounded-full bg-[#e6dfd2] border-2 border-[#2a2420] flex flex-col items-center justify-center">
                      {/* Eyes (center bride eyes shift toward viewer in Spirit Vision!) */}
                      <div className="flex gap-3 mb-1">
                        <span
                          className={`w-2 h-2 rounded-full bg-[#181414] transition-transform ${
                            isSpiritVision && fig.isLivingAnomaly ? 'translate-x-1 bg-[#a81818]' : ''
                          }`}
                        />
                        <span
                          className={`w-2 h-2 rounded-full bg-[#181414] transition-transform ${
                            isSpiritVision && fig.isLivingAnomaly ? 'translate-x-1 bg-[#a81818]' : ''
                          }`}
                        />
                      </div>
                      {/* Painted red paper cheeks */}
                      <div className="flex gap-5">
                        <span className="w-2.5 h-1.5 rounded-full bg-[#c93e36]/80" />
                        <span className="w-2.5 h-1.5 rounded-full bg-[#c93e36]/80" />
                      </div>
                    </div>
                    {/* Robe Body */}
                    <div
                      className="w-16 flex-1 mt-1 border border-[#1c1612] flex items-center justify-center text-[11px] text-[#e6d5b8]/85"
                      style={{ backgroundColor: fig.robeColor, borderRadius: '10px 10px 0 0' }}
                    >
                      {fig.name}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="w-full max-w-[780px] flex flex-col items-center gap-3">
          <div className="flex items-center justify-between w-full px-2 text-[12px]">
            <span className="text-[#dfc086]">阶段二 · 红线朱砂工作台</span>
            <span className="text-[#b89f78]">
              残页阵序：乾 → 离 → 震 → 坎 → 坤（已连 {linkedNodes.length}/5）
            </span>
          </div>

          <div className="relative w-full max-w-[600px] h-[365px] bg-[#1a130e] border border-[#8f7047]/55">
            <svg viewBox="0 0 600 365" className="w-full h-full">
              {/* Subtle bamboo mat grid lines */}
              <circle
                cx="300"
                cy="195"
                r="142"
                fill="none"
                stroke="#5e4932"
                strokeWidth="1.5"
                strokeDasharray="6 6"
              />

              {/* Red silk threads connecting clicked nodes */}
              {linkedNodes.map((id, idx) => {
                if (idx === 0) return null;
                const prev = ARRAY_NODES.find((n) => n.id === linkedNodes[idx - 1])!;
                const cur = ARRAY_NODES.find((n) => n.id === id)!;
                return (
                  <line
                    key={`${prev.id}-${cur.id}`}
                    x1={prev.x}
                    y1={prev.y}
                    x2={cur.x}
                    y2={cur.y}
                    stroke="#cf3229"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                );
              })}

              {/* Closing loop when all 5 are linked */}
              {linkedNodes.length === 5 && (
                <line
                  x1={ARRAY_NODES[4].x}
                  y1={ARRAY_NODES[4].y}
                  x2={ARRAY_NODES[0].x}
                  y2={ARRAY_NODES[0].y}
                  stroke="#cf3229"
                  strokeWidth="4"
                  strokeDasharray="4 3"
                />
              )}

              {/* Center Cinnabar Wooden Stamp Button */}
              <g
                transform="translate(300, 195)"
                onClick={handleCinnabarStamp}
                className="cursor-pointer"
              >
                <rect
                  x="-42"
                  y="-42"
                  width="84"
                  height="84"
                  rx="6"
                  fill={stamped ? '#8e1d18' : linkedNodes.length === 5 ? '#5c1a16' : '#241a13'}
                  stroke={stamped || linkedNodes.length === 5 ? '#e6a86a' : '#73593a'}
                  strokeWidth="2.5"
                />
                <text
                  y="-4"
                  textAnchor="middle"
                  fill="#f7e3c4"
                  fontSize="16"
                  fontWeight="bold"
                >
                  {stamped ? '朱印已成' : '朱砂木印'}
                </text>
                <text y="18" textAnchor="middle" fill="#d9b484" fontSize="11">
                  {stamped ? '暗匣已开' : '连线后落印'}
                </text>
              </g>

              {/* 5 Interactive Azimuth Pegs */}
              {ARRAY_NODES.map((node) => {
                const orderIdx = linkedNodes.indexOf(node.id);
                const isLinked = orderIdx !== -1;
                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={() => handleNodeClick(node.id)}
                    className="cursor-pointer"
                  >
                    <circle
                      r="28"
                      fill={isLinked ? '#6e1d19' : '#241a13'}
                      stroke={isLinked ? '#f0b878' : '#a38052'}
                      strokeWidth="2.2"
                    />
                    <text
                      y="3"
                      textAnchor="middle"
                      fill="#f5e6cc"
                      fontSize="19"
                      fontWeight="bold"
                    >
                      {node.label}
                    </text>
                    <text y="20" textAnchor="middle" fill="#baa27e" fontSize="10">
                      {node.sub}
                      {isSpiritVision ? `·${TARGET_SEQ.indexOf(node.id) + 1}` : ''}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}
    </div>
  );
};
