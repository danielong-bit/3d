import React, { useEffect, useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { audioSynth } from '../../engine/audioSynth';

interface LinHouseAltarPuzzleProps {
  isSpiritVision: boolean;
  onNarrative: (text: string) => void;
}

interface AncestorTablet {
  id: string;
  correctIndex: number;
  title: string;
  era: string;
  spiritHint: string;
}

const TABLETS: AncestorTablet[] = [
  {
    id: 't0',
    correctIndex: 0,
    title: '林氏高祖考',
    era: '光绪廿二年',
    spiritHint: '壹 · 长房源首',
  },
  {
    id: 't1',
    correctIndex: 1,
    title: '林氏曾祖妣',
    era: '宣统元年',
    spiritHint: '贰 · 继世承灯',
  },
  {
    id: 't2',
    correctIndex: 2,
    title: '林氏先考府君',
    era: '民国十年',
    spiritHint: '叁 · 修街善主',
  },
  {
    id: 't3',
    correctIndex: 3,
    title: '林门无名女位',
    era: '民国廿四年',
    spiritHint: '肆 · 末位断香',
  },
];

/**
 * 第 2 幕 A · ⑤林家老宅供桌特写
 * - 4 scrambled wooden ancestor tablets on dark ancestral altar
 * - Press [Q] Spirit Vision to reveal generational order & plinth runes
 * - Click two tablets to swap until ordered [0, 1, 2, 3]
 * - Hidden altar drawer opens -> recover 【裂纹牌位】 -> flip back & inspect under [Q] Spirit Vision to reveal “林小盏”！
 */
export const LinHouseAltarPuzzle: React.FC<LinHouseAltarPuzzleProps> = ({
  isSpiritVision,
  onNarrative,
}) => {
  const { state, dispatch } = useGameStore();
  const alreadySolved = state.inventoryIds.includes('item_cracked_tablet');

  const [order, setOrder] = useState<number[]>(alreadySolved ? [0, 1, 2, 3] : [2, 0, 3, 1]);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(alreadySolved);
  const [flippedTablet, setFlippedTablet] = useState<boolean>(false);

  useEffect(() => {
    onNarrative(
      alreadySolved
        ? '供桌暗格已经弹开。你可以随时点击翻转【裂纹牌位】，在黑猫灵视（按 Q）下细看牌位背面的刻字。'
        : '阴暗的林家祖龛供桌上，四块祖先牌位次序错乱。按 [Q] 开启黑猫灵视可辨识底座长幼暗纹，点击任意两块牌位互换位置。'
    );
  }, [alreadySolved, onNarrative]);

  const handleTabletClick = (slotIdx: number) => {
    if (drawerOpen) return;
    audioSynth.playChime('paper');

    if (selectedSlot === null) {
      setSelectedSlot(slotIdx);
      const tab = TABLETS[order[slotIdx]];
      onNarrative(`已捧起【${tab.title}】，请点击另一块牌位与其互换位置。`);
      return;
    }

    if (selectedSlot === slotIdx) {
      setSelectedSlot(null);
      return;
    }

    const nextOrder = [...order];
    const tmp = nextOrder[selectedSlot];
    nextOrder[selectedSlot] = nextOrder[slotIdx];
    nextOrder[slotIdx] = tmp;
    setOrder(nextOrder);
    setSelectedSlot(null);

    const isCorrect = nextOrder.every((val, idx) => val === idx);
    if (isCorrect) {
      audioSynth.playChime('unlock');
      setDrawerOpen(true);
      dispatch({
        type: 'ADD_ITEMS',
        itemIds: ['item_cracked_tablet'],
        toast: '供桌暗格弹开！获得线索【裂纹牌位】',
      });
      dispatch({
        type: 'COMPLETE_PUZZLE',
        puzzleId: 'lin_house_altar',
      });
      onNarrative(
        '“咔哒”一声轻响，四位先祖牌位归序，供桌正中暗格缓缓弹开！里面静静躺着一块【裂纹牌位】——点击下方暗格里的牌位翻转背面细看！'
      );
    } else {
      onNarrative('牌位已互换，但供桌暗扣仍无反应。按 [Q] 开启灵视对照长幼年份与底座刻号吧。');
    }
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-between py-6 px-6 bg-gradient-to-b from-[#17100d] via-[#120c09] to-[#0b0806]">
      {/* Top incense smoke & Spirit Vision plinth hint */}
      <div className="text-center space-y-1">
        <div className="text-[12px] tracking-[0.22em] text-[#bfa47a]">
          林氏宗祠 · 祖龛供桌
        </div>
        {isSpiritVision ? (
          <div className="text-[12px] text-[#e68478]">
            【灵视显现】按长幼生卒自左向右排定：壹（光绪）→ 贰（宣统）→ 叁（民国十年）→ 肆（民国廿四年）
          </div>
        ) : (
          <div className="text-[12px] text-[#8d785a]">
            香炉烟气微弱，牌位底座年份模糊难辨（按 Q 启灵视可看清暗纹）
          </div>
        )}
      </div>

      {/* 4 Interactive Ancestor Wooden Tablets */}
      <div className="flex items-end justify-center gap-5 sm:gap-8 my-2">
        {order.map((tabletIdx, slotIdx) => {
          const tab = TABLETS[tabletIdx];
          const isSelected = selectedSlot === slotIdx;
          const slotOrdinal = ['壹', '贰', '叁', '肆'][slotIdx];

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabletClick(slotIdx)}
              className={`group relative flex flex-col items-center transition-transform duration-150 cursor-pointer ${
                isSelected ? '-translate-y-4' : 'hover:-translate-y-1.5'
              }`}
            >
              {/* Carved Wooden Tablet Body */}
              <div
                className={`w-[88px] sm:w-[104px] h-[175px] flex flex-col items-center justify-between py-4 px-2 border-2 transition-colors ${
                  isSelected
                    ? 'bg-[#362217] border-[#e8c179] shadow-lg'
                    : drawerOpen
                      ? 'bg-[#261a13] border-[#a88452]'
                      : 'bg-[#211610] border-[#6e5235] hover:border-[#c99f5d]'
                }`}
                style={{ borderRadius: '18px 18px 3px 3px' }}
              >
                <div className="text-[11px] text-[#a38862]">
                  {isSpiritVision ? tab.era : '旧木墨迹'}
                </div>

                {/* Vertical calligraphy title */}
                <div
                  className="text-[16px] font-bold tracking-[0.25em] text-[#ecdab8]"
                  style={{ writingMode: 'vertical-rl' }}
                >
                  {tab.title}
                </div>

                <div className="text-[11px] text-[#cf7a6e] min-h-[16px]">
                  {isSpiritVision ? tab.spiritHint : '· · ·'}
                </div>
              </div>

              {/* Wooden Pedestal Base */}
              <div className="w-[104px] sm:w-[118px] h-5 bg-[#1b120d] border border-[#6e5235] flex items-center justify-center text-[11px] text-[#c7a978]">
                {isSpiritVision ? `底座暗刻：${slotOrdinal}` : '木座'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom Hidden Altar Drawer & Flippable Cracked Tablet Reveal */}
      <div className="w-full max-w-[640px] border-t border-[#7a5d3b]/40 pt-4 flex items-center justify-center">
        {!drawerOpen ? (
          <div className="text-[12px] text-[#8d795c] tracking-wider">
            供桌下方暗格紧锁，待四位牌位次序归正后方会弹开。
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center gap-5 bg-[#19110d] border border-[#a88452]/55 px-5 py-3.5 w-full">
            <button
              type="button"
              onClick={() => {
                audioSynth.playChime('paper');
                const nextFlip = !flippedTablet;
                setFlippedTablet(nextFlip);
                if (nextFlip && isSpiritVision) {
                  onNarrative(
                    '你翻转【裂纹牌位】背面，在黑猫灵视的幽光下浑身一颤——木板深处赫然用朱砂刻着你自己的名字：“林小盏”！'
                  );
                } else if (nextFlip) {
                  onNarrative(
                    '牌位背面有一道焦黑竖裂，隐约似乎刻着三个极浅的名字……快按 [Q] 开启灵视细看！'
                  );
                } else {
                  onNarrative('正面漆面斑驳无字，唯有一道贯通上下的木裂。点击可再次翻转背面。');
                }
              }}
              className={`w-[126px] h-[72px] shrink-0 border-2 flex flex-col items-center justify-center transition-colors cursor-pointer ${
                flippedTablet && isSpiritVision
                  ? 'bg-[#361113] border-[#e05248]'
                  : 'bg-[#251912] border-[#cfa45f] hover:border-[#f0cb84]'
              }`}
              style={{ borderRadius: '4px' }}
            >
              {!flippedTablet ? (
                <>
                  <span className="text-[13px] font-bold text-[#ecd8b4]">裂纹牌位（正面）</span>
                  <span className="text-[11px] text-[#a88e68] mt-0.5">点击翻转背面</span>
                </>
              ) : isSpiritVision ? (
                <>
                  <span className="text-[20px] font-bold tracking-[0.28em] text-[#ff6659]">
                    林小盏
                  </span>
                  <span className="text-[10px] text-[#e6a49c]">灵视朱砂刻名！</span>
                </>
              ) : (
                <>
                  <span className="text-[13px] text-[#c7b394]">背面有浅刻裂痕</span>
                  <span className="text-[10px] text-[#cf9d5c] mt-0.5">按 Q 启灵视辨字</span>
                </>
              )}
            </button>

            <div className="text-[13px] leading-relaxed text-[#dfd0b8]">
              <div className="font-semibold text-[#edd5a8] mb-0.5">
                已获【裂纹牌位】
              </div>
              {flippedTablet && isSpiritVision
                ? '“为什么我的名字会刻在林家老宅的裂纹牌位背面？难道我也早已……” 寒意顺脊背攀升。'
                : '点击左侧牌位可翻转查验背面刻痕；建议配合 [Q] 黑猫灵视观察。'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
