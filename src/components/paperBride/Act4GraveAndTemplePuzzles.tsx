import React, { useEffect, useState } from 'react';
import { Flame, Bell } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';
import { audioSynth } from '../../engine/audioSynth';

interface Act4GraveAndTemplePuzzlesProps {
  mode: 'graveyard_lanterns' | 'temple_censer' | 'temple_well';
  isSpiritVision: boolean;
  selectedItemId: string | null;
  onClearSelection: () => void;
  onNarrative: (text: string) => void;
}

interface GraveTablet {
  id: string;
  order: number; // 0..3 chronological
  ordinalChar: string;
  yearLabel: string;
  name: string;
  epitaph: string;
}

// Displayed scrambled on screen so the player must read dates / Spirit Vision ordinals!
const GRAVE_TABLETS: GraveTablet[] = [
  {
    id: 'g_24',
    order: 2,
    ordinalChar: '叁',
    yearLabel: '民国廿四年',
    name: '面摊赵叔',
    epitaph: '冬月铺完青石长街后病殁，智净为其削木立牌，念其终生赊面济童。',
  },
  {
    id: 'g_18',
    order: 0,
    ordinalChar: '壹',
    yearLabel: '民国十八年',
    name: '卖浆阿婆',
    epitaph: '最早逝于初雾之年，生前常在学堂门口给孩童添热豆浆。',
  },
  {
    id: 'g_26',
    order: 3,
    ordinalChar: '肆',
    yearLabel: '民国廿六年',
    name: '渡口阿妹',
    epitaph: '腊月雾封运河那夜失踪于石桥旁，手攥半截未燃尽的灯芯。',
  },
  {
    id: 'g_22',
    order: 1,
    ordinalChar: '贰',
    yearLabel: '民国廿二年',
    name: '挑夫老陈',
    epitaph: '暑夏挑茶上古刹义茶亭，力竭而终，唯愿后人行路有荫。',
  },
];

const WELL_GLYPHS = ['敕', '镇', '冥'];

/**
 * 第 4 幕双区域机关：
 * - graveyard_lanterns: ⑧荒山乱葬岗无名碑引灯阵 (4 civilian wooden tablets -> light lanterns in chronological order -> 【镇魂铜铃】)
 * - temple_censer: ②古寺内院青铜香炉（无户外蒲团）(Apply 【残香】 + [Q] Spirit Vision -> reveals crimson smoke glyphs 敕·镇·冥)
 * - temple_well: ②古寺后院渗雾古井 (Paste 【朱砂黄符】 on 3 rim glyphs -> ring 【镇魂铜铃】 3 times -> Blood Seal 2/3 + 【镇心佛钥】 + Act 5!)
 */
