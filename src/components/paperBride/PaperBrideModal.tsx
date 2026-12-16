import {picture} from '../../data/artBook';
import {ItemIcon} from '../ui/ItemIcon';
import {ApothecaryPuzzle} from './ApothecaryPuzzle';
import {PierBoatPuzzle} from './PierBoatPuzzle';
import {SchoolClassroomPuzzle} from './SchoolClassroomPuzzle';
import {canUsePuzzleVision} from '../../data/questsAndGates';
import React, { useEffect, useState } from 'react';
import { X, Eye } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';
import { ITEM_CATALOG, PaperBridePuzzleId } from '../../data/questsAndGates';
import { AlleyNormalWallPuzzle } from './AlleyNormalWallPuzzle';
import { LinHouseAltarPuzzle } from './LinHouseAltarPuzzle';
import { PaperShopPuzzle } from './PaperShopPuzzle';
import { MysteryHouseMonkPuzzle } from './MysteryHouseMonkPuzzle';
import { Act4GraveAndTemplePuzzles } from './Act4GraveAndTemplePuzzles';

interface PaperBrideModalProps {
  puzzleId: PaperBridePuzzleId;
}

export const PUZZLE_META: Record<PaperBridePuzzleId, { title: string; actTag: string }> = {
  alley_normal_wall: {
    title: '小巷法线暗墙 · 油灯斜照显影',
    actTag: '第 1 幕 · 暗巷勘察',
  },
  lin_house_altar: {
    title: '林家老宅 · 正堂祖龛供桌',
    actTag: '第 2 幕 A · 牌位归序',
  },
  paper_shop_dual: {
    title: '往生纸扎铺 · 深度辨伪与红线朱砂阵',
    actTag: '第 2 幕 B · 纸人真相',
  },
  mystery_house_monk: {
    title: '神秘老宅 · 智净残经与四字佛匣',
    actTag: '第 3 幕 · 破封秘卷',
  },
  graveyard_lanterns: {
    title: '荒山乱葬岗 · 无名木牌引灯阵',
    actTag: '第 4 幕 A · 追思点灯',
  },
  temple_censer: {
    title: '密宗古刹内院 · 青铜大香炉（无户外蒲团）',
    actTag: '第 4 幕 B · 残香引篆',
  },
  apothecary:{title:'百草堂 · 药柜',actTag:'法器支线'},
  pier_boat:{title:'渡口 · 乌篷船',actTag:'法器支线'},
  school_classroom:{title:'古镇学校 · 旧教室',actTag:'法器支线'},
  temple_well: {
    title: '密宗古刹后院 · 渗雾古井血封',
    actTag: '第 4 幕 B · 黄符铜铃破封',
  },
};

