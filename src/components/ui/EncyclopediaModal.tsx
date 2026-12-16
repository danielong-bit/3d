import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useGameStore, EncyclopediaTab } from '../../store/gameStore';
import { WORLD_ZONES, ZoneConfig } from '../../data/worldMap';
import { CORE_NPCS } from '../../data/npcs';
import { WARMTH_MEMORIES } from '../../data/warmthMemories';
import { ASSET_REGISTRY, NpcFormStage } from '../../data/assetRegistry';
import { ENDING_CATALOG, EndingId, formatSaveTimestamp } from '../../store/saveManager';
import { FolkloreAssetArt } from './FolkloreAssetArt';

interface EncyclopediaModalProps {
  initialTab?: EncyclopediaTab;
}

const SCENE_SPIRIT_LORE: Record<string, string> = {
  zone_9_archway: '坊额在灵视下现出血封篆印“只记生辰，不计归期”，外侧浓雾乃百年执念凝成的界墙。',
  zone_1_street: '夹道法线暗墙藏着未烧尽的许愿名册，红皮贩卖机玻璃中映满纸人虚影。',
  zone_5_lin_house: '祖龛供桌暗藏林小盏本名裂纹牌位，门前石狮眼眶塞满干涸红纸团。',
  zone_6_paper_shop: '笑脸纸人随人视线缓缓转头，柜台后隐藏生人纸娘与五方红线朱砂阵。',
  zone_3_school: '绿色应急灯下坐满民国童子残影，围墙尽头锈蚀铁门紧锁西北老宅秘密。',
  zone_4_mystery_house: '智净法师昔年藏身之所，四张佛经残页拼出“极乐在心”真言与第一道血封机关。',
  zone_7_pier: '青雾运河飘荡无重量的空影，售票亭里堆满终点写着“极乐”的冥币船票。',
  zone_8_graveyard: '荒坡四盏白纸灯笼按平民卒年排列，点亮后可唤醒石匣中的镇魂铜铃。',
  zone_2_temple: '内院露天青铜香炉绝无户外蒲团，后院古井压着百年湿发血封，正殿大雄宝殿随血封碎裂而开。',
};

type CharacterEntryId = 'char_lin' | 'char_cat' | string;

