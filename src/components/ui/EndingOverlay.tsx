import React, { useEffect, useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { ASSET_REGISTRY } from '../../data/assetRegistry';
import { ENDING_CATALOG, EndingId } from '../../store/saveManager';
import { soundManager } from '../../engine/soundManager';
import { WORLD_ZONES } from '../../data/worldMap';
import { WARMTH_MEMORIES } from '../../data/warmthMemories';
import { CORE_NPCS } from '../../data/npcs';
import { FolkloreAssetArt } from './FolkloreAssetArt';

interface EndingScript {
  id: EndingId;
  epigraph: string;
  paragraphs: string[];
  closingQuote: string;
  themeBg: string;
  accentText: string;
  borderClass: string;
}

const ENDING_SCRIPTS: Record<EndingId, EndingScript> = {
  true_dawn: {
    id: 'true_dawn',
    epigraph: '真结局 · 《明灯破梦》',
    paragraphs: [
      '大雄宝殿裂开的金壳化作漫天温暖金尘。百年前那个蜷缩在雨夜廊下、捧着粗茶学写“友”字的生灵，终于卸下了沉重的假佛名相。',
      '智净法师含笑合十，随最后一道晨钟余响与灵佛镇的民国旧魂一同超度消散；压在山谷之上的百年阴雾，在第一缕朝阳穿透云层时化作清风散尽。',
      '林小盏提着微温的老式黄铜油灯、抱着步履轻快的黑猫，一步步跨出沐浴在晨光中的入镇牌坊。手机信号重新亮起，山外的尘世依旧未知且充满风波——但掌中已然点亮了《明灯传》的第一盏希望之灯。',
    ],
    closingQuote: '“人间有苦更有暖，囚笼绝非极乐。”',
    themeBg: 'linear-gradient(180deg, rgba(28,20,11,0.52) 0%, rgba(16,12,8,0.92) 72%)',
    accentText: 'text-[#ffe18c]',
    borderClass: 'border-[#e6be6c]/75',
  },
  normal_burn: {
    id: 'normal_burn',
    epigraph: '普通结局 · 《燃尽旧梦》',
    paragraphs: [
      '老式油灯滚烫的灯油引燃了佛腹深处积攒百年的干涸执念。在木梁坍塌与震耳欲聋的古钟哀鸣中，林小盏抱着惊魂未定的黑猫拼死冲出了崩裂的牌坊浓雾。',
      '回到逼仄安静的城中村出租屋时，天色已近微明。手腕上仍隐约留着香灰灼痛的余温，可怪物与智净法师当年未竟的心结，终究随那场大火一同沉入了未解的灰烬。',
      '深夜疲惫地再次点亮手机屏幕，算法竟悄无声息地推来一条崭新的爆火短视频——画面里另一座雾气缭绕的深山古镇亮着红灯笼，字幕缓缓浮现：“下一座有求必应的神秘古镇，等你来许愿……”',
    ],
    closingQuote: '“火烧得了躯壳，却未必照得尽人心执念。”',
    themeBg: 'linear-gradient(180deg, rgba(32,14,12,0.58) 0%, rgba(14,9,8,0.94) 72%)',
    accentText: 'text-[#f2ae96]',
    borderClass: 'border-[#c96a52]/70',
  },
  bad_bliss: {
    id: 'bad_bliss',
    epigraph: '坏结局 · 《长留极乐》',
    paragraphs: [
      '压在心口的阴雾悄无声息地散开了。天空变得异常明媚湛蓝，失业的焦虑、房租的催促与漂泊的孤苦，全都在一瞬间消失得无影无踪。',
      '油灯灭了，黑猫也不知去向。阳光暖融融地照在青石长街上，街边的茶面香气永远恰到好处，再也没有人争吵、老去或离别。',
      '镜头缓缓拉远——面色微微青白、嘴角却挂着无比热情而僵硬微笑的林小盏，正站在灵佛镇大街的小摊旁，迎向下一位刚跨过入镇牌坊的迷茫游客，轻声说道：“进来拜拜吧，这里的佛最灵了，留下来就再也不用愁了。”',
    ],
    closingQuote: '“再无烦恼的极乐世界，又多了一位微笑的镇民。”',
    themeBg: 'linear-gradient(180deg, rgba(22,12,18,0.55) 0%, rgba(12,7,10,0.95) 72%)',
    accentText: 'text-[#f29e96]',
    borderClass: 'border-[#b8463e]/75',
  },
};

export const EndingOverlay: React.FC = () => {
  const { state, dispatch } = useGameStore();
  const [showReport, setShowReport] = useState(false);

  const endingId = state.activeEnding;

  useEffect(() => {
    if (!endingId) return;
    soundManager.setBossAmbience(false);
    soundManager.setRainAmbience(false);
    soundManager.playTempleBell(endingId === 'true_dawn');
  }, [endingId]);

  if (!endingId) return null;

  const script = ENDING_SCRIPTS[endingId];
  const metaInfo = ENDING_CATALOG[endingId];
  const unlockedNpcCount = Object.keys(state.seenNpcStages).length;

  return (
    <section
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-[#0a0807] select-none"
      aria-label={`结局演出：${metaInfo.title}`}
    >
      {/* Full-bleed Ending Artwork */}
      <div className="fixed inset-0 pointer-events-none">
        <FolkloreAssetArt
          asset={ASSET_REGISTRY.endingArt(endingId)}
          alt={metaInfo.title}
          className="w-full h-full object-cover"
          imgStyle={{
            filter:
              endingId === 'true_dawn'
                ? 'brightness(0.86)'
                : endingId === 'bad_bliss'
                  ? 'saturate(0.55) contrast(1.18) brightness(0.62)'
                  : 'brightness(0.6) contrast(1.15)',
          }}
        />
        <div className="absolute inset-0" style={{ background: script.themeBg }} />
      </div>

      {/* Top Ribbon */}
      <div className="relative z-10 flex items-center justify-between px-8 pt-7">
        <div className={`text-[13px] tracking-[0.26em] font-semibold ${script.accentText}`}>
          {script.epigraph}
        </div>
        <div className="font-mono-num text-[12px] text-[#c7b08c]">
          全局已达成结局 {state.globalMeta.unlockedEndings.length} / 3
        </div>
      </div>

      {/* Center Poetic Narrative Card OR Exploration Report */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-6 py-8">
        {!showReport ? (
          <div
            className={`w-full max-w-[780px] bg-[#140e0b]/92 border ${script.borderClass} px-8 py-8 space-y-6`}
            style={{ borderRadius: '6px' }}
          >
            <div className="text-center space-y-2 border-b border-[#8f7047]/35 pb-5">
              <div className="text-[12px] tracking-[0.28em] text-[#bfa57d]">
                《明灯传 · 极乐之梦》终章落幕
              </div>
              <h1 className={`text-[34px] md:text-[42px] font-bold tracking-[0.24em] ${script.accentText}`}>
                {metaInfo.title}
              </h1>
              <p className="text-[14px] tracking-[0.18em] text-[#d6c2a0]">{metaInfo.subtitle}</p>
            </div>

            <div className="space-y-4 text-[15px] leading-8 text-[#ece0cc]">
              {script.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>

            <div className={`text-center text-[15px] tracking-[0.2em] italic pt-2 ${script.accentText}`}>
              {script.closingQuote}
            </div>
          </div>
        ) : (
          /* Exploration Report Card */
          <div
            className="bronze-panel w-full max-w-[680px] p-7 space-y-6"
            style={{ borderRadius: '6px' }}
          >
            <div className="flex items-center justify-between border-b border-[#8f7047]/40 pb-3">
              <div>
                <div className="text-[11px] tracking-[0.22em] text-[#cfa76e]">本次周目勘察志</div>
                <h2 className="text-[22px] font-bold tracking-[0.16em] text-[#f5e4c7]">
                  灵佛镇探索报告
                </h2>
              </div>
              <span className={`text-[14px] font-bold ${script.accentText}`}>
                {metaInfo.badgeText}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              <ReportStat
                label="破除古刹血封"
                value={`${state.bloodSeals} / 3`}
              />
              <ReportStat
                label="收录《灵佛烟火志》"
                value={`${state.collectedWarmthIds.length} / ${WARMTH_MEMORIES.length}`}
              />
              <ReportStat
                label="踏足灵佛区域"
                value={`${state.discoveredZones.length} / ${WORLD_ZONES.length}`}
              />
              <ReportStat
                label="结识核心镇民"
                value={`${unlockedNpcCount} / ${CORE_NPCS.length}`}
              />
              <ReportStat
                label="终局剩余阳火"
                value={`${Math.round(state.yang)} / ${state.maxYang}`}
              />
              <ReportStat
                label="跨周目结局收集"
                value={`${state.globalMeta.unlockedEndings.length} / 3`}
              />
            </div>

            <div className="p-4 bg-[#120d0a] border border-[#6e5638]/50 text-[12px] leading-relaxed text-[#cbb694] space-y-1.5" style={{ borderRadius: '4px' }}>
              <div className="font-semibold text-[#e6c484]">多结局解锁指引</div>
              <p>· 真结局《明灯破梦》：集齐智净三线索 + ≥6 则《灵佛烟火志》 + 终局以经义与烟火破执。</p>
              <p>· 普通结局《燃尽旧梦》：未满 6 则烟火记忆，或终局选择强行焚毁佛腹核心逃生。</p>
              <p>· 坏结局《长留极乐》：终战阳火/心智归零，或于怪物第二问许愿“不想再承受现实之苦”。</p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Action Bar */}
      <footer className="relative z-10 flex flex-wrap items-center justify-center gap-4 px-6 pb-8">
        <button
          type="button"
          onClick={() => {
            soundManager.playPaperRustle();
            setShowReport((prev) => !prev);
          }}
          className="px-6 py-3 bronze-panel hover:border-[#e6c484] text-[14px] font-semibold tracking-[0.14em] text-[#f2e2c4] transition-colors cursor-pointer"
          style={{ borderRadius: '4px' }}
        >
          {showReport ? '返回结局诗篇' : '查看本次探索报告'}
        </button>

        <button
          type="button"
          onClick={() => {
            soundManager.playTempleBell(false);
            dispatch({ type: 'RETURN_TO_TITLE' });
          }}
          className="px-7 py-3 bg-[#5c1e19] hover:bg-[#762720] border border-[#e8a184] text-[14px] font-bold tracking-[0.18em] text-[#fff2e6] transition-colors cursor-pointer"
          style={{ borderRadius: '4px' }}
        >
          返回标题（保留图鉴）
        </button>
      </footer>
    </section>
  );
};

const ReportStat: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div
    className="p-3.5 bg-[#15100c] border border-[#785e3e]/50 space-y-1"
    style={{ borderRadius: '4px' }}
  >
    <div className="text-[11px] text-[#a68f6f]">{label}</div>
    <div className="font-mono-num text-[18px] font-bold text-[#f2d699]">{value}</div>
  </div>
);
