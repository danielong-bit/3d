import React from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';
import { formatSaveTimestamp, hasProgressSave } from '../../store/saveManager';
import { soundManager } from '../../engine/soundManager';

export const SystemMenuModal = ({prefs,settings}:{prefs:Record<string,boolean>,settings:(p:Record<string,boolean>)=>void}) => {
  const { state, dispatch, closeOverlay } = useGameStore();
  const canLoad = hasProgressSave();

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = Number(e.target.value) / 100;
    dispatch({ type: 'SET_MASTER_VOLUME', volume: vol });
    soundManager.setVolume(vol);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 pointer-events-auto"
      role="dialog"
      aria-label="系统与存档菜单"
    >
      <div
        className="bronze-panel w-full max-w-[480px] max-h-[94vh] overflow-y-auto antique-scroll p-6 space-y-5"
        style={{ borderRadius: '6px' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#8f7047]/40">
          <div>
            <h2 className="text-[19px] font-bold tracking-[0.2em] text-[#f4e4c7]">
              系统与古卷存档
            </h2>
            <p className="text-[11px] text-[#b49c79] mt-0.5 font-mono-num">
              第 {state.currentAct} 幕 · 血封 {state.bloodSeals}/3 · 烟火{' '}
              {state.collectedWarmthIds.length}/10
            </p>
          </div>
          <button
            type="button"
            onClick={closeOverlay}
            className="px-2.5 py-1.5 flex items-center gap-1 text-[12px] text-[#d6be96] border border-[#8f7047]/50 hover:border-[#e3be7c] cursor-pointer"
            style={{ borderRadius: '3px' }}
          >
            <X className="w-3.5 h-3.5" />
            <span>继续</span>
          </button>
        </div>

        {/* Save / Load Actions */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => {
              soundManager.playPaperRustle();
              dispatch({ type: 'MANUAL_SAVE' });
            }}
            className="w-full px-4 py-3 text-left flex items-center justify-between bg-[#251b13] hover:bg-[#332519] border border-[#c9a366]/70 text-[#f5e5c8] transition-colors cursor-pointer"
            style={{ borderRadius: '4px' }}
          >
            <span className="text-[14px] font-semibold tracking-wider">手动保存进度</span>
            <span className="font-mono-num text-[11px] text-[#c7ae86]">
              {state.lastSavedAt ? `上次：${formatSaveTimestamp(state.lastSavedAt)}` : '自动存档开启'}
            </span>
          </button>

          <button
            type="button"
            disabled={!canLoad}
            onClick={() => {
              soundManager.playChime('unlock');
              dispatch({ type: 'MANUAL_LOAD' });
            }}
            className={`w-full px-4 py-2.5 text-left flex items-center justify-between border transition-colors ${
              canLoad
                ? 'bg-[#1a130e] hover:border-[#d6b174] border-[#785e3e]/60 text-[#e9d8bc] cursor-pointer'
                : 'bg-[#130e0b] border-[#423426]/40 text-[#72614d] cursor-not-allowed'
            }`}
            style={{ borderRadius: '4px' }}
          >
            <span className="text-[14px] tracking-wider">读取最近存档</span>
            <span className="text-[11px] text-[#a68f6f]">{canLoad ? '恢复现场' : '无存档'}</span>
          </button>
        </div>

        {/* Audio Volume & Mute Control */}
        <div className="p-4 bg-[#120d0a] border border-[#6e5638]/50 space-y-3" style={{ borderRadius: '4px' }}>
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold text-[#ecd8b4]">民俗声景音量</span>
            <span className="font-mono-num text-[12px] text-[#cfa76e]">
              {state.isMuted ? '已静音' : `${Math.round(state.masterVolume * 100)}%`}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => dispatch({ type: 'TOGGLE_MUTE' })}
              className="w-8 h-8 flex items-center justify-center bg-[#1e1610] border border-[#8f7047]/55 text-[#e6c484] hover:border-[#f0d396] cursor-pointer shrink-0"
              style={{ borderRadius: '3px' }}
              aria-label={state.isMuted ? '取消静音' : '一键静音'}
            >
              {state.isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(state.masterVolume * 100)}
              onChange={handleVolumeChange}
              className="flex-1 accent-[#d6a95e] cursor-pointer"
              aria-label="主音量调节"
            />

            <button
              type="button"
              onClick={() => soundManager.playTempleBell(false)}
              className="px-2.5 py-1 text-[11px] bg-[#211811] border border-[#7c6140]/60 text-[#d8be92] hover:border-[#e6c484] cursor-pointer whitespace-nowrap"
              style={{ borderRadius: '3px' }}
            >
              试听钟声
            </button>
          </div>
        </div>

        <div className="flex justify-between text-sm">
          {['rain','fx','high'].map((k,i)=><button key={k} className="border border-[#987643] px-3 py-2 cursor-pointer" onClick={()=>settings({...prefs,[k]:!prefs[k]})}>{i===2?(prefs.high?'高画质':'流畅档'):(i?'效果音':'环境雨声')+(prefs[k]?' 开':' 关')}</button>)}
        </div>
        <p className="text-xs leading-6 text-[#cdb18c]">WASD 移动　E 交互　F 抚猫　Q 灵视　M 舆图<br/>I 背包　C 装备　B 图鉴　1–4 快捷栏　F11 全屏</p>
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#8f7047]/35">
          <button
            type="button"
            onClick={() => {
              soundManager.playPaperRustle();
              dispatch({ type: 'RETURN_TO_TITLE' });
            }}
            className="flex-1 py-2.5 text-[13px] tracking-wider bg-[#1d1510] hover:bg-[#2a1e16] border border-[#8f7047]/65 text-[#ead8b8] transition-colors cursor-pointer"
            style={{ borderRadius: '4px' }}
          >
            返回标题（保留图鉴）
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playMechanismClick();
              if(window.confirm('重置本周目进度？图鉴将保留。')) dispatch({ type: 'RESET_SAVE' });
            }}
            className="px-3.5 py-2.5 text-[12px] bg-[#2e1211] hover:bg-[#441917] border border-[#a8463e]/70 text-[#f4bfb6] transition-colors cursor-pointer whitespace-nowrap"
            style={{ borderRadius: '4px' }}
          >
            重置进度
          </button>
        </div>
      </div>
    </div>
  );
};