export const EncyclopediaModal: React.FC<EncyclopediaModalProps> = ({
  initialTab = 'warmth',
}) => {
  const { state, closeOverlay, openOverlay } = useGameStore();
  const [tab, setTab] = useState<EncyclopediaTab>(initialTab);

  // Scene tab state
  const [selectedZone, setSelectedZone] = useState<ZoneConfig>(WORLD_ZONES[1]);
  const [sceneMode, setSceneMode] = useState<'surface' | 'spirit'>('surface');

  // Character tab state
  const [selectedCharId, setSelectedCharId] = useState<CharacterEntryId>('char_lin');
  const [npcStageView, setNpcStageView] = useState<NpcFormStage>(0);

  // Merge current run + permanent cross-playthrough globalMeta archive!
  const collectedSet = new Set<string>([
    ...state.globalMeta.collectedWarmthIds,
    ...state.collectedWarmthIds,
  ]);
  const discoveredSet = new Set<string>([
    ...state.globalMeta.discoveredZones,
    ...state.discoveredZones,
  ]);
  const collectedWarmthCount = collectedSet.size;

  const getMergedNpcStages = (npcId: string): number[] => {
    const s = new Set<number>([
      ...(state.globalMeta.seenNpcStages[npcId] ?? []),
      ...(state.seenNpcStages[npcId] ?? []),
    ]);
    return Array.from(s).sort();
  };

  const discoveredNpcCount = CORE_NPCS.filter((n) => getMergedNpcStages(n.id).length > 0).length;
  const activeNpc = CORE_NPCS.find((n) => n.id === selectedCharId) ?? null;
  const seenStages = activeNpc ? getMergedNpcStages(activeNpc.id) : [];
  const unlockedEndings = state.globalMeta.unlockedEndings;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 md:p-6 pointer-events-auto"
      role="dialog"
      aria-label="三合一民俗典籍图鉴"
    >
      <div
        className="parchment-scroll relative w-full max-w-[1080px] h-[min(720px,90vh)] flex flex-col overflow-hidden"
        style={{ borderRadius: '6px' }}
      >
        {/* Header + 3-in-1 Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-[#a88452]/35 bg-[#16100c]">
          <div className="flex flex-wrap items-center gap-5">
            <h2 className="text-[19px] font-bold tracking-[0.2em] text-[#f0dcb7] whitespace-nowrap">
              灵佛典籍图鉴
            </h2>

            <div className="flex items-center gap-1 p-1 bg-[#0d0907] border border-[#6e5638]/55 rounded">
              <button
                type="button"
                onClick={() => setTab('scenes')}
                className={`px-3 py-1.5 text-[12px] tracking-wider transition-colors whitespace-nowrap cursor-pointer ${
                  tab === 'scenes'
                    ? 'bg-[#342519] text-[#f7e4c1] font-semibold'
                    : 'text-[#9e8969] hover:text-[#e6d5b8]'
                }`}
              >
                场景图鉴 ({Math.min(discoveredSet.size, WORLD_ZONES.length)}/{WORLD_ZONES.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('characters')}
                className={`px-3 py-1.5 text-[12px] tracking-wider transition-colors whitespace-nowrap cursor-pointer ${
                  tab === 'characters'
                    ? 'bg-[#342519] text-[#f7e4c1] font-semibold'
                    : 'text-[#9e8969] hover:text-[#e6d5b8]'
                }`}
              >
                角色图鉴 ({discoveredNpcCount + 2}/{CORE_NPCS.length + 2})
              </button>
              <button
                type="button"
                onClick={() => setTab('warmth')}
                className={`px-3 py-1.5 text-[12px] tracking-wider transition-colors whitespace-nowrap cursor-pointer ${
                  tab === 'warmth'
                    ? 'bg-[#342519] text-[#f7e4c1] font-semibold'
                    : 'text-[#9e8969] hover:text-[#e6d5b8]'
                }`}
              >
                灵佛烟火志 ({collectedWarmthCount}/{WARMTH_MEMORIES.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('endings')}
                className={`px-3 py-1.5 text-[12px] tracking-wider transition-colors whitespace-nowrap cursor-pointer ${
                  tab === 'endings'
                    ? 'bg-[#342519] text-[#f7e4c1] font-semibold'
                    : 'text-[#9e8969] hover:text-[#e6d5b8]'
                }`}
              >
                结局徽章 ({unlockedEndings.length}/3)
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={closeOverlay}
            className="px-3 py-1.5 flex items-center gap-1.5 text-[12px] text-[#d6be96] border border-[#8f7047]/50 hover:border-[#d9b273] transition-colors whitespace-nowrap cursor-pointer"
            style={{ borderRadius: '3px' }}
          >
            <X className="w-3.5 h-3.5" />
            <span>合卷 (B / ESC)</span>
          </button>
        </div>

        {/* ============ TAB 1: 场景图鉴 (9 Zones + Surface/Spirit Toggle) ============ */}
        {tab === 'scenes' && (
          <div className="flex-1 flex flex-col lg:flex-row min-h-0">
            <div className="flex-1 p-5 overflow-y-auto antique-scroll grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 content-start bg-[#120d0a]">
              {WORLD_ZONES.map((zone) => {
                const unlocked = discoveredSet.has(zone.id);
                const active = selectedZone.id === zone.id;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => setSelectedZone(zone)}
                    className={`p-3.5 text-left border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2a1f16] border-[#e3be7a]'
                        : unlocked
                          ? 'bg-[#1a130e] border-[#785e3e]/55 hover:border-[#cfa76e]'
                          : 'bg-[#130e0b] border-[#423426]/45 opacity-65'
                    }`}
                    style={{ borderRadius: '4px' }}
                  >
                    <div className="text-[11px] text-[#a68f6f]">
                      {zone.compass} · {unlocked ? '已踏足' : '未探索'}
                    </div>
                    <div className="text-[15px] font-bold text-[#f2e2c4] mt-1">
                      {zone.codeNumber} {unlocked ? zone.name : '迷雾未开区域'}
                    </div>
                    <div className="text-[11px] text-[#b8a180] mt-1 truncate">
                      {unlocked ? zone.subtitle : '待推开镇域封锁后显现'}
                    </div>
                  </button>
                );
              })}
            </div>

            <aside className="w-full lg:w-[390px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#a88452]/30 bg-[#16100c] p-5 flex flex-col gap-4 overflow-y-auto antique-scroll">
              {discoveredSet.has(selectedZone.id) ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-[#a8906e]">{selectedZone.compass}</div>
                      <h3 className="text-[18px] font-bold text-[#f4e4c7]">
                        {selectedZone.codeNumber} {selectedZone.name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 p-0.5 bg-[#0e0a08] border border-[#6e5638]/55 rounded">
                      <button
                        type="button"
                        onClick={() => setSceneMode('surface')}
                        className={`px-2.5 py-1 text-[11px] cursor-pointer ${
                          sceneMode === 'surface'
                            ? 'bg-[#362619] text-[#f5e3c1]'
                            : 'text-[#9c8767]'
                        }`}
                      >
                        表世界像素
                      </button>
                      <button
                        type="button"
                        onClick={() => setSceneMode('spirit')}
                        className={`px-2.5 py-1 text-[11px] cursor-pointer ${
                          sceneMode === 'spirit'
                            ? 'bg-[#4d1719] text-[#f7b7ac]'
                            : 'text-[#9c8767]'
                        }`}
                      >
                        里世界考据
                      </button>
                    </div>
                  </div>

                  <div
                    className="w-full aspect-[16/9] overflow-hidden border border-[#8f7047]/55 bg-[#120d0a]"
                    style={{ borderRadius: '4px' }}
                  >
                    <FolkloreAssetArt
                      asset={ASSET_REGISTRY.scenePreview(selectedZone.id, sceneMode)}
                      alt={`${selectedZone.name} ${sceneMode}`}
                    />
                  </div>

                  <p className="text-[13px] leading-relaxed text-[#e3d5be]">
                    {sceneMode === 'surface'
                      ? selectedZone.description
                      : SCENE_SPIRIT_LORE[selectedZone.id] ?? selectedZone.description}
                  </p>
                </>
              ) : (
                <div className="py-12 text-center space-y-2">
                  <div className="text-[16px] font-semibold text-[#bba582]">尚未踏足此境</div>
                  <p className="text-[12px] text-[#8c785c]">
                    前往灵佛镇对应区域实地探访后，将自动收录该地的表里双界场景考据。
                  </p>
                </div>
              )}
            </aside>
          </div>
        )}

        {/* ============ TAB 2: 角色图鉴 (林小盏 + 黑猫 + 7 Core NPCs 三态切换) ============ */}
        {tab === 'characters' && (
          <div className="flex-1 flex flex-col lg:flex-row min-h-0">
            <div className="w-full lg:w-[320px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#a88452]/30 bg-[#130e0b] p-4 overflow-y-auto antique-scroll space-y-2">
              {/* Protagonist & Black Cat */}
              <button
                type="button"
                onClick={() => setSelectedCharId('char_lin')}
                className={`w-full p-3 text-left border transition-colors cursor-pointer ${
                  selectedCharId === 'char_lin'
                    ? 'bg-[#2a1f16] border-[#e3be7a]'
                    : 'bg-[#1a130e] border-[#6e5638]/50 hover:border-[#cfa76e]'
                }`}
                style={{ borderRadius: '4px' }}
              >
                <div className="text-[14px] font-semibold text-[#f3e3c6]">林小盏</div>
                <div className="text-[11px] text-[#b39b78]">提灯归乡人 · 主角档案</div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedCharId('char_cat')}
                className={`w-full p-3 text-left border transition-colors cursor-pointer ${
                  selectedCharId === 'char_cat'
                    ? 'bg-[#2a1f16] border-[#e3be7a]'
                    : 'bg-[#1a130e] border-[#6e5638]/50 hover:border-[#cfa76e]'
                }`}
                style={{ borderRadius: '4px' }}
              >
                <div className="text-[14px] font-semibold text-[#f3e3c6]">玄猫（黑猫灵伴）</div>
                <div className="text-[11px] text-[#b39b78]">破雾引路灵兽 · 预警与灵视之源</div>
              </button>

              <div className="h-px bg-[#8f7047]/30 my-2" />

              {CORE_NPCS.map((npc) => {
                const seen = getMergedNpcStages(npc.id);
                const active = selectedCharId === npc.id;
                return (
                  <button
                    key={npc.id}
                    type="button"
                    onClick={() => {
                      setSelectedCharId(npc.id);
                      const firstUnlocked = (seen[0] ?? 0) as NpcFormStage;
                      setNpcStageView(firstUnlocked);
                    }}
                    className={`w-full p-3 text-left border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      active
                        ? 'bg-[#2a1f16] border-[#e3be7a]'
                        : 'bg-[#1a130e] border-[#6e5638]/45 hover:border-[#cfa76e]'
                    }`}
                    style={{ borderRadius: '4px' }}
                  >
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold text-[#f2e2c4] truncate">
                        {npc.name}
                      </div>
                      <div className="text-[11px] text-[#a89270] truncate">{npc.title}</div>
                    </div>
                    <span className="font-mono-num text-[11px] text-[#cfa76e] shrink-0">
                      {seen.length}/3 态
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right Character Detail & 3-State Portrait Switcher */}
            <div className="flex-1 p-6 overflow-y-auto antique-scroll bg-[#16100c]">
              {selectedCharId === 'char_lin' ? (
                <div className="flex flex-col sm:flex-row gap-6">
                  <div className="w-[210px] h-[300px] shrink-0 overflow-hidden border border-[#a88452]/55" style={{ borderRadius: '4px' }}>
                    <FolkloreAssetArt asset={ASSET_REGISTRY.linFullBody()} alt="林小盏" />
                  </div>
                  <div className="space-y-3">
                    <div className="text-[11px] text-[#bfa57d] tracking-widest">主角档案</div>
                    <h3 className="text-[22px] font-bold text-[#f4e4c7]">林小盏</h3>
                    <p className="text-[13px] leading-7 text-[#dfd0b8]">
                      失业后带着一只收养的黑猫，偶然在短视频里刷到“灵佛古镇许愿极灵”的怪异推送。提着祖传老式黄铜油灯踏入青石牌坊后，归途骤然被浓雾封死。她在寻找出路的过程中，逐渐发现这座百年古镇与自己早已失落的林氏身世息息相关。
                    </p>
                  </div>
                </div>
              ) : selectedCharId === 'char_cat' ? (
                <div className="flex flex-col sm:flex-row gap-6">
                  <div className="w-[210px] h-[270px] shrink-0 overflow-hidden border border-[#a88452]/55" style={{ borderRadius: '4px' }}>
                    <FolkloreAssetArt asset={ASSET_REGISTRY.blackCatPortrait()} alt="黑猫" />
                  </div>
                  <div className="space-y-3">
                    <div className="text-[11px] text-[#bfa57d] tracking-widest">灵伴档案</div>
                    <h3 className="text-[22px] font-bold text-[#f4e4c7]">玄猫 · 黑猫灵伴</h3>
                    <p className="text-[13px] leading-7 text-[#dfd0b8]">
                      始终紧随林小盏身后的通灵黑猫。靠近封锁阴门或潜藏异变时会自动弓背炸毛预警，更可借其双瞳开启【黑猫灵视 (Q)】，撕开网红古镇繁华假象，直视红白民俗真相与镇民的虚耗畸变之态。
                    </p>
                  </div>
                </div>
              ) : activeNpc ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] text-[#bfa57d]">{activeNpc.title}</div>
                      <h3 className="text-[22px] font-bold text-[#f4e4c7]">{activeNpc.name}</h3>
                    </div>

                    {/* 3-State Toggle Buttons */}
                    <div className="flex items-center gap-1 p-1 bg-[#0e0a08] border border-[#6e5638]/55 rounded">
                      {([0, 1, 2] as NpcFormStage[]).map((st) => {
                        const unlocked = seenStages.includes(st);
                        const label = st === 0 ? '常态' : st === 1 ? '阳气虚耗' : '禁忌畸变';
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setNpcStageView(st)}
                            className={`px-3 py-1 text-[11px] transition-colors cursor-pointer ${
                              npcStageView === st
                                ? st === 2
                                  ? 'bg-[#54181a] text-[#f7b5aa]'
                                  : 'bg-[#362619] text-[#f5e3c1]'
                                : 'text-[#9c8767] hover:text-[#e6d5b8]'
                            }`}
                          >
                            {label} {unlocked ? '' : '(未目睹)'}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {seenStages.includes(npcStageView) ? (
                    <div className="flex flex-col sm:flex-row gap-6">
                      <div
                        className={`w-[220px] h-[290px] shrink-0 overflow-hidden border ${
                          npcStageView === 2 ? 'border-[#c94a3e]' : 'border-[#a88452]/55'
                        }`}
                        style={{ borderRadius: '4px' }}
                      >
                        <FolkloreAssetArt
                          asset={ASSET_REGISTRY.npcPortrait(activeNpc.id, npcStageView)}
                          alt={activeNpc.stageNames[npcStageView]}
                          imgStyle={
                            npcStageView === 1
                              ? { filter: 'saturate(0.35) contrast(1.12)' }
                              : undefined
                          }
                        />
                      </div>
                      <div className="space-y-3">
                        <div
                          className={`text-[14px] font-semibold tracking-wider ${
                            npcStageView === 2 ? 'text-[#f09286]' : 'text-[#e8c688]'
                          }`}
                        >
                          {activeNpc.stageNames[npcStageView]}
                        </div>
                        <p className="text-[13px] leading-7 text-[#e0d2ba]">
                          {activeNpc.stageArchives[npcStageView]}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-8 bg-[#120d0a] border border-[#5e4a32]/45 text-center space-y-2">
                      <div className="text-[15px] text-[#bfa886]">尚未亲眼目睹此形态</div>
                      <p className="text-[12px] text-[#8d785c]">
                        {npcStageView === 0
                          ? `前往对应区域与${activeNpc.name}交谈，即可解锁常态档案。`
                          : npcStageView === 1
                            ? `开启【黑猫灵视 (Q)】与${activeNpc.name}交谈，即可记录其阳气虚耗之态。`
                            : `破除至少 1 道古刹血封（或推进主线）并开启灵视直面${activeNpc.name}，方可解锁其禁忌畸变真容。`}
                      </p>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        )}

        {/* ============ TAB 3: 灵佛烟火志 (All 10 Civilian Memories + 6/10 Golden Banner) ============ */}
        {tab === 'warmth' && (
          <div className="flex-1 overflow-y-auto antique-scroll p-6 space-y-5 bg-[#120d0a]">
            {/* Golden True-Ending Banner when >= 6 collected */}
            {collectedWarmthCount >= 6 ? (
              <div className="px-5 py-3.5 bg-[#261b0f] border border-[#e3b963]/75 text-center space-y-1" style={{ borderRadius: '4px' }}>
                <div className="text-[16px] font-bold tracking-[0.22em] text-[#f7d98e]">
                  人间烟火已聚，足破极乐迷梦
                </div>
                <div className="text-[12px] text-[#d6be96]">
                  已收录 <strong className="font-mono-num text-[#f7d98e]">{collectedWarmthCount}/10</strong> 则民国平民温情旧忆——第 5 幕真结局关键筹码已就绪。
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#bda684] pb-2 border-b border-[#8f7047]/30">
                <span>
                  全镇 10 处民国人间烟火不受幕次锁定，随时可自由漫游探索。
                </span>
                <span className="font-mono-num text-[#e6c484]">
                  已收集 {collectedWarmthCount} / 10（满 6 则开启真结局筹码）
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {WARMTH_MEMORIES.map((mem) => {
                const found = collectedSet.has(mem.id);
                return (
                  <article
                    key={mem.id}
                    className={`p-4 border transition-colors flex flex-col justify-between gap-3 ${
                      found
                        ? 'bg-[#1c1510] border-[#a88452]/50'
                        : 'bg-[#140f0c] border-[#4e3e2d]/40 opacity-70'
                    }`}
                    style={{ borderRadius: '4px' }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#9b8463] mb-1">
                        <span>
                          {mem.locationLabel}
                        </span>
                        <span className="font-mono-num">
                          {found ? mem.stampText : `#${mem.indexNumber} 未收录`}
                        </span>
                      </div>
                      <h3 className="text-[15px] font-semibold text-[#f1e1c4] tracking-wide mb-1.5">
                        {found ? mem.title : `未寻得的人间旧物 (${mem.indexNumber}/10)`}
                      </h3>
                      <p className="text-[12px] text-[#d1bfa3] leading-relaxed">
                        {found
                          ? mem.excerpt
                          : '留意对应区域泛着暖黄/青白萤火微光的老物件，走近按 [E] 即可阅读并收录。'}
                      </p>
                    </div>

                    {found && (
                      <div className="flex items-center justify-between pt-2 border-t border-[#755c3c]/30">
                        <span className="text-[11px] text-[#cfa76e]">{mem.inscriptionDate}</span>
                        <button
                          type="button"
                          onClick={() => openOverlay({ type: 'warmth', memoryId: mem.id })}
                          className="text-[12px] text-[#efd090] hover:text-white cursor-pointer whitespace-nowrap"
                        >
                          重读全文 ▸
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* ============ TAB 4: 结局徽章（跨周目永久成就收集） ============ */}
        {tab === 'endings' && (
          <div className="flex-1 overflow-y-auto antique-scroll p-6 space-y-5 bg-[#120d0a]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#bda684] pb-2 border-b border-[#8f7047]/30">
              <span>跨周目永久保留已达成的三结局徽章与累计通关记录。</span>
              <span className="font-mono-num text-[#e6c484]">
                已解锁 {unlockedEndings.length} / 3 · 累计通关 {state.globalMeta.totalClears} 次
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(['true_dawn', 'normal_burn', 'bad_bliss'] as EndingId[]).map((eid) => {
                const info = ENDING_CATALOG[eid];
                const unlocked = unlockedEndings.includes(eid);
                const ts = state.globalMeta.endingTimestamps[eid];
                return (
                  <article
                    key={eid}
                    className={`border overflow-hidden flex flex-col ${
                      unlocked
                        ? eid === 'true_dawn'
                          ? 'bg-[#22190e] border-[#e6be6c]/80'
                          : 'bg-[#1b1310] border-[#a88452]/60'
                        : 'bg-[#140f0c] border-[#4e3e2d]/45 opacity-75'
                    }`}
                    style={{ borderRadius: '5px' }}
                  >
                    <div className="aspect-[16/9] bg-[#0e0a08] overflow-hidden border-b border-[#6e5638]/40">
                      <FolkloreAssetArt
                        asset={ASSET_REGISTRY.endingArt(eid)}
                        alt={info.title}
                        imgStyle={
                          unlocked
                            ? undefined
                            : { filter: 'brightness(0.18) saturate(0) blur(1px)' }
                        }
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className={unlocked ? 'text-[#f2d085] font-semibold' : 'text-[#8c775c]'}>
                            {info.code}
                          </span>
                          <span className="font-mono-num text-[#9c8462]">
                            {unlocked ? formatSaveTimestamp(ts) : '未达成'}
                          </span>
                        </div>
                        <h3 className="text-[18px] font-bold text-[#f4e4c7] tracking-wider">
                          {unlocked ? `《${info.title}》` : '？？？'}
                        </h3>
                        <p className="text-[12px] text-[#cbb694] leading-relaxed">
                          {unlocked ? info.subtitle : info.hint}
                        </p>
                      </div>
                      <div className="text-[11px] text-[#9b8463] pt-2 border-t border-[#6e5638]/30">
                        {unlocked ? '◆ 已收入永久图鉴阁' : '◇ 条件：' + info.hint}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
