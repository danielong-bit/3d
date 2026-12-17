import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useGameStore, EncyclopediaTab } from '../../store/gameStore';
import { WORLD_ZONES, ZoneConfig } from '../../data/worldMap';
import { CORE_NPCS } from '../../data/npcs';
import { WARMTH_MEMORIES } from '../../data/warmthMemories';
import { NpcFormStage } from '../../data/assetRegistry';
import { CharactersTab, EndingsTab, ScenesTab, WarmthTab } from './EncyclopediaTabs';
import { AntiqueScrollPanel } from './AntiqueScrollPanel';

export const EncyclopediaModal: React.FC<{ initialTab?: EncyclopediaTab }> = ({ initialTab = 'warmth' }) => {
  const { state, closeOverlay, openOverlay } = useGameStore();
  const [tab, setTab] = useState<EncyclopediaTab>(initialTab);
  const [selectedZone, setSelectedZone] = useState<ZoneConfig>(WORLD_ZONES[1]);
  const [sceneMode, setSceneMode] = useState<'surface' | 'spirit'>('surface');
  const [selectedCharId, setSelectedCharId] = useState<string>('char_lin');
  const [npcStageView, setNpcStageView] = useState<NpcFormStage>(0);

  const collectedSet = new Set([...state.globalMeta.collectedWarmthIds, ...state.collectedWarmthIds]);
  const discoveredSet = new Set([...state.globalMeta.discoveredZones, ...state.discoveredZones]);
  const getMergedNpcStages = (npcId: string) =>
    Array.from(new Set([...(state.globalMeta.seenNpcStages[npcId] ?? []), ...(state.seenNpcStages[npcId] ?? [])])).sort();

  const discoveredNpcCount = CORE_NPCS.filter((n) => getMergedNpcStages(n.id).length > 0).length;
  const unlockedEndings = state.globalMeta.unlockedEndings;

  const tabs: Array<[EncyclopediaTab, string]> = [
    ['scenes', `场景图鉴 (${Math.min(discoveredSet.size, WORLD_ZONES.length)}/${WORLD_ZONES.length})`],
    ['characters', `角色图鉴 (${discoveredNpcCount + 2}/${CORE_NPCS.length + 2})`],
    ['warmth', `灵佛烟火志 (${collectedSet.size}/${WARMTH_MEMORIES.length})`],
    ['endings', `结局徽章 (${unlockedEndings.length}/3)`],
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3 md:p-5 pointer-events-auto overflow-hidden" role="dialog" aria-label="三合一民俗典籍图鉴">
      <AntiqueScrollPanel sealText="典" className="w-[min(1120px,94vw)] h-[min(720px,88vh)] mx-auto flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#a88452]/35 bg-[#16100c]/92 shrink-0 min-w-0">
          <div className="flex flex-wrap items-center gap-3.5 min-w-0">
            <h2 className="text-[18px] font-bold tracking-[0.2em] text-[#f0dcb7] whitespace-nowrap">灵佛典籍图鉴</h2>
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0d0907] border border-[#6e5638]/55 rounded">
              {tabs.map(([id, label]) => (
                <button
                  key={id} type="button" onClick={() => setTab(id)}
                  className={`px-2.5 py-1.5 text-[12px] tracking-wider transition-colors whitespace-nowrap cursor-pointer ${tab === id ? 'bg-[#342519] text-[#f7e4c1] font-semibold' : 'text-[#9e8969] hover:text-[#e6d5b8]'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <button type="button" onClick={closeOverlay} className="px-3 py-1.5 flex items-center gap-1.5 text-[12px] text-[#d6be96] border border-[#8f7047]/55 hover:border-[#d9b273] rounded-[3px] whitespace-nowrap shrink-0 cursor-pointer">
            <X className="w-3.5 h-3.5" /><span>合卷 (B / ESC)</span>
          </button>
        </div>

        {tab === 'scenes' && <ScenesTab discoveredSet={discoveredSet} selectedZone={selectedZone} setSelectedZone={setSelectedZone} sceneMode={sceneMode} setSceneMode={setSceneMode} />}
        {tab === 'characters' && <CharactersTab selectedCharId={selectedCharId} setSelectedCharId={setSelectedCharId} npcStageView={npcStageView} setNpcStageView={setNpcStageView} getMergedNpcStages={getMergedNpcStages} />}
        {tab === 'warmth' && <WarmthTab collectedSet={collectedSet} onOpenWarmth={(memoryId) => openOverlay({ type: 'warmth', memoryId })} />}
        {tab === 'endings' && <EndingsTab unlockedEndings={unlockedEndings} endingTimestamps={state.globalMeta.endingTimestamps} totalClears={state.globalMeta.totalClears} />}
      </AntiqueScrollPanel>
    </div>
  );
};