export const Act4GraveAndTemplePuzzles: React.FC<Act4GraveAndTemplePuzzlesProps> = ({
  mode,
  isSpiritVision,
  selectedItemId,
  onClearSelection,
  onNarrative,
}) => {
  const { state, dispatch, closeOverlay } = useGameStore();

  // Graveyard state
  const hasSoulBell = state.inventoryIds.includes('item_soul_bell');
  const [litIds, setLitIds] = useState<string[]>(
    hasSoulBell ? ['g_18', 'g_22', 'g_24', 'g_26'] : []
  );

  // Well state
  const hasZhenxinKey = state.inventoryIds.includes('item_zhenxin_key');
  const [sealedGlyphs, setSealedGlyphs] = useState<string[]>(
    hasZhenxinKey ? WELL_GLYPHS : []
  );
  const [bellRings, setBellRings] = useState<number>(hasZhenxinKey ? 3 : 0);

  useEffect(() => {
    if (mode === 'graveyard_lanterns') {
      onNarrative(
        hasSoulBell
          ? '四盏白灯笼已依民国生卒先后亮起，石盒中的【镇魂铜铃】已收齐。请前往②密宗古刹内院香炉与后院古井！'
          : '荒坡立着四块智净手削的平民无名木牌。点击木牌查阅生卒年份（或按 Q 启灵视看红印次序），按时间先后依次点亮四盏白纸灯笼！'
      );
    } else if (mode === 'temple_censer') {
      onNarrative(
        state.templeCenserLit
          ? '青铜香炉内残香正燃。按 [Q] 开启黑猫灵视，即可看见青烟在空中化为红线，勾勒出三枚古篆“敕 · 镇 · 冥”！'
          : '古寺内院中央矗立着青铜三足大香炉（室外并无蒲团）。请先在下方行囊点选【残香】，再点击炉中香灰将其点燃！'
      );
    } else {
      onNarrative(
        hasZhenxinKey
          ? '古井黑雾与湿发已被黄符铜铃尽数镇散，【镇心佛钥】入手，大雄宝殿巍峨正门已轰然洞开！'
          : '渗雾古井黑气翻涌、湿发攀附井栏。第一步：点选下方【朱砂黄符】依次贴封井口三枚古篆（敕/镇/冥）；第二步：点选【镇魂铜铃】摇铃三声破封！'
      );
    }
  }, [mode, hasSoulBell, state.templeCenserLit, hasZhenxinKey, onNarrative]);

  // ============ MODE A: Graveyard Nameless Tablets & 4 White Lanterns ============
  const handleLightLantern = (tab: GraveTablet) => {
    if (hasSoulBell) return;
    if (litIds.includes(tab.id)) {
      onNarrative(`【${tab.yearLabel} · ${tab.name}】的白灯笼已然亮起。`);
      return;
    }

    const expectedOrder = litIds.length;
    if (tab.order === expectedOrder) {
      audioSynth.playChime('paper');
      const next = [...litIds, tab.id];
      setLitIds(next);
      if (next.length === 4) {
        audioSynth.playChime('unlock');
        dispatch({
          type: 'ADD_ITEMS',
          itemIds: ['item_soul_bell'],
          toast: '四盏引魂白灯齐明！主碑石盒开启，获得【镇魂铜铃】',
        });
        dispatch({
          type: 'COMPLETE_PUZZLE',
          puzzleId: 'graveyard_lanterns',
        });
        onNarrative(
          '四盏白纸灯笼依民国十八→廿二→廿四→廿六年依次亮起！暖白灯晕散去荒山怨气，主碑石盒“咔哒”弹开，你取得【镇魂铜铃】！'
        );
      } else {
        onNarrative(`已按先后点亮第 ${next.length} 盏灯（${tab.yearLabel} · ${tab.name}）。`);
      }
    } else {
      audioSynth.playChime('locked');
      setLitIds([]);
      onNarrative(
        `阴风骤起，灯火尽数熄灭！点亮次序不对——请先点击阅读木牌年份（或按 Q 开启灵视查看红印 壹→贰→叁→肆），按年份从早到晚点灯。`
      );
    }
  };

  // ============ MODE B-1: Temple Bronze Censer ============
  const handleCenserClick = () => {
    if (state.templeCenserLit) {
      if (!isSpiritVision) {
        onNarrative('炉中残香青烟袅袅，请按 [Q] 开启黑猫灵视查看青烟所化的古篆符文！');
      } else {
        onNarrative('红烟化篆清晰显现：【敕 · 镇 · 冥】！请收起特写，穿过东侧月洞门前往后院古井依此破封！');
      }
      return;
    }

    if (selectedItemId !== 'item_incense_stub') {
      audioSynth.playChime('locked');
      onNarrative('炉灰冰冷。请先点击下方行囊栏中的【残香】，再点击青铜香炉炉口插入点燃！');
      return;
    }

    audioSynth.playChime('unlock');
    dispatch({ type: 'LIGHT_TEMPLE_CENSER' });
    onClearSelection();
    onNarrative(
      '你将【残香】插入青铜大香炉并引燃！一缕异香袅袅升空——快按 [Q] 开启黑猫灵视观察烟气走向！'
    );
  };

  // ============ MODE B-2: Temple Backyard Ancient Well ============
  const handleWellGlyphClick = (glyph: string) => {
    if (hasZhenxinKey) return;
    if (sealedGlyphs.includes(glyph)) return;

    if (selectedItemId !== 'item_cinnabar_talisman') {
      audioSynth.playChime('locked');
      onNarrative('井栏冷湿，徒手无法压住井中阴气。请先点选下方行囊栏里的【朱砂黄符】贴封三枚古篆！');
      return;
    }

    audioSynth.playChime('paper');
    const next = [...sealedGlyphs, glyph];
    setSealedGlyphs(next);
    if (next.length === 3) {
      onNarrative(
        '三道【朱砂黄符】严密贴合“敕·镇·冥”三篆，井口湿发骤然退缩！现在点选下方【镇魂铜铃】，点击井口摇响三声震散黑雾！'
      );
    } else {
      onNarrative(`已贴封古篆【${glyph}】（${next.length}/3），请继续贴封其余井栏篆位。`);
    }
  };

  const handleWellMouthClick = () => {
    if (hasZhenxinKey) return;
    if (sealedGlyphs.length < 3) {
      audioSynth.playChime('locked');
      onNarrative('井栏三处古篆尚未贴满【朱砂黄符】，此时摇铃难以镇住翻涌黑雾！');
      return;
    }

    if (selectedItemId !== 'item_soul_bell') {
      audioSynth.playChime('locked');
      onNarrative('请先点选下方行囊栏中的【镇魂铜铃】，再点击古井井口摇铃破封！');
      return;
    }

    const nextRings = bellRings + 1;
    setBellRings(nextRings);
    audioSynth.playChime('unlock');

    if (nextRings < 3) {
      onNarrative(`清越铜铃声震荡井壁（已摇铃 ${nextRings}/3 次），井口浓黑湿雾正剧烈消散！`);
      return;
    }

    // Complete Act 4B -> Break Blood Seal 2/3, award 【镇心佛钥】, evolve 大雄宝殿 to Stage 2, open Grand Doors, advance to Act 5!
    audioSynth.playSpiritToggle(true);
    dispatch({
      type: 'ADD_ITEMS',
      itemIds: ['item_zhenxin_key'],
      toast: '破除【血封 2/3】！获得【镇心佛钥】，大雄宝殿正门轰然开启！',
    });
    dispatch({
      type: 'COMPLETE_PUZZLE',
      puzzleId: 'temple_well',
      advanceActTo: 5,
      setBloodSeals: 2,
      setTempleStage: 2,
      ceremony: {
        sealNumber: 2,
        title: '血封破除 · 贰 / 叁',
        subtitle: '古井怨雾尽散 · 镇心佛钥显化',
        consequence:
          '镇北②密宗古刹大雄宝殿演化至第二阶段（渗血裂肉与蒲团异变），巍峨正殿大门轰然洞开——终局第 5 幕已在眼前！',
      },
    });
    closeOverlay();
  };

  if (mode === 'graveyard_lanterns') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-5 bg-gradient-to-b from-[#131718] via-[#101214] to-[#0a0b0c]">
        <div className="text-[12px] text-[#b8a586] mb-4">
          已依年份点亮白灯笼：<strong className="font-mono-num text-[#f0cb83]">{litIds.length} / 4</strong>
          <span className="mx-2">·</span>
          {isSpiritVision ? '【灵视】红印已显明点灯先后（壹 → 贰 → 叁 → 肆）' : '点击木牌读民国生卒，点击灯笼依次点亮'}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-[820px]">
          {GRAVE_TABLETS.map((tab) => {
            const isLit = litIds.includes(tab.id);
            return (
              <div
                key={tab.id}
                className="flex flex-col items-center gap-3 p-3.5 bg-[#17191b] border border-[#6e5d45]/50"
                style={{ borderRadius: '4px' }}
              >
                {/* White Paper Lantern Toggle */}
                <button
                  type="button"
                  onClick={() => handleLightLantern(tab)}
                  className={`w-16 h-20 border-2 flex flex-col items-center justify-center transition-all cursor-pointer ${
                    isLit
                      ? 'bg-[#e8dec5] text-[#291c11] border-[#f0c775] shadow-[0_0_24px_rgba(240,204,126,0.55)]'
                      : 'bg-[#25282c] text-[#98a1a8] border-[#52585e] hover:border-[#cfd8de]'
                  }`}
                  style={{ borderRadius: '14px' }}
                >
                  <Flame className={`w-5 h-5 ${isLit ? 'text-[#c95b1e]' : 'text-[#5c6369]'}`} />
                  <span className="text-[11px] font-semibold mt-1">{isLit ? '已燃' : '点灯'}</span>
                </button>

                {/* Hand-Carved Wooden Civilian Tablet */}
                <button
                  type="button"
                  onClick={() => {
                    audioSynth.playChime('paper');
                    onNarrative(`【${tab.yearLabel} · ${tab.name}】${tab.epitaph}`);
                  }}
                  className="w-full py-3 px-2 bg-[#231912] border border-[#785c3d] hover:border-[#cfa45f] text-center cursor-pointer"
                  style={{ borderRadius: '3px' }}
                >
                  <div className="text-[11px] text-[#c7a876]">{tab.yearLabel}</div>
                  <div className="text-[15px] font-bold text-[#f0e0c4] mt-0.5">{tab.name}</div>
                  {isSpiritVision && (
                    <div className="text-[12px] font-bold text-[#ef685b] mt-1">
                      灵视序印：{tab.ordinalChar}
                    </div>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (mode === 'temple_censer') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-b from-[#1a1310] to-[#0c0907]">
        <div className="relative w-full max-w-[660px] h-[340px] border border-[#8f7047]/50 bg-[#140e0b] flex flex-col items-center justify-end pb-7 overflow-hidden">
          {/* Smoke / Spirit Vision Crimson Seal Glyphs rising above the bronze censer */}
          {state.templeCenserLit && (
            <div className="absolute top-6 inset-x-0 flex flex-col items-center gap-2 pointer-events-none">
              <div className="flex items-center gap-8">
                {WELL_GLYPHS.map((g) => (
                  <div
                    key={g}
                    className={`w-16 h-16 flex items-center justify-center border-2 text-[28px] font-bold transition-all duration-300 ${
                      isSpiritVision
                        ? 'border-[#e0483e] bg-[#4a1012]/80 text-[#ff8678] shadow-[0_0_25px_rgba(224,72,62,0.45)]'
                        : 'border-[#5c666b]/40 bg-[#232a2e]/40 text-[#7d8b91]/40'
                    }`}
                    style={{ borderRadius: '50%' }}
                  >
                    {isSpiritVision ? g : '烟'}
                  </div>
                ))}
              </div>
              <span className="text-[12px] text-[#e69a8d]">
                {isSpiritVision
                  ? '青烟化为红线，勾勒三枚古篆破封诀：敕 · 镇 · 冥（可赴后院古井破封）'
                  : '残香青烟升腾——按 [Q] 开启黑猫灵视窥见烟中红篆'}
              </span>
            </div>
          )}

          {/* Heavy Cast-Bronze 3-Legged Incense Censer (No outdoor kneeling cushions) */}
          <button
            type="button"
            onClick={handleCenserClick}
            className="group relative flex flex-col items-center cursor-pointer"
          >
            {/* Glowing incense sticks when lit */}
            {state.templeCenserLit && (
              <div className="flex gap-2 mb-1">
                <span className="w-1 h-10 bg-[#c94a28] border-t-4 border-[#ffcf70]" />
                <span className="w-1 h-12 bg-[#c94a28] border-t-4 border-[#ffcf70]" />
                <span className="w-1 h-9 bg-[#c94a28] border-t-4 border-[#ffcf70]" />
              </div>
            )}

            <div className="w-[240px] h-[26px] bg-[#5c4a31] border-2 border-[#b89254] rounded-t-md flex items-center justify-center text-[11px] text-[#f0dab0]">
              {state.templeCenserLit ? '炉灰余烬（残香正燃）' : '点击炉口使用【残香】'}
            </div>
            <div className="w-[210px] h-[96px] bg-gradient-to-b from-[#4a3c29] to-[#292117] border-2 border-[#947442] flex items-center justify-center text-[16px] font-bold tracking-[0.35em] text-[#dfc086] group-hover:border-[#f0cb83]">
              青铜大香炉
            </div>
            <div className="flex gap-14">
              <div className="w-5 h-10 bg-[#3a2f20] border border-[#806338]" />
              <div className="w-5 h-10 bg-[#3a2f20] border border-[#806338]" />
              <div className="w-5 h-10 bg-[#3a2f20] border border-[#806338]" />
            </div>
          </button>
        </div>
      </div>
    );
  }

  // ============ MODE B-2: Temple Backyard Ancient Well ============
  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-5 bg-gradient-to-b from-[#101417] to-[#09090b]">
      <div className="text-[12px] text-[#c7b190] mb-3">
        第一步：手持【朱砂黄符】贴封三篆（{sealedGlyphs.length}/3）
        <span className="mx-2">·</span>
        第二步：手持【镇魂铜铃】摇铃镇井（{bellRings}/3）
      </div>

      <div className="relative w-[340px] h-[310px] flex items-center justify-center">
        {/* Stone Well Rim Circle */}
        <div
          className="relative w-[270px] h-[270px] rounded-full border-[18px] border-[#4b5158] bg-[#0a080c] flex items-center justify-center shadow-[inset_0_0_55px_rgba(0,0,0,0.95)]"
        >
          {/* Central Mist & Wet Hair Abyss (Click with Soul Bell to ring 3 times!) */}
          <button
            type="button"
            onClick={handleWellMouthClick}
            className={`w-[178px] h-[178px] rounded-full border-2 flex flex-col items-center justify-center text-center p-3 transition-all cursor-pointer ${
              hasZhenxinKey
                ? 'bg-[#1c1a14] border-[#cfa45f] text-[#edd5a8]'
                : sealedGlyphs.length === 3
                  ? 'bg-[#1f1215] border-[#e6a86a] text-[#f5dec4] hover:scale-105'
                  : 'bg-[#111518] border-[#465159] text-[#9fb1ba]'
            }`}
          >
            <Bell className="w-6 h-6 mb-1.5 text-[#dfc086]" />
            <span className="text-[13px] font-semibold">
              {hasZhenxinKey
                ? '井中血封已破'
                : sealedGlyphs.length < 3
                  ? '黑雾湿发翻涌'
                  : `点击摇响铜铃 (${bellRings}/3)`}
            </span>
            <span className="text-[11px] opacity-80 mt-0.5">
              {hasZhenxinKey
                ? '【镇心佛钥】入手'
                : sealedGlyphs.length < 3
                  ? '先以黄符贴封井栏三篆'
                  : '选定下方【镇魂铜铃】'}
            </span>
          </button>

          {/* 3 Rim Glyph Spots around the Well Stone Lip */}
          {WELL_GLYPHS.map((glyph, idx) => {
            const angles = [-90, 30, 150];
            const rad = (angles[idx] * Math.PI) / 180;
            const x = Math.cos(rad) * 124;
            const y = Math.sin(rad) * 124;
            const isSealed = sealedGlyphs.includes(glyph);

            return (
              <button
                key={glyph}
                type="button"
                onClick={() => handleWellGlyphClick(glyph)}
                style={{
                  transform: `translate(${x}px, ${y}px)`,
                  borderRadius: '4px',
                }}
                className={`absolute w-12 h-14 border-2 flex flex-col items-center justify-center transition-colors cursor-pointer ${
                  isSealed
                    ? 'bg-[#b5872b] text-[#290b08] border-[#f5d384] font-bold'
                    : 'bg-[#262a2e] text-[#e6c79c] border-[#8c7049] hover:border-[#f0cb83]'
                }`}
              >
                <span className="text-[17px] leading-none">{glyph}</span>
                <span className="text-[9px] mt-1">{isSealed ? '已贴符' : '贴黄符'}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
