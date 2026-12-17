import React from 'react';
import { WORLD_ZONES, ZoneConfig, ZoneId } from '../../data/worldMap';
import { CORE_NPCS } from '../../data/npcs';
import { WARMTH_MEMORIES } from '../../data/warmthMemories';
import { ASSET_REGISTRY, NpcFormStage } from '../../data/assetRegistry';
import { ENDING_CATALOG, EndingId, formatSaveTimestamp } from '../../store/saveManager';
import { FolkloreAssetArt } from './FolkloreAssetArt';
import { HERO_BIOS, SCENE_SPIRIT_LORE } from './encyclopedia.data';

export const ScenesTab: React.FC<{
  discoveredSet: Set<ZoneId>;
  selectedZone: ZoneConfig;
  setSelectedZone: (z: ZoneConfig) => void;
  sceneMode: 'surface' | 'spirit';
  setSceneMode: (m: 'surface' | 'spirit') => void;
}> = ({ discoveredSet, selectedZone, setSelectedZone, sceneMode, setSceneMode }) => (
  <div className="flex-1 flex flex-col lg:flex-row min-h-0">
    <div className="flex-1 p-5 overflow-y-auto antique-scroll grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 content-start bg-[#120d0a]">
      {WORLD_ZONES.map((zone) => {
        const unlocked = discoveredSet.has(zone.id);
        return (
          <button
            key={zone.id} type="button" onClick={() => setSelectedZone(zone)}
            className={`p-3.5 text-left border rounded-[4px] transition-colors cursor-pointer ${
              selectedZone.id === zone.id ? 'bg-[#2a1f16] border-[#e3be7a]' : unlocked ? 'bg-[#1a130e] border-[#785e3e]/55 hover:border-[#cfa76e]' : 'bg-[#130e0b] border-[#423426]/45 opacity-65'
            }`}
          >
            <div className="text-[11px] text-[#a68f6f]">{zone.compass} · {unlocked ? '已踏足' : '未探索'}</div>
            <div className="text-[15px] font-bold text-[#f2e2c4] mt-1">{zone.codeNumber} {unlocked ? zone.name : '迷雾未开区域'}</div>
            <div className="text-[11px] text-[#b8a180] mt-1 truncate">{unlocked ? zone.subtitle : '待推开镇域封锁后显现'}</div>
          </button>
        );
      })}
    </div>
    <aside className="w-full lg:w-[375px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#a88452]/30 bg-[#16100c]/85 p-5 flex flex-col gap-4 overflow-y-auto antique-scroll min-w-0">
      {discoveredSet.has(selectedZone.id) ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <div className="text-[11px] text-[#a8906e]">{selectedZone.compass}</div>
              <h3 className="text-[18px] font-bold text-[#f4e4c7] break-words">{selectedZone.codeNumber} {selectedZone.name}</h3>
            </div>
            <div className="flex items-center gap-1 p-0.5 bg-[#0e0a08] border border-[#6e5638]/55 rounded shrink-0">
              {(['surface', 'spirit'] as const).map((m) => (
                <button key={m} type="button" onClick={() => setSceneMode(m)} className={`px-2.5 py-1 text-[11px] cursor-pointer whitespace-nowrap ${sceneMode === m ? (m === 'spirit' ? 'bg-[#4d1719] text-[#f7b7ac]' : 'bg-[#362619] text-[#f5e3c1]') : 'text-[#9c8767]'}`}>
                  {m === 'surface' ? '表世界像素' : '里世界考据'}
                </button>
              ))}
            </div>
          </div>
          <div className="w-full aspect-[16/9] overflow-hidden border border-[#8f7047]/55 bg-[#120d0a] rounded-[4px] shrink-0">
            <FolkloreAssetArt asset={ASSET_REGISTRY.scenePreview(selectedZone.id, sceneMode)} alt={`${selectedZone.name} ${sceneMode}`} />
          </div>
          <p className="text-[13px] leading-relaxed text-[#e3d5be] break-words">
            {sceneMode === 'surface' ? selectedZone.description : SCENE_SPIRIT_LORE[selectedZone.id] ?? selectedZone.description}
          </p>
        </>
      ) : (
        <div className="py-12 text-center space-y-2">
          <div className="text-[16px] font-semibold text-[#bba582]">尚未踏足此境</div>
          <p className="text-[12px] text-[#8c785c] break-words">前往安乐镇对应区域实地探访后，将自动收录该地的表里双界场景考据。</p>
        </div>
      )}
    </aside>
  </div>
);

