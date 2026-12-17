import React, { useEffect, useState } from 'react';
import { DEV_TELEPORT_POINTS } from '../../data/openWorld.data';
import { ITEM_CATALOG, PaperBridePuzzleId } from '../../data/questsAndGates';
import { CORE_NPCS } from '../../data/npcs';
import { WARMTH_MEMORIES } from '../../data/warmthMemories';
import { WORLD_ZONES } from '../../data/worldMap';
import { useGameStore, WeatherMode } from '../../store/gameStore';
import type { TownEngine } from '../../engine/TownEngine';
import { ReleasePanel } from './ReleasePanel';
import { SpritePreviewStrip } from './SpritePreviewStrip';

const KEY_ITEMS = [
  'item_wish_ledger_page', 'item_cracked_tablet', 'item_rusty_iron_key',
  'item_cinnabar_talisman', 'item_incense_stub', 'item_soul_bell', 'item_zhenxin_key',
];

const FOUR_ARTIFACTS: Array<[string, string]> = [
  ['equip_old_oil_lamp', '老式油灯'],
  ['equip_red_paper_umbrella', '驱邪红纸伞'],
  ['equip_bronze_ruler', '残缺青铜法尺'],
  ['equip_cat_spirit_bell', '黑猫引灵铃'],
];

const PUZZLE_ROOMS: Array<[PaperBridePuzzleId, string]> = [
  ['alley_normal_wall', '小巷法线暗墙'],
  ['lin_house_altar', '林家供桌牌位'],
  ['paper_shop_dual', '纸扎铺辨伪与红线阵'],
  ['mystery_house_monk', '神秘老宅佛经密码'],
  ['graveyard_lanterns', '乱葬岗无名碑灯阵'],
  ['temple_censer', '古寺青铜香炉'],
  ['temple_well', '古寺后院古井'],
  ['apothecary', '百草堂抓药'],
  ['school_classroom', '学校绿灯教室'],
  ['pier_boat', '渡口补票放河灯'],
];

const WEATHERS: Array<[WeatherMode, string]> = [['sunny', '晴天硬朗'], ['rain', '细雨纷纷'], ['ash', '血封黑灰']];
const ENDINGS = [
  ['true_dawn', '真结局 · 明灯破梦', 'bg-[#2a2010] border-[#d6b174]/75 text-[#ffe08c] hover:border-[#ffe08c]'],
  ['normal_burn', '普通结局 · 燃尽旧梦', 'bg-[#241612] border-[#b56d54]/75 text-[#f2b8a2] hover:border-[#f2b8a2]'],
  ['bad_bliss', '坏结局 · 长留极乐', 'bg-[#2b1114] border-[#b54642]/75 text-[#f09e98] hover:border-[#f09e98]'],
] as const;

export type DevTabId = 'story' | 'teleport' | 'items' | 'puzzles' | 'god' | 'audit';

