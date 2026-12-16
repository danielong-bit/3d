import React, { useMemo } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';
import { ASSET_REGISTRY } from '../../data/assetRegistry';
import {
  ENDING_CATALOG,
  EndingId,
  formatSaveTimestamp,
  hasProgressSave,
  loadProgressSave,
} from '../../store/saveManager';
import { soundManager } from '../../engine/soundManager';
import { FolkloreAssetArt } from './FolkloreAssetArt';
import { WORLD_ZONES } from '../../data/worldMap';
import { WARMTH_MEMORIES } from '../../data/warmthMemories';

export const TitleScreen: React.FC = () => {
  const { state, dispatch, openOverlay } = useGameStore();

  const savedProgress = useMemo(() => {
    if (!hasProgressSave()) return null;
    return loadProgressSave();
  }, [state.lastSavedAt, state.appScreen]);

  const unlockedEndings = state.globalMeta.unlockedEndings;
  const metaWarmthCount = state.globalMeta.collectedWarmthIds.length;
  const metaZonesCount = state.globalMeta.discoveredZones.length;

  const handleStartNew = () => {
    soundManager.playTempleBell(false);
    soundManager.setRainAmbience(true);
    dispatch({ type: 'START_NEW_GAME' });
  };

  const handleContinue = () => {
    if (!savedProgress) return;
    soundManager.playChime('unlock');
    dispatch({ type: 'CONTINUE_SAVED_GAME' });
  };

  const handleOpenArchive = () => {
    soundManager.playPaperRustle();
    openOverlay({ type: 'codex', initialTab: 'endings' });
  };

  return (
    <section
      className="fixed inset-0 z-30 flex flex-col justify-between overflow-hidden bg-[#0c0907] select-none"
      aria-label="明灯传·极乐之梦 标题界面"
    >
      {/* Full-bleed atmospheric archway rain backdrop */}
      <div className="absolute inset-0">
        <FolkloreAssetArt
          asset={ASSET_REGISTRY.titleBackdrop()}
          alt="灵佛镇细雨牌坊"
          className="w-full h-full object-cover"
          imgStyle={{ filter: 'brightness(0.74) contrast(1.06)' }}
        />
        {/* Measured ink vignette scrim ensuring crisp WCAG AA legibility */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(10,7,6,0.88) 0%, rgba(12,9,7,0.58) 46%, rgba(10,7,6,0.78) 100%), linear-gradient(180deg, rgba(10,7,6,0.52) 0%, rgba(10,7,6,0.12) 48%, rgba(10,7,6,0.92) 100%)',
          }}
        />
      </div>

      {/* Subtle ambient crimson lantern aura left/right */}
      <div
        className="pointer-events-none absolute top-14 left-[28%] w-56 h-56 rounded-full opacity-25"
        style={{
          background: 'radial-gradient(circle, rgba(214,68,46,0.55) 0%, rgba(214,68,46,0) 72%)',
        }}
      />
      <div
        className="pointer-events-none absolute top-16 right-[26%] w-56 h-56 rounded-full opacity-20"
        style={{
          background: 'radial-gradient(circle, rgba(226,158,68,0.45) 0%, rgba(226,158,68,0) 72%)',
        }}
      />

      {/* Top quiet header row */}
      <header className="relative z-10 flex items-center justify-between px-8 pt-6">
        <div className="text-[12px] tracking-[0.22em] text-[#baa27c]">
          灵佛古镇 · 民国民俗悬疑志
        </div>

        <button
          type="button"
          onClick={() => dispatch({ type: 'TOGGLE_MUTE' })}
          className="bronze-panel w-9 h-9 flex items-center justify-center text-[#cfb07e] hover:text-[#fff1d4] transition-colors cursor-pointer"
          style={{ borderRadius: '4px' }}
          title={state.isMuted ? '开启音效' : '静音'}
          aria-label={state.isMuted ? '开启音效' : '静音'}
        >
          {state.isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </header>

      {/* Main Left-Aligned Editorial Title & Actions */}
      <div className="relative z-10 flex-1 flex items-center px-8 md:px-16 lg:px-24">
        <div className="max-w-[540px] space-y-8">
          {/* Calligraphy Title Lockup */}
          <div className="space-y-3">
            <div className="text-[12px] tracking-[0.32em] text-[#cfa76e]">
              中式民俗 2.5D 立体悬疑独立游戏
            </div>
            <h1
              className="text-[40px] md:text-[54px] font-bold tracking-[0.18em] leading-[1.18] text-[#f5e1ba]"
              style={{
                textShadow: '0 6px 26px rgba(0, 0, 0, 0.85), 0 0 18px rgba(212, 152, 74, 0.25)',
              }}
            >
              明灯传 · 极乐之梦
            </h1>
            <p className="text-[15px] md:text-[16px] tracking-[0.22em] text-[#d9c198] italic">
              一盏明灯照迷梦，破执方见灵佛真
            </p>
          </div>

          {/* Primary Menu Buttons */}
          <nav className="flex flex-col gap-3 max-w-[360px]" aria-label="主菜单">
            <button
              type="button"
              onClick={handleStartNew}
              className="w-full px-6 py-3.5 text-left flex items-center justify-between bg-[#5c1e19] hover:bg-[#742620] border border-[#df8a70]/85 text-[#fff2e4] transition-colors cursor-pointer"
              style={{ borderRadius: '4px' }}
            >
              <span className="text-[16px] font-bold tracking-[0.22em]">开启新梦</span>
              <span className="text-[12px] text-[#f4c6b4] tracking-wider">序章启程 ▸</span>
            </button>

            <button
              type="button"
              onClick={handleContinue}
              disabled={!savedProgress}
              className={`w-full px-6 py-3.5 text-left flex items-center justify-between border transition-colors ${
                savedProgress
                  ? 'bronze-panel hover:border-[#e8c688] text-[#f4e4c7] cursor-pointer'
                  : 'bg-[#140f0c]/75 border-[#4d3d2c]/45 text-[#7a6953] cursor-not-allowed'
              }`}
              style={{ borderRadius: '4px' }}
            >
              <div>
                <div className="text-[15px] font-semibold tracking-[0.2em]">续写旧梦</div>
                {savedProgress ? (
                  <div className="text-[11px] text-[#c7ae86] mt-0.5 font-mono-num">
                    第 {savedProgress.currentAct ?? 1} 幕 · 血封 {savedProgress.bloodSeals ?? 0}/3 ·
                    烟火 {(savedProgress.collectedWarmthIds ?? []).length}/10 ·{' '}
                    {formatSaveTimestamp(savedProgress.savedAt)}
                  </div>
                ) : (
                  <div className="text-[11px] text-[#6d5c48] mt-0.5">尚无本地进度存档</div>
                )}
              </div>
              {savedProgress && (
                <span className="text-[12px] text-[#e8c688] shrink-0">继续 ▸</span>
              )}
            </button>

            <button
              type="button"
              onClick={handleOpenArchive}
              className="w-full px-6 py-3 text-left flex items-center justify-between bronze-panel hover:border-[#d8b170] text-[#e9d7b7] transition-colors cursor-pointer"
              style={{ borderRadius: '4px' }}
            >
              <div>
                <div className="text-[15px] font-semibold tracking-[0.2em]">图鉴阁</div>
                <div className="text-[11px] text-[#b29a76] mt-0.5">
                  跨周目永久保留：场景 · 角色三态 · 烟火志 · 三结局徽章
                </div>
              </div>
              <span className="font-mono-num text-[12px] text-[#cfa76e] shrink-0">
                结局 {unlockedEndings.length}/3
              </span>
            </button>
          </nav>

          {/* Quiet Ending Badges Strip (unboxed clean typography) */}
          <div className="pt-2 border-t border-[#8f7047]/35 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12px] text-[#bfa782]">
            {(['true_dawn', 'normal_burn', 'bad_bliss'] as EndingId[]).map((eid) => {
              const info = ENDING_CATALOG[eid];
              const got = unlockedEndings.includes(eid);
              return (
                <span
                  key={eid}
                  className={got ? 'text-[#f2d28a] font-medium' : 'text-[#6f5e4a]'}
                >
                  {got ? `◆ ${info.badgeText}` : `◇ ${info.code} · 未达成`}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Quiet Footer Metadata */}
      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-8 pb-6 text-[12px] text-[#a68f6f]">
        <div>
          操控：WASD 漫游 · Shift 轻跑 · E 交互 · Q 黑猫灵视 · M 舆图 · I 行囊 · C 装备 · ESC 菜单
        </div>
        <div className="font-mono-num">
          图鉴踏足 {metaZonesCount}/{WORLD_ZONES.length} · 灵佛烟火 {metaWarmthCount}/
          {WARMTH_MEMORIES.length} · 已达成结局 {unlockedEndings.length}/3
        </div>
      </footer>
    </section>
  );
};