export const PaperBrideModal: React.FC<PaperBrideModalProps> = ({ puzzleId }) => {
  const { state, toggleSpiritVision, closeOverlay } = useGameStore();
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [narrative, setNarrative] = useState<string>('细查画面各处细节；必要时按 [Q] 开启黑猫灵视。');

  const meta = PUZZLE_META[puzzleId];
  const ownedItems = state.inventoryIds.map((id) => ITEM_CATALOG[id]).filter(Boolean);
  const selectedItem = selectedItemId ? ITEM_CATALOG[selectedItemId] : null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/88 p-3 md:p-5 pointer-events-auto"
      role="dialog"
      aria-label={meta.title}
    >
      <div
        className={`w-full max-w-[1060px] max-h-[94vh] flex flex-col overflow-hidden transition-colors duration-200 ${
          state.isSpiritVision ? 'bronze-panel-crimson' : 'bronze-panel'
        }`}
        style={{ borderRadius: '6px' }}
      >
        {/* Top Ornate Close-Up Frame Bar */}
        <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-[#a88452]/35 bg-[#140e0b]">
          <div className="flex items-baseline gap-3 min-w-0">
            <h2 className="text-[17px] font-bold tracking-[0.16em] text-[#f2dfb9] truncate">
              {meta.title}
            </h2>
            <span className="text-[12px] text-[#a88f6c] whitespace-nowrap hidden sm:inline">
              {meta.actTag}
              <span className="mx-1.5">·</span>
              阳火 <strong className="font-mono-num text-[#e3be78]">{Math.round(state.yang)}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={!canUsePuzzleVision(puzzleId)} onClick={() => toggleSpiritVision()}
              className={`px-3 py-1.5 flex items-center gap-1.5 text-[12px] tracking-wider border transition-colors whitespace-nowrap cursor-pointer ${
                state.isSpiritVision
                  ? 'bg-[#6b1a1c] text-[#ffe1dc] border-[#e06a60]'
                  : 'bg-[#1c1510] text-[#dbc39c] border-[#8f7047]/55 hover:border-[#dfb878]'
              }`}
              style={{ borderRadius: '3px' }}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{state.isSpiritVision ? '灵视开启中 (Q)' : '开启灵视 (Q)'}</span>
            </button>

            <button
              type="button"
              onClick={closeOverlay}
              className="px-3 py-1.5 flex items-center gap-1.5 text-[12px] text-[#dfc7a0] border border-[#8f7047]/55 hover:border-[#e3be7d] transition-colors whitespace-nowrap cursor-pointer"
              style={{ borderRadius: '3px' }}
            >
              <X className="w-3.5 h-3.5" />
              <span>返回室外 (ESC)</span>
            </button>
          </div>
        </div>

        {/* Central Interactive Paper Bride Close-Up Stage */}
        <div className="relative flex-1 min-h-[380px] max-h-[64vh] bg-[#0e0a09] overflow-hidden flex items-center justify-center">
          {(picture('paper_bride/'+puzzleId)||!('lingfoArt' in globalThis))&&<img key={puzzleId} className="room-skin" src={picture('paper_bride/'+puzzleId,'./assets/paper_bride/'+puzzleId+'.png')} alt="" onError={e=>e.currentTarget.hidden=true}/>}
          {state.isSpiritVision && (
            <div
              className="absolute inset-0 pointer-events-none z-20"
              style={{
                boxShadow: 'inset 0 0 90px rgba(150, 22, 26, 0.55), inset 0 0 24px rgba(16, 4, 6, 0.9)',
              }}
            />
          )}

          {puzzleId==='apothecary'&&<ApothecaryPuzzle onNarrative={setNarrative}/>}
          {puzzleId==='pier_boat'&&<PierBoatPuzzle onNarrative={setNarrative}/>}
          {puzzleId==='school_classroom'&&<SchoolClassroomPuzzle onNarrative={setNarrative}/>}
          {puzzleId === 'alley_normal_wall' && (
            <AlleyNormalWallPuzzle
              isSpiritVision={state.isSpiritVision}
              onNarrative={setNarrative}
            />
          )}
          {puzzleId === 'lin_house_altar' && (
            <LinHouseAltarPuzzle
              isSpiritVision={state.isSpiritVision}
              onNarrative={setNarrative}
            />
          )}
          {puzzleId === 'paper_shop_dual' && (
            <PaperShopPuzzle
              isSpiritVision={state.isSpiritVision}
              onNarrative={setNarrative}
            />
          )}
          {puzzleId === 'mystery_house_monk' && (
            <MysteryHouseMonkPuzzle
              isSpiritVision={state.isSpiritVision}
              onNarrative={setNarrative}
            />
          )}
          {(puzzleId === 'graveyard_lanterns' ||
            puzzleId === 'temple_censer' ||
            puzzleId === 'temple_well') && (
            <Act4GraveAndTemplePuzzles
              mode={puzzleId}
              isSpiritVision={state.isSpiritVision}
              selectedItemId={selectedItemId}
              onClearSelection={() => setSelectedItemId(null)}
              onNarrative={setNarrative}
            />
          )}
        </div>

        {/* Bottom Narrative & Task Item Bar (Click to equip -> Click hotspot to use) */}
        <div className="px-5 py-3.5 bg-[#130e0b] border-t border-[#a88452]/35 space-y-2.5">
          <div className="flex items-start justify-between gap-4">
            <p className="text-[13.5px] leading-relaxed text-[#f0e5d2] flex-1">{narrative}</p>
            {selectedItem && (
              <div className="text-[12px] text-[#e5be7a] shrink-0 max-w-[260px] text-right">
                已手持：【{selectedItem.name}】
                {state.isSpiritVision && selectedItem.spiritNote && (
                  <div className="text-[11px] text-[#e88a7d] mt-0.5">{selectedItem.spiritNote}</div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto antique-scroll pb-0.5">
            <span className="text-[11px] text-[#9b8566] whitespace-nowrap mr-1">
              行囊器物（点选使用）：
            </span>
            {ownedItems.map((item) => {
              const active = selectedItemId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    const next = active ? null : item.id;
                    setSelectedItemId(next);
                    if (next) {
                      const extra =
                        state.isSpiritVision && item.spiritNote ? ` ${item.spiritNote}` : '';
                      setNarrative(`手持【${item.name}】：${item.description}${extra}`);
                    }
                  }}
                  className={`px-2.5 py-1.5 flex items-center gap-1.5 text-[12px] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#362619] text-[#fff0d1] border-[#e8c27c]'
                      : 'bg-[#19130e] text-[#cfc0a6] border-[#6e5638]/55 hover:border-[#b89259]'
                  }`}
                  style={{ borderRadius: '3px' }}
                  title={item.description}
                >
                  <span
                    className={`font-bold ${
                      item.category === 'clue' ? 'text-[#e59882]' : 'text-[#e5c17d]'
                    }`}
                  >
                    <ItemIcon id={item.id} size={22}/>
                  </span>
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