export const CharactersTab: React.FC<{
  selectedCharId: string;
  setSelectedCharId: (id: string) => void;
  npcStageView: NpcFormStage;
  setNpcStageView: (st: NpcFormStage) => void;
  getMergedNpcStages: (npcId: string) => number[];
}> = ({ selectedCharId, setSelectedCharId, npcStageView, setNpcStageView, getMergedNpcStages }) => {
  const activeNpc = CORE_NPCS.find((n) => n.id === selectedCharId) ?? null;
  const heroBio = HERO_BIOS.find((b) => b.id === selectedCharId) ?? null;
  const seenStages = activeNpc ? getMergedNpcStages(activeNpc.id) : [];

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0">
      <div className="w-full lg:w-[320px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#a88452]/30 bg-[#130e0b] p-4 overflow-y-auto antique-scroll space-y-2">
        {HERO_BIOS.map((b) => (
          <button key={b.id} type="button" onClick={() => setSelectedCharId(b.id)} className={`w-full p-3 text-left border rounded-[4px] transition-colors cursor-pointer ${selectedCharId === b.id ? 'bg-[#2a1f16] border-[#e3be7a]' : 'bg-[#1a130e] border-[#6e5638]/50 hover:border-[#cfa76e]'}`}>
            <div className="text-[14px] font-semibold text-[#f3e3c6]">{b.name}</div>
            <div className="text-[11px] text-[#b39b78]">{b.sub}</div>
          </button>
        ))}
        <div className="h-px bg-[#8f7047]/30 my-2" />
        {CORE_NPCS.map((npc) => {
          const seen = getMergedNpcStages(npc.id);
          return (
            <button key={npc.id} type="button" onClick={() => { setSelectedCharId(npc.id); setNpcStageView((seen[0] ?? 0) as NpcFormStage); }} className={`w-full p-3 text-left border rounded-[4px] transition-colors cursor-pointer flex items-center justify-between gap-2 ${selectedCharId === npc.id ? 'bg-[#2a1f16] border-[#e3be7a]' : 'bg-[#1a130e] border-[#6e5638]/45 hover:border-[#cfa76e]'}`}>
              <div className="min-w-0">
                <div className="text-[14px] font-semibold text-[#f2e2c4] truncate">{npc.name}</div>
                <div className="text-[11px] text-[#a89270] truncate">{npc.title}</div>
              </div>
              <span className="font-mono-num text-[11px] text-[#cfa76e] shrink-0">{seen.length}/3 态</span>
            </button>
          );
        })}
      </div>
      <div className="flex-1 min-w-0 p-5 sm:p-6 overflow-y-auto antique-scroll bg-[#16100c]/80">
        {heroBio ? (
          <div className="flex flex-col sm:flex-row gap-6 items-start min-w-0">
            <div
              className={`w-[196px] ${heroBio.h} shrink-0 overflow-hidden rounded-[4px] flex items-center justify-center p-2`}
              style={{ background: 'radial-gradient(ellipse at 50% 48%, rgba(204,162,96,0.16), rgba(14,18,22,0.45) 72%)' }}
            >
              <FolkloreAssetArt asset={heroBio.asset} alt={heroBio.name} />
            </div>
            <div className="space-y-3 flex-1 min-w-0">
              <div className="text-[11px] text-[#bfa57d] tracking-widest">{heroBio.tag}</div>
              <h3 className="text-[22px] font-bold text-[#f4e4c7]">{heroBio.name}</h3>
              <p className="text-[13px] leading-7 text-[#dfd0b8] break-words">{heroBio.bio}</p>
            </div>
          </div>
        ) : activeNpc ? (
          <div className="space-y-5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] text-[#bfa57d]">{activeNpc.title}</div>
                <h3 className="text-[22px] font-bold text-[#f4e4c7]">{activeNpc.name}</h3>
              </div>
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0e0a08] border border-[#6e5638]/55 rounded shrink-0">
                {([0, 1, 2] as NpcFormStage[]).map((st) => (
                  <button key={st} type="button" onClick={() => setNpcStageView(st)} className={`px-2.5 py-1 text-[11px] transition-colors cursor-pointer whitespace-nowrap ${npcStageView === st ? (st === 2 ? 'bg-[#54181a] text-[#f7b5aa]' : 'bg-[#362619] text-[#f5e3c1]') : 'text-[#9c8767] hover:text-[#e6d5b8]'}`}>
                    {['常态', '阳气虚耗', '禁忌畸变'][st]} {seenStages.includes(st) ? '' : '(未目睹)'}
                  </button>
                ))}
              </div>
            </div>
            {seenStages.includes(npcStageView) ? (
              <div className="flex flex-col sm:flex-row gap-6 items-start min-w-0">
                <div className={`w-[210px] h-[280px] shrink-0 overflow-hidden border rounded-[4px] bg-[#120e0b] ${npcStageView === 2 ? 'border-[#c94a3e]' : 'border-[#a88452]/55'}`}>
                  <FolkloreAssetArt asset={ASSET_REGISTRY.npcPortrait(activeNpc.id, npcStageView)} alt={activeNpc.stageNames[npcStageView]} imgStyle={npcStageView === 1 ? { filter: 'saturate(0.35) contrast(1.12)' } : undefined} />
                </div>
                <div className="space-y-3 flex-1 min-w-0">
                  <div className={`text-[14px] font-semibold tracking-wider break-words ${npcStageView === 2 ? 'text-[#f09286]' : 'text-[#e8c688]'}`}>{activeNpc.stageNames[npcStageView]}</div>
                  <p className="text-[13px] leading-7 text-[#e0d2ba] break-words">{activeNpc.stageArchives[npcStageView]}</p>
                </div>
              </div>
            ) : (
              <div className="p-8 bg-[#120d0a] border border-[#5e4a32]/45 text-center space-y-2">
                <div className="text-[15px] text-[#bfa886]">尚未亲眼目睹此形态</div>
                <p className="text-[12px] text-[#8d785c] break-words">
                  {npcStageView === 0 ? `前往对应区域与${activeNpc.name}交谈，即可解锁常态档案。` : npcStageView === 1 ? `开启【黑猫灵视 (Q)】与${activeNpc.name}交谈，即可记录其阳气虚耗之态。` : `破除至少 1 道古刹血封（或推进主线）并开启灵视直面${activeNpc.name}，方可解锁其禁忌畸变真容。`}
                </p>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export const WarmthTab: React.FC<{
  collectedSet: Set<string>;
  onOpenWarmth: (memoryId: string) => void;
}> = ({ collectedSet, onOpenWarmth }) => (
  <div className="flex-1 overflow-y-auto antique-scroll p-6 space-y-5 bg-[#120d0a]">
    {collectedSet.size >= 6 ? (
      <div className="px-5 py-3.5 bg-[#261b0f] border border-[#e3b963]/75 text-center space-y-1 rounded-[4px]">
        <div className="text-[16px] font-bold tracking-[0.22em] text-[#f7d98e]">人间烟火已聚，足破极乐迷梦</div>
        <div className="text-[12px] text-[#d6be96]">已收录 <strong className="font-mono-num text-[#f7d98e]">{collectedSet.size}/10</strong> 则民国平民温情旧忆——第 5 幕真结局关键筹码已就绪。</div>
      </div>
    ) : (
      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#bda684] pb-2 border-b border-[#8f7047]/30">
        <span>全镇 10 处民国人间烟火不受幕次锁定，随时可自由漫游探索。</span>
        <span className="font-mono-num text-[#e6c484]">已收集 {collectedSet.size} / 10（满 6 则开启真结局筹码）</span>
      </div>
    )}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {WARMTH_MEMORIES.map((mem) => {
        const found = collectedSet.has(mem.id);
        return (
          <article key={mem.id} className={`p-4 border rounded-[4px] transition-colors flex flex-col justify-between gap-3 ${found ? 'bg-[#1c1510] border-[#a88452]/50' : 'bg-[#140f0c] border-[#4e3e2d]/40 opacity-70'}`}>
            <div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#9b8463] mb-1">
                <span>{mem.locationLabel}</span>
                <span className="font-mono-num">{found ? mem.stampText : `#${mem.indexNumber} 未收录`}</span>
              </div>
              <h3 className="text-[15px] font-semibold text-[#f1e1c4] tracking-wide mb-1.5">{found ? mem.title : `未寻得的人间旧物 (${mem.indexNumber}/10)`}</h3>
              <p className="text-[12px] text-[#d1bfa3] leading-relaxed">{found ? mem.excerpt : '留意对应区域泛着暖黄/青白萤火微光的老物件，走近按 [E] 即可阅读并收录。'}</p>
            </div>
            {found && (
              <div className="flex items-center justify-between pt-2 border-t border-[#755c3c]/30">
                <span className="text-[11px] text-[#cfa76e]">{mem.inscriptionDate}</span>
                <button type="button" onClick={() => onOpenWarmth(mem.id)} className="text-[12px] text-[#efd090] hover:text-white cursor-pointer whitespace-nowrap">重读全文 ▸</button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  </div>
);

export const EndingsTab: React.FC<{
  unlockedEndings: EndingId[];
  endingTimestamps: Partial<Record<EndingId, number>>;
  totalClears: number;
}> = ({ unlockedEndings, endingTimestamps, totalClears }) => (
  <div className="flex-1 overflow-y-auto antique-scroll p-6 space-y-5 bg-[#120d0a]">
    <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#bda684] pb-2 border-b border-[#8f7047]/30">
      <span>跨周目永久保留已达成的三结局徽章与累计通关记录。</span>
      <span className="font-mono-num text-[#e6c484]">已解锁 {unlockedEndings.length} / 3 · 累计通关 {totalClears} 次</span>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {(['true_dawn', 'normal_burn', 'bad_bliss'] as EndingId[]).map((eid) => {
        const info = ENDING_CATALOG[eid];
        const unlocked = unlockedEndings.includes(eid);
        return (
          <article key={eid} className={`border rounded-[5px] overflow-hidden flex flex-col ${unlocked ? (eid === 'true_dawn' ? 'bg-[#22190e] border-[#e6be6c]/80' : 'bg-[#1b1310] border-[#a88452]/60') : 'bg-[#140f0c] border-[#4e3e2d]/45 opacity-75'}`}>
            <div className="aspect-[16/9] bg-[#0e0a08] overflow-hidden border-b border-[#6e5638]/40">
              <FolkloreAssetArt asset={ASSET_REGISTRY.endingArt(eid)} alt={info.title} imgStyle={unlocked ? undefined : { filter: 'brightness(0.18) saturate(0) blur(1px)' }} />
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className={unlocked ? 'text-[#f2d085] font-semibold' : 'text-[#8c775c]'}>{info.code}</span>
                  <span className="font-mono-num text-[#9c8462]">{unlocked ? formatSaveTimestamp(endingTimestamps[eid]) : '未达成'}</span>
                </div>
                <h3 className="text-[18px] font-bold text-[#f4e4c7] tracking-wider">{unlocked ? `《${info.title}》` : '？？？'}</h3>
                <p className="text-[12px] text-[#cbb694] leading-relaxed">{unlocked ? info.subtitle : info.hint}</p>
              </div>
              <div className="text-[11px] text-[#9b8463] pt-2 border-t border-[#6e5638]/30">{unlocked ? '◆ 已收入永久图鉴阁' : `◇ 条件：${info.hint}`}</div>
            </div>
          </article>
        );
      })}
    </div>
  </div>
);