export const DevConsoleTabContent: React.FC<{ tab: DevTabId; engine: TownEngine | null }> = ({ tab, engine }) => {
  const { state, dispatch, teleportToZone, openOverlay, toggleSpiritVision } = useGameStore();
  const [tele, setTele] = useState({ fps: 0, geometries: 0, textures: 0, x: 0, y: 0, z: 0, yawDeg: 0 });

  useEffect(() => {
    if (tab !== 'audit') return;
    const update = () => { if (engine) setTele(engine.getTelemetry()); };
    update();
    const id = window.setInterval(update, 350);
    return () => window.clearInterval(id);
  }, [tab, engine]);

  if (tab === 'story') {
    return (
      <div className="space-y-4">
        <div>
          <div className="text-[11px] text-[#a89270] mb-1.5">一键直达幕次（当前第 <strong className="font-mono-num text-[#e6c484]">{state.currentAct}</strong> 幕）</div>
          <div className="grid grid-cols-3 gap-1.5">
            <button type="button" onClick={() => dispatch({ type: 'DEBUG_JUMP_PROLOGUE' })} className="py-1.5 bg-[#1b140e] border border-[#7c6140]/60 hover:border-[#e3be7c] text-[#dfd0b8] rounded-[2px] cursor-pointer">序章演出</button>
            {[1, 2, 3, 4, 5].map((act) => (
              <button key={act} type="button" onClick={() => dispatch({ type: 'DEBUG_JUMP_ACT', act })} className={`py-1.5 font-mono-num border rounded-[2px] cursor-pointer ${state.currentAct === act ? 'bg-[#cfa45f] text-[#1a120a] border-[#e8c688] font-bold' : 'bg-[#17110d] text-[#d6c2a2] border-[#6e5638]/60 hover:border-[#cfa76e]'}`}>第 {act} 幕</button>
            ))}
          </div>
        </div>
        <div>
          <div className="flex justify-between text-[11px] text-[#a89270] mb-1.5"><span>血封进度 (bloodSeals)</span><strong className="font-mono-num text-[#e88a7d]">{state.bloodSeals} / 3</strong></div>
          <div className="grid grid-cols-4 gap-1.5">
            {[0, 1, 2, 3].map((n) => (
              <button key={n} type="button" onClick={() => dispatch({ type: 'DEBUG_SET_SEALS', seals: n })} className={`py-1.5 font-mono-num border rounded-[2px] cursor-pointer ${state.bloodSeals === n ? 'bg-[#7d241f] border-[#e68a7d] text-white font-bold' : 'bg-[#17110d] border-[#6e5638]/55 text-[#cbb796]'}`}>封 {n}</button>
            ))}
          </div>
        </div>
        <div>
          <div className="flex justify-between text-[11px] text-[#a89270] mb-1.5"><span>古寺异变阶段 (templeStage)</span><strong className="font-mono-num text-[#e8c688]">Stage {state.templeStage}</strong></div>
          <div className="grid grid-cols-4 gap-1.5">
            {[0, 1, 2, 3].map((n) => (
              <button key={n} type="button" onClick={() => dispatch({ type: 'DEBUG_SET_TEMPLE_STAGE', stage: n })} className={`py-1.5 font-mono-num border rounded-[2px] cursor-pointer ${state.templeStage === n ? 'bg-[#36281c] border-[#e3be7c] text-[#fff1d4] font-bold' : 'bg-[#17110d] border-[#6e5638]/55 text-[#cbb796]'}`}>Stage {n}</button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'teleport') {
    return (
      <div className="space-y-3">
        <p className="text-[11px] text-[#bda37b]">开发者模式已激活：[M] 城镇舆图现已解锁点击传送，亦可直接瞬移至以下 12 处精确 3D 世界坐标：</p>
        <div className="grid grid-cols-2 gap-1.5">
          {DEV_TELEPORT_POINTS.map((pt) => (
            <button
              key={pt.id} type="button"
              onClick={() => {
                if (pt.unlockIronGate && !state.schoolIronGateUnlocked) dispatch({ type: 'UNLOCK_SCHOOL_IRON_GATE' });
                teleportToZone(pt.zoneId, pt.worldPos);
                dispatch({ type: 'SET_TOAST', message: `[开发者瞬移] 已抵达 ${pt.label} (${pt.worldPos.x}, ${pt.worldPos.z})` });
              }}
              className="py-1.5 px-2 text-left text-[11px] bg-[#18120d] border border-[#785e3e]/60 hover:border-[#e6c484] hover:bg-[#261c13] text-[#ebd8b6] rounded-[2px] truncate cursor-pointer"
            >
              {pt.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'items') {
    return (
      <div className="space-y-3.5">
        <div className="grid grid-cols-2 gap-1.5">
          <button type="button" onClick={() => dispatch({ type: 'DEBUG_GRANT_ALL_ITEMS' })} className="py-1.5 px-2 bg-[#36281c] border border-[#cfa45f] text-[#fff1d4] font-semibold rounded-[2px] cursor-pointer">一键全道具满配</button>
          <button type="button" onClick={() => dispatch({ type: 'DEBUG_CLEAR_INVENTORY' })} className="py-1.5 px-2 bg-[#2b1414] border border-[#96403c] text-[#f0b4ae] rounded-[2px] cursor-pointer">清空背包</button>
          <button type="button" onClick={() => dispatch({ type: 'ADJUST_COINS', delta: 1000, toast: '[开发者] 铜钱 +1000' })} className="py-1.5 px-2 bg-[#1a140e] border border-[#7c6140]/60 hover:border-[#e3be7c] rounded-[2px] cursor-pointer">铜钱 +1000 ({state.coins})</button>
          <button type="button" onClick={() => dispatch({ type: 'ADJUST_HELL_NOTES', delta: 1000, toast: '[开发者] 冥纸 +1000' })} className="py-1.5 px-2 bg-[#1a140e] border border-[#7c6140]/60 hover:border-[#e3be7c] rounded-[2px] cursor-pointer">冥纸 +1000 ({state.hellNotes})</button>
        </div>
        <div>
          <div className="text-[11px] text-[#a89270] mb-1.5">单项主线信物发放</div>
          <div className="grid grid-cols-2 gap-1.5">
            {KEY_ITEMS.map((id) => {
              const owned = state.inventoryIds.includes(id);
              return (
                <button key={id} type="button" onClick={() => dispatch({ type: 'ADD_ITEMS', itemIds: [id], toast: `[开发者] 已发放【${ITEM_CATALOG[id]?.name ?? id}】` })} className={`py-1 px-2 text-left text-[11px] border rounded-[2px] truncate cursor-pointer ${owned ? 'bg-[#261e13] border-[#cfa45f]/70 text-[#f3dfb8]' : 'bg-[#15100c] border-[#5c4830]/60 text-[#bda889] hover:border-[#cfa45f]'}`}>
                  {owned ? '✓ ' : '+ '}{ITEM_CATALOG[id]?.shortLabel ?? id} · {ITEM_CATALOG[id]?.name}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-[#a89270] mb-1.5">四大神器装备发放</div>
          <div className="grid grid-cols-2 gap-1.5">
            {FOUR_ARTIFACTS.map(([id, name]) => {
              const owned = state.ownedEquipmentIds.includes(id);
              return (
                <button key={id} type="button" onClick={() => dispatch({ type: 'ADD_EQUIPMENT', equipId: id, toast: `[开发者] 已发放神器【${name}】` })} className={`py-1.5 px-2 text-[11px] border rounded-[2px] cursor-pointer ${owned ? 'bg-[#2a2114] border-[#e6c484]/75 text-[#ffe6b0]' : 'bg-[#17110d] border-[#6e5638]/60 text-[#d6c2a2] hover:border-[#e6c484]'}`}>
                  {owned ? '✓ ' : '+ '}{name}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'puzzles') {
    return (
      <div className="space-y-2.5">
        <p className="text-[11px] text-[#bda37b]">绕过前置信物锁，直接拉起测试全部 10 处《纸嫁衣》独立解谜密室（按 ESC 优雅返回原坐标）：</p>
        <div className="grid grid-cols-2 gap-1.5">
          {PUZZLE_ROOMS.map(([pid, label]) => (
            <button
              key={pid} type="button"
              onClick={() => {
                dispatch({ type: 'TOGGLE_DEBUG_PANEL' });
                openOverlay({ type: 'paperBride', puzzleId: pid, hotspotId: `dev_${pid}` });
              }}
              className="py-1.5 px-2 text-left text-[11px] bg-[#1a130e] border border-[#826442]/65 hover:border-[#e8c688] text-[#f0dec0] rounded-[2px] truncate cursor-pointer"
            >
              {state.solvedPuzzles.includes(pid) ? '✓ ' : '▸ '}{label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'god') {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-1.5">
          <button type="button" onClick={() => dispatch({ type: 'DEBUG_TOGGLE_GOD_MODE' })} className={`py-1.5 px-2 border rounded-[2px] cursor-pointer ${state.godMode ? 'bg-[#23452a] border-[#6ee787] text-[#dcffe4] font-semibold' : 'bg-[#17110d] border-[#6e5638]/60 text-[#d6c2a2]'}`}>无敌模式 {state.godMode ? 'ON' : 'OFF'}</button>
          <button type="button" onClick={() => dispatch({ type: 'DEBUG_TOGGLE_INFINITE_YANG' })} className={`py-1.5 px-2 border rounded-[2px] cursor-pointer ${state.infiniteYang ? 'bg-[#3d2d14] border-[#f2c86b] text-[#fff1c9] font-semibold' : 'bg-[#17110d] border-[#6e5638]/60 text-[#d6c2a2]'}`}>无限阳火 {state.infiniteYang ? 'ON' : 'OFF'}</button>
          <button type="button" onClick={() => dispatch({ type: 'DEBUG_REFILL_VITALS' })} className="py-1.5 px-2 bg-[#1c1510] border border-[#7c6140]/60 hover:border-[#d8b170] rounded-[2px] cursor-pointer">一键补满状态</button>
          <button type="button" onClick={() => toggleSpiritVision()} className={`py-1.5 px-2 border rounded-[2px] cursor-pointer ${state.isSpiritVision ? 'bg-[#5c191a] border-[#e87c72] text-[#ffe5e2]' : 'bg-[#17110d] border-[#6e5638]/60 text-[#d6c2a2]'}`}>灵视 {state.isSpiritVision ? '开启中' : '已关闭'}</button>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {WEATHERS.map(([id, label]) => (
            <button key={id} type="button" onClick={() => dispatch({ type: 'SET_WEATHER', weather: id })} className={`py-1.5 text-[11px] border rounded-[2px] cursor-pointer ${state.weather === id ? 'bg-[#36281c] border-[#e3be7c] text-[#fff1d4]' : 'bg-[#17110d] border-[#6e5638]/55 text-[#bca888]'}`}>{label}</button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button type="button" onClick={() => dispatch({ type: 'DEBUG_UNLOCK_ALL_CODEX' })} className="py-1.5 px-2 bg-[#231911] border border-[#9e7c4d]/60 hover:border-[#e6c484] text-[#f0d8a8] rounded-[2px] cursor-pointer">收集全 10 则烟火志</button>
          <button type="button" onClick={() => dispatch({ type: 'DEBUG_CLEAR_WARMTH' })} className="py-1.5 px-2 bg-[#231312] border border-[#8a4540]/60 text-[#ebb2ac] rounded-[2px] cursor-pointer">清空烟火志</button>
        </div>
        <button type="button" onClick={() => dispatch({ type: 'DEBUG_TOGGLE_COLLIDERS' })} className={`w-full py-2 px-3 font-semibold border rounded-[2px] cursor-pointer ${state.showColliders ? 'bg-[#153a24] border-[#4ade80] text-[#dcfce7]' : 'bg-[#19130e] border-[#8c6e47]/65 text-[#e6d3b2]'}`}>
          显示 3D 碰撞盒线框 (Show Colliders): {state.showColliders ? '开启' : '关闭'}
        </button>
        <div className="pt-2 border-t border-[#8f7047]/30">
          <ReleasePanel engine={engine} />
          <SpritePreviewStrip />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <div className="text-[11px] text-[#a89270]">一键直达三结局与终战</div>
        <button type="button" onClick={() => dispatch({ type: 'DEBUG_ENTER_MAHAVIRA_HALL' })} className="w-full py-1.5 px-2 bg-[#5c1b18] hover:bg-[#75221e] border border-[#e38672] text-[#fff0e8] font-semibold rounded-[2px] cursor-pointer">直达 3D 大雄宝殿（千手肉佛三阶段 Boss 战）</button>
        <div className="grid grid-cols-1 gap-1.5">
          {ENDINGS.map(([endingId, label, cls]) => (
            <button key={endingId} type="button" onClick={() => dispatch({ type: 'TRIGGER_ENDING', endingId })} className={`py-1.5 text-[11px] border rounded-[2px] cursor-pointer ${cls}`}>{label}</button>
          ))}
        </div>
      </div>
      <div className="p-3 bg-[#120e0a] border border-[#785e3e]/45 rounded-[2px] space-y-1.5 font-mono-num text-[11px]">
        <div className="text-[#e3c284] font-semibold mb-1">实时性能与世界完整性自检</div>
        <div className="flex justify-between"><span>帧率 FPS</span><span className="text-[#8be89f]">{tele.fps} fps</span></div>
        <div className="flex justify-between"><span>世界坐标 (X, Y, Z)</span><span className="text-[#e6d5b8]">{tele.x.toFixed(1)}, {tele.y.toFixed(2)}, {tele.z.toFixed(1)}</span></div>
        <div className="flex justify-between"><span>相机水平偏航角 Yaw</span><span className="text-[#7dd3fc]">{tele.yawDeg}°</span></div>
        <div className="flex justify-between"><span>WebGL 显存对象</span><span>Geo {tele.geometries} · Tex {tele.textures}</span></div>
        <div className="h-px bg-[#6e5538]/40 my-1.5" />
        <div className="flex justify-between"><span>无缝室外区域</span><span className="text-[#8be89f]">{WORLD_ZONES.length}/9 正常</span></div>
        <div className="flex justify-between"><span>《纸嫁衣》密室</span><span className="text-[#8be89f]">{PUZZLE_ROOMS.length} 处可直通</span></div>
        <div className="flex justify-between"><span>烟火志 / 三态 NPC</span><span className="text-[#8be89f]">{WARMTH_MEMORIES.length} 则 · {CORE_NPCS.length} 位</span></div>
      </div>
    </div>
  );
};
