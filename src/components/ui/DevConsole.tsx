import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { TownEngine } from '../../engine/TownEngine';
import { useGameStore } from '../../store/gameStore';
import { DevConsoleTabContent, DevTabId } from './DevConsoleTabs';

const TABS: Array<[DevTabId, string]> = [
  ['story', '主线血封'],
  ['teleport', '瞬移传送'],
  ['items', '行囊法器'],
  ['puzzles', '密室直通'],
  ['god', '上帝碰撞'],
  ['audit', '终局自检'],
];

export const DevConsole: React.FC<{ engine: TownEngine | null }> = ({ engine }) => {
  const { state, dispatch } = useGameStore();
  const [tab, setTab] = useState<DevTabId>('story');
  if (!state.debugPanelOpen) return null;

  return (
    <>
      <div className="fixed top-2 left-1/2 -translate-x-1/2 z-[185] px-4 py-1 bg-[#1a130c]/95 border border-[#d6b174]/75 text-[#f2d394] font-mono-num text-[11px] tracking-widest rounded-[3px] pointer-events-none">
        [DEVELOPER MODE ACTIVE - PRESS F9 TO CLOSE]
      </div>
      <aside
        className="fixed top-0 right-0 bottom-0 z-[180] w-[min(420px,96vw)] bg-[#140f0bf2] border-l border-[#a88452]/55 flex flex-col text-[12px] text-[#dfd0b8] pointer-events-auto shadow-2xl"
        aria-label="开发者测试控制台"
        onPointerDown={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#8f7047]/45 bg-[#1b140e]">
          <span className="font-semibold tracking-wider text-[#f0d090]">灵佛镇 · 开发者控制台 [F9 / ~]</span>
          <button type="button" onClick={() => dispatch({ type: 'TOGGLE_DEBUG_PANEL' })} className="p-1 text-[#bfa783] hover:text-white cursor-pointer" aria-label="关闭开发者控制台">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-6 border-b border-[#8f7047]/35 bg-[#120d0a]">
          {TABS.map(([id, label]) => (
            <button
              key={id} type="button" onClick={() => setTab(id)}
              className={`py-2 px-1 text-[11px] whitespace-nowrap cursor-pointer border-b-2 transition-colors ${tab === id ? 'border-[#e3be7c] text-[#fff1d4] bg-[#241a12] font-semibold' : 'border-transparent text-[#9e896a] hover:text-[#dfd0b8]'}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto antique-scroll p-4">
          <DevConsoleTabContent tab={tab} engine={engine} />
        </div>
      </aside>
    </>
  );
};
