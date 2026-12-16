import React from 'react';
import { X } from 'lucide-react';
import { useGameStore, WeatherMode } from '../../store/gameStore';
import { WORLD_ZONES } from '../../data/worldMap';

export const DebugOverlay: React.FC = () => {
  const { state, dispatch, teleportToZone } = useGameStore();
  if (!state.debugPanelOpen) return null;

  const acts = [1, 2, 3, 4, 5];
  const weathers: { id: WeatherMode; label: string }[] = [
    { id: 'sunny', label: '晴日硬光' },
    { id: 'rain', label: '江南细雨' },
    { id: 'ash', label: '黑灰异象' },
  ];

  return (
    <aside
      className="fixed top-16 right-4 z-50 w-[300px] bronze-panel p-4 text-[12px] text-[#dfd0b8] space-y-3.5 pointer-events-auto"
      style={{ borderRadius: '4px' }}
      aria-label="开发者验收调试面板"
    >
      <div className="flex items-center justify-between pb-2 border-b border-[#8f7047]/40">
        <span className="font-semibold tracking-wider text-[#e8c688]">
          开发者验收抽屉 [F9]
        </span>
        <button
          type="button"
          onClick={() => dispatch({ type: 'TOGGLE_DEBUG_PANEL' })}
          className="text-[#bfa783] hover:text-white cursor-pointer"
          aria-label="关闭调试抽屉"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Act Jump */}
      <div>
        <div className="text-[11px] text-[#a89270] mb-1.5">
          快捷跳转幕次（当前第 <strong className="font-mono-num text-[#e6c484]">{state.currentAct}</strong> 幕 · 血封 {state.bloodSeals}/3 · 古寺阶段 {state.templeStage}/2）
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {acts.map((act) => (
            <button
              key={act}
              type="button"
              onClick={() => dispatch({ type: 'DEBUG_JUMP_ACT', act })}
              className={`py-1.5 font-mono-num text-[11px] border transition-colors cursor-pointer ${
                state.currentAct === act
                  ? 'bg-[#cfa45f] text-[#1a120a] border-[#e8c688] font-bold'
                  : 'bg-[#17110d] text-[#d6c2a2] border-[#6e5638]/60 hover:border-[#cfa76e]'
              }`}
              style={{ borderRadius: '2px' }}
            >
              Act {act}
            </button>
          ))}
        </div>
      </div>

      {/* Vitals & Items */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => dispatch({ type: 'DEBUG_REFILL_VITALS' })}
          className="py-1.5 px-2 bg-[#1c1510] border border-[#7c6140]/60 hover:border-[#d8b170] text-[#e6d5b8] cursor-pointer"
          style={{ borderRadius: '2px' }}
        >
          补满命火/阳火/心智
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'DEBUG_GRANT_ALL_ITEMS' })}
          className="py-1.5 px-2 bg-[#1c1510] border border-[#7c6140]/60 hover:border-[#d8b170] text-[#e6d5b8] cursor-pointer"
          style={{ borderRadius: '2px' }}
        >
          发放全信物+开九区
        </button>
      </div>

      {/* Weather Switch */}
      <div>
        <div className="text-[11px] text-[#a89270] mb-1.5">实时天气切换</div>
        <div className="grid grid-cols-3 gap-1.5">
          {weathers.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => dispatch({ type: 'SET_WEATHER', weather: w.id })}
              className={`py-1 text-[11px] border transition-colors cursor-pointer ${
                state.weather === w.id
                  ? 'bg-[#36281c] border-[#e3be7c] text-[#fff1d4]'
                  : 'bg-[#17110d] border-[#6e5638]/55 text-[#bca888] hover:border-[#cfa76e]'
              }`}
              style={{ borderRadius: '2px' }}
            >
              {w.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Teleport to any of the 9 Zones */}
      <div>
        <div className="text-[11px] text-[#a89270] mb-1.5">九大区域一键空降</div>
        <div className="grid grid-cols-3 gap-1.5">
          {WORLD_ZONES.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => teleportToZone(z.id)}
              className={`py-1 px-1.5 text-[11px] truncate border transition-colors cursor-pointer ${
                state.currentZone === z.id
                  ? 'bg-[#6e211c] border-[#e07d70] text-[#fff0e8]'
                  : 'bg-[#17110d] border-[#6e5638]/50 text-[#cbb796] hover:border-[#cfa76e]'
              }`}
              style={{ borderRadius: '2px' }}
              title={`${z.codeNumber} ${z.name}`}
            >
              {z.codeNumber} {z.shortName}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
};
