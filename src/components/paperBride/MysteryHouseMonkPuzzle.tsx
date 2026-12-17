import React, { useEffect, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';
import { audioSynth } from '../../engine/audioSynth';

interface MysteryHouseMonkPuzzleProps {
  isSpiritVision: boolean;
  onNarrative: (text: string) => void;
}

const SUTRA_PIECES = [
  { heading: '卷首 · 极乐', body: '心无挂碍，方见彼岸', zhijingNote: '【朱批】极乐在心' },
  { heading: '卷二 · 破执', body: '若以香火拘魂，即是魔障', zhijingNote: '【朱批】非是困人于雾' },
  { heading: '卷三 · 忏悔', body: '民国廿六年冬，吾未能止之', zhijingNote: '【朱批】它听岔了……' },
  { heading: '卷末 · 留钥', body: '藏匣于西宅，待明灯后人', zhijingNote: '【朱批】启匣四字：极乐在心' },
];
const DIAL_OPTIONS = [['雾', '极', '禅', '魂'], ['苦', '乐', '尘', '寂'], ['归', '困', '在', '无'], ['佛', '灭', '心', '灯']];
const TARGET_CODE = ['极', '乐', '在', '心'];

export const MysteryHouseMonkPuzzle: React.FC<MysteryHouseMonkPuzzleProps> = ({ isSpiritVision, onNarrative }) => {
  const { state, dispatch, closeOverlay } = useGameStore();
  const alreadySolved = state.inventoryIds.includes('item_incense_stub');

  const [stage, setStage] = useState<1 | 2>(alreadySolved ? 2 : 1);
  const [slots, setSlots] = useState<number[]>(alreadySolved ? [0, 1, 2, 3] : [2, 0, 3, 1]);
  const [rotations, setRotations] = useState<number[]>(alreadySolved ? [0, 0, 0, 0] : [90, 180, 270, 90]);
  const [pickedSlot, setPickedSlot] = useState<number | null>(null);
  const [dialIndices, setDialIndices] = useState<number[]>(alreadySolved ? [1, 1, 2, 2] : [0, 0, 0, 0]);

  useEffect(() => {
    onNarrative(stage === 1
      ? '书案上散落着四块被撕碎的民国佛经残片。点击“旋转”摆正方向，点击两块残片互换位置，将经卷完整拼合（顺序：左上→右上→左下→右下）。'
      : alreadySolved
        ? '佛匣已开启，智净法师的三件遗物与【残香】皆已收妥。现在可前往⑧荒山乱葬岗与②密宗古刹破除后续血封。'
        : '经卷朱批赫然写道：“极乐在心，非是困人于雾，它听岔了……” 请拨动桌上四字佛匣转轮输入对应四字密码！');
  }, [stage, alreadySolved, onNarrative]);

  const checkComplete = (nextSlots: number[], nextRots: number[]) => {
    if (nextSlots.every((id, i) => id === i) && nextRots.every((d) => d % 360 === 0)) {
      audioSynth.playChime('unlock');
      onNarrative('四块残经严丝合缝！泛黄纸页浮现智净法师的殷红朱批：“极乐在心，非是困人于雾，它听岔了……” 案旁四字佛匣应声显露！');
      window.setTimeout(() => setStage(2), 900);
    }
  };

  const handleSlotClick = (slotIdx: number) => {
    audioSynth.playChime('paper');
    if (pickedSlot === null) return setPickedSlot(slotIdx);
    if (pickedSlot === slotIdx) return setPickedSlot(null);
    const nextSlots = [...slots];
    [nextSlots[pickedSlot], nextSlots[slotIdx]] = [nextSlots[slotIdx], nextSlots[pickedSlot]];
    setSlots(nextSlots);
    setPickedSlot(null);
    checkComplete(nextSlots, rotations);
  };

  const handleRotate = (e: React.MouseEvent, pieceId: number) => {
    e.stopPropagation();
    audioSynth.playChime('paper');
    const nextRots = rotations.map((d, i) => (i === pieceId ? (d + 90) % 360 : d));
    setRotations(nextRots);
    checkComplete(slots, nextRots);
  };

  const handleUnlockCasket = () => {
    if (alreadySolved) return;
    const word = dialIndices.map((idx, d) => DIAL_OPTIONS[d][idx]);
    if (!word.every((ch, i) => ch === TARGET_CODE[i])) {
      audioSynth.playChime('locked');
      return onNarrative(`木匣转轮停在“${word.join('')}”，暗锁纹丝不动。回想经卷朱批的前四个字吧。`);
    }
    audioSynth.playSpiritToggle(true);
    dispatch({
      type: 'ADD_ITEMS',
      itemIds: ['item_annotated_sutra', 'item_zhijing_notes', 'item_temple_seal_map', 'item_incense_stub'],
      toast: '获得智净三线索与【残香】！破除【血封 1/3】',
    });
    dispatch({
      type: 'COMPLETE_PUZZLE',
      puzzleId: 'mystery_house_monk',
      advanceActTo: 4,
      setBloodSeals: 1,
      setTempleStage: 1,
      setWeather: 'ash',
      ceremony: {
        sealNumber: 1,
        title: '血封破除 · 壹 / 叁',
        subtitle: '智净残经现世 · 极乐虚妄初裂',
        consequence: '灵佛镇天色骤暗，漫天飘落阴冷黑灰；镇北②密宗古刹大雄宝殿演化至第一阶段（荒芜落灰），第 4 幕正式开启！',
      },
    });
    closeOverlay();
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-4 sm:p-6 bg-gradient-to-b from-[#17120e] to-[#0d0a08]">
      {stage === 1 ? (
        <div className="w-full max-w-[720px] flex flex-col items-center gap-4">
          <div className="flex items-center justify-between w-full text-[12px] text-[#bda37c]">
            <span>阶段一 · 民国残破佛经拼图（点击互换位置，点旋转按钮扶正）</span>
            <span>{isSpiritVision ? '灵视提示：按卷首→卷二→卷三→卷末排列' : '4 块残片'}</span>
          </div>
          <div className="grid grid-cols-2 gap-4 w-full max-w-[600px]">
            {slots.map((pieceId, slotIdx) => {
              const piece = SUTRA_PIECES[pieceId];
              const deg = rotations[pieceId];
              const isPicked = pickedSlot === slotIdx;
              const ok = pieceId === slotIdx && deg % 360 === 0;
              return (
                <div
                  key={slotIdx}
                  onClick={() => handleSlotClick(slotIdx)}
                  className={`relative h-[142px] p-4 border-2 rounded-[4px] transition-colors cursor-pointer flex flex-col justify-between ${
                    isPicked ? 'bg-[#35261a] border-[#f0cb83]' : ok ? 'bg-[#261d15] border-[#a88452]' : 'bg-[#1c1510] border-[#664e34] hover:border-[#b89259]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-[#9b8463]">
                    <span>位次 {slotIdx + 1}</span>
                    <button
                      type="button"
                      onClick={(e) => handleRotate(e, pieceId)}
                      className="px-2 py-0.5 flex items-center gap-1 bg-[#120d0a] border border-[#8f7047]/60 text-[#dfc086] hover:border-[#f0cb83] rounded-[3px] cursor-pointer"
                    >
                      <RotateCw className="w-3 h-3" />
                      <span>旋转 ({deg}°)</span>
                    </button>
                  </div>
                  <div className="flex-1 flex flex-col items-center justify-center text-center transition-transform duration-200" style={{ transform: `rotate(${deg}deg)` }}>
                    <div className="text-[14px] font-bold text-[#efe0c4]">{piece.heading}</div>
                    <div className="text-[12px] text-[#cbb696] mt-1">{piece.body}</div>
                    {isSpiritVision && <div className="text-[11px] text-[#e8796b] mt-1">{piece.zhijingNote}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="w-full max-w-[660px] flex flex-col items-center gap-5">
          <div className="px-5 py-3 bg-[#1e1211] border border-[#a8493e]/50 text-center w-full">
            <div className="text-[11px] text-[#c78d82] tracking-widest mb-1">智净法师经卷朱批</div>
            <div className="text-[16px] font-bold tracking-[0.2em] text-[#f2b3a7]">“极乐在心，非是困人于雾，它听岔了……”</div>
          </div>
          <div className="flex items-center justify-center gap-4 sm:gap-6">
            {dialIndices.map((charIdx, d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  if (alreadySolved) return;
                  audioSynth.playChime('paper');
                  setDialIndices((p) => p.map((v, i) => (i === d ? (v + 1) % DIAL_OPTIONS[d].length : v)));
                }}
                className="w-[82px] h-[112px] bg-[#211610] border-2 border-[#b58d52] hover:border-[#f0cb83] rounded-[4px] flex flex-col items-center justify-between py-2.5 transition-colors cursor-pointer"
              >
                <span className="text-[10px] text-[#8f7859]">▲ 拨轮</span>
                <span className="text-[30px] font-bold text-[#f4e2bf]">{DIAL_OPTIONS[d][charIdx]}</span>
                <span className="text-[10px] text-[#8f7859]">第 {d + 1} 字</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleUnlockCasket}
            disabled={alreadySolved}
            className={`px-8 py-2.5 text-[14px] font-semibold tracking-[0.22em] border rounded-[3px] transition-colors cursor-pointer ${
              alreadySolved ? 'bg-[#211a14] text-[#8d795c] border-[#5c4932] cursor-default' : 'bg-[#7d241e] text-[#fce7d4] border-[#e6a86a] hover:bg-[#962b24]'
            }`}
          >
            {alreadySolved ? '佛匣暗格已开启' : '拨动暗扣 · 启开佛匣'}
          </button>
        </div>
      )}
    </div>
  );
};
