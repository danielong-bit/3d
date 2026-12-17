import React from 'react';
import { X } from 'lucide-react';
import { ReleasePanel } from './ReleasePanel';
import type { TownEngine } from '../../engine/TownEngine';
import { useGameStore, WeatherMode } from '../../store/gameStore';
import { WORLD_ZONES } from '../../data/worldMap';

const WEATHERS: Array<[WeatherMode, string]> = [['sunny', '晴日硬光'], ['rain', '江南细雨'], ['ash', '黑灰异象']];
const ENDINGS = [['true_dawn', '真结局', 'bg-[#2a2010] border-[#d6b174]/70 text-[#ffe08c] hover:border-[#ffe08c]'], ['normal_burn', '普结局', 'bg-[#241612] border-[#b56d54]/70 text-[#f2b8a2] hover:border-[#f2b8a2]'], ['bad_bliss', '坏结局', 'bg-[#2b1114] border-[#b54642]/70 text-[#f09e98] hover:border-[#f09e98]']] as const;

export const DebugOverlay = ({ engine }: { engine: TownEngine | null }) => {
  const { state, dispatch, teleportToZone } = useGameStore();
  if (!state.debugPanelOpen) return null;

  return (
    <aside className="fixed top-4 right-4 z-[180] w-[320px] max-h-[94vh] overflow-y-auto antique-scroll bronze-panel p-4 rounded-[4px] text-[12px] text-[#dfd0b8] space-y-3.5 pointer-events-auto" aria-label="开发者验收调试面板">
      <div className="flex items-center justify-between pb-2 border-b border-[#8f7047]/40">
        <span className="font-semibold tracking-wider text-[#e8c688]">开发者验收抽屉 [F9]</span>
        <button type="button" onClick={() => dispatch({ type: 'TOGGLE_DEBUG_PANEL' })} className="text-[#bfa783] hover:text-white cursor-pointer" aria-label="关闭调试抽屉"><X className="w-4 h-4" /></button>
      </div>
      <ReleasePanel engine={engine} />
      <div>
        <div className="text-[11px] text-[#a89270] mb-1.5">
          快捷跳转幕次（当前第 <strong className="font-mono-num text-[#e6c484]">{state.currentAct}</strong> 幕 · 血封 {state.bloodSeals}/3 · 古寺阶段 {state.templeStage}/2）
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {[1, 2, 3, 4, 5].map((act) => (
            <button key={act} type="button" onClick={() => dispatch({ type: 'DEBUG_JUMP_ACT', act })} className={`py-1.5 font-mono-num text-[11px] border rounded-[2px] cursor-pointer ${state.currentAct === act ? 'bg-[#cfa45f] text-[#1a120a] border-[#e8c688] font-bold' : 'bg-[#17110d] text-[#d6c2a2] border-[#6e5638]/60 hover:border-[#cfa76e]'}`}>
              Act {act}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => dispatch({ type: 'DEBUG_REFILL_VITALS' })} className="py-1.5 px-2 bg-[#1c1510] border border-[#7c6140]/60 hover:border-[#d8b170] text-[#e6d5b8] rounded-[2px] cursor-pointer">补满命火/阳火/心智</button>
        <button type="button" onClick={() => dispatch({ type: 'DEBUG_GRANT_ALL_ITEMS' })} className="py-1.5 px-2 bg-[#1c1510] border border-[#7c6140]/60 hover:border-[#d8b170] text-[#e6d5b8] rounded-[2px] cursor-pointer">全信物+全装备+九区</button>
      </div>
      <button type="button" onClick={() => dispatch({ type: 'DEBUG_UNLOCK_ALL_CODEX' })} className="w-full py-1.5 px-2 bg-[#231911] border border-[#9e7c4d]/60 hover:border-[#e6c484] text-[#f0d8a8] rounded-[2px] cursor-pointer">
        解锁全 10 则烟火志 + 7 NPC 三态图鉴
      </button>
      <div>
        <div className="text-[11px] text-[#a89270] mb-1.5">实时天气切换</div>
        <div className="grid grid-cols-3 gap-1.5">
          {WEATHERS.map(([id, label]) => (
            <button key={id} type="button" onClick={() => dispatch({ type: 'SET_WEATHER', weather: id })} className={`py-1 text-[11px] border rounded-[2px] cursor-pointer ${state.weather === id ? 'bg-[#36281c] border-[#e3be7c] text-[#fff1d4]' : 'bg-[#17110d] border-[#6e5638]/55 text-[#bca888] hover:border-[#cfa76e]'}`}>{label}</button>
          ))}
        </div>
      </div>
      <div>
        <div className="text-[11px] text-[#a89270] mb-1.5">九大区域一键空降</div>
        <div className="grid grid-cols-3 gap-1.5">
          {WORLD_ZONES.map((z) => (
            <button key={z.id} type="button" onClick={() => teleportToZone(z.id)} className={`py-1 px-1.5 text-[11px] truncate border rounded-[2px] cursor-pointer ${state.currentZone === z.id ? 'bg-[#6e211c] border-[#e07d70] text-[#fff0e8]' : 'bg-[#17110d] border-[#6e5638]/50 text-[#cbb796] hover:border-[#cfa76e]'}`} title={`${z.codeNumber} ${z.name}`}>
              {z.codeNumber} {z.shortName}
            </button>
          ))}
        </div>
      </div>
      <div className="pt-2 border-t border-[#8f7047]/35 space-y-2">
        <button type="button" onClick={() => dispatch({ type: 'DEBUG_ENTER_MAHAVIRA_HALL' })} className="w-full py-1.5 px-2 bg-[#5c1b18] hover:bg-[#75221e] border border-[#e38672] text-[#fff0e8] font-semibold rounded-[2px] cursor-pointer">
          空降 3D 大雄宝殿（千手肉佛 Boss 战）
        </button>
        <div className="grid grid-cols-3 gap-1.5">
          {ENDINGS.map(([endingId, label, cls]) => (
            <button key={endingId} type="button" onClick={() => dispatch({ type: 'TRIGGER_ENDING', endingId })} className={`py-1 text-[11px] border rounded-[2px] cursor-pointer ${cls}`}>{label}</button>
          ))}
        </div>
      </div>
    </aside>
  );
};
