import React, { useEffect, useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { ASSET_REGISTRY } from '../../data/assetRegistry';
import { soundManager } from '../../engine/soundManager';
import { FolkloreAssetArt } from './FolkloreAssetArt';

interface PrologueBeat {
  actLabel: string;
  title: string;
  timeStamp: string;
  lines: string[];
  note: string;
  visual: 'phone' | 'archway' | 'rain_fog' | 'cat_q';
}

const PROLOGUE_BEATS: PrologueBeat[] = [
  {
    actLabel: '序幕 · 一',
    title: '失业深夜的怪异推送',
    timeStamp: '02:14 · 城中村出租屋',
    lines: [
      '被公司裁员后的第十七个夜晚，屋里只剩一盏发烫的小台灯，和脚边蜷成一团的流浪黑猫。',
      '指尖麻木地划着手机屏幕，一条毫无点赞却自动循环播放的短视频突然弹出——画面里古寺香火缭绕，字幕写着：“灵佛古镇，百年灵佛，有求必应，解人间一切愁苦。”',
      '鬼使神差地，我竟背起祖传的老式黄铜油灯，抱着黑猫买了次日最晚一班驶往山区的旧客车票。',
    ],
    note: '或许只是想借一场远行，把胸口那块压得喘不过气的石头暂且放下。',
    visual: 'phone',
  },
  {
    actLabel: '序幕 · 二',
    title: '末班车与西南牌坊',
    timeStamp: '傍晚 · ⑨ 入镇牌坊',
    lines: [
      '大巴在山腰岔路口便不再前行，司机连头都不回地催促下车。沿着潮湿青石山道步行半里，一座高大的民国木石牌坊赫然矗立在眼前。',
      '坊额高刻“极乐灵佛”四个斑驳大字，两盏纸灯笼在晚风里缓缓打转。牌坊边歪斜立着一块掉漆的网红打卡牌，写着“许愿必灵”。',
      '镇中隐约飘来茶面香气与木鱼敲击声，乍看之下，倒真像一座安静祥和的江南老镇。',
    ],
    note: '怀里的黑猫却忽然竖起耳朵，死死盯着牌坊阴影深处。',
    visual: 'archway',
  },
  {
    actLabel: '序幕 · 三',
    title: '零点死锁与江南细雨',
    timeStamp: '00:00 · 信号归零',
    lines: [
      '刚迈过牌坊门槛，兜里的手机骤然一震——屏幕时间死死卡在“00:00”，信号格彻底消失，连手电筒按键都失了灵。',
      '上一秒还尚有余晖的天色瞬间暗沉，冰冷的江南细雨毫无征兆地泼洒下来。回头望去，身后的青石山道已被一堵厚重如铁墙的惨白浓雾彻底封死。',
      '雾中隐约传来一声沉重而遥远的古寺铜钟余响。退路已断，唯有提灯向镇中前行。',
    ],
    note: '“别怕……我们去前面大街找人问问出山的路。”',
    visual: 'rain_fog',
  },
  {
    actLabel: '序幕 · 四',
    title: '玄猫低吼 · 初启灵视',
    timeStamp: '00:00 · ⑨ 入镇牌坊下',
    lines: [
      '脚边的黑猫骤然弓起脊背、毛发倒竖，喉间滚出低沉警厉的嘶吼，一双琥珀竖瞳在雨幕中骤然缩成细线！',
      '它抬爪轻拍我提着黄铜油灯的手腕，像是催促我借它的双眼，看破这网红古镇繁华假象背后的真正面目。',
    ],
    note: '请按下键盘 [Q] 键（或点击下方按钮），开启你的第一次【黑猫灵视】！',
    visual: 'cat_q',
  },
];

export const PrologueSequence: React.FC = () => {
  const { dispatch } = useGameStore();
  const [beatIdx, setBeatIdx] = useState(0);
  const [spiritAwakened, setSpiritAwakened] = useState(false);

  const beat = PROLOGUE_BEATS[beatIdx];
  const isFinalInteractive = beat.visual === 'cat_q';

  useEffect(() => {
    if (beat.visual === 'rain_fog') {
      soundManager.setRainAmbience(true);
      soundManager.playTempleBell(false);
    } else if (beat.visual === 'cat_q') {
      soundManager.playCatGrowl();
    }
  }, [beat.visual]);

  const handleTriggerFirstQ = () => {
    if (spiritAwakened) {
      soundManager.playChime('unlock');
      dispatch({ type: 'FINISH_PROLOGUE' });
      return;
    }
    soundManager.playSpiritToggle(true);
    setSpiritAwakened(true);
  };

  const handleNext = () => {
    if (isFinalInteractive) {
      handleTriggerFirstQ();
      return;
    }
    soundManager.playPaperRustle();
    setBeatIdx((prev) => Math.min(PROLOGUE_BEATS.length - 1, prev + 1));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (isFinalInteractive && e.code === 'KeyQ') {
        e.preventDefault();
        handleTriggerFirstQ();
        return;
      }
      if (!isFinalInteractive && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE')) {
        e.preventDefault();
        handleNext();
        return;
      }
      if (isFinalInteractive && spiritAwakened && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE')) {
        e.preventDefault();
        dispatch({ type: 'FINISH_PROLOGUE' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [beatIdx, isFinalInteractive, spiritAwakened, dispatch]);

  return (
    <section
      className="fixed inset-0 z-40 flex flex-col justify-between overflow-hidden bg-[#0a0807] select-none"
      aria-label="序章演出"
    >
      {/* Visual Backdrop transitioning across the 4 prologue beats */}
      <div className="absolute inset-0 transition-all duration-700">
        <FolkloreAssetArt
          asset={ASSET_REGISTRY.titleBackdrop()}
          alt={beat.title}
          className="w-full h-full object-cover"
          imgStyle={{
            filter: spiritAwakened
              ? 'hue-rotate(-25deg) saturate(1.45) brightness(0.55) contrast(1.25)'
              : beat.visual === 'phone'
                ? 'brightness(0.28) saturate(0.45) blur(1px)'
                : beat.visual === 'rain_fog'
                  ? 'brightness(0.52) saturate(0.65) contrast(1.12)'
                  : 'brightness(0.68)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: spiritAwakened
              ? 'radial-gradient(circle at 50% 42%, rgba(128,24,24,0.22) 0%, rgba(12,5,6,0.92) 82%)'
              : 'linear-gradient(180deg, rgba(10,8,7,0.72) 0%, rgba(10,8,7,0.34) 44%, rgba(10,8,7,0.94) 100%)',
          }}
        />
      </div>

      {/* Top Bar: Act indicator & Skip button */}
      <div className="relative z-10 flex items-center justify-between px-8 pt-6">
        <div className="text-[12px] tracking-[0.22em] text-[#c8ae82]">
          {beat.actLabel}
          <span className="mx-2 text-[#786144]" aria-hidden="true">·</span>
          <span className="font-mono-num">{beat.timeStamp}</span>
        </div>

        <button
          type="button"
          onClick={() => {
            soundManager.playPaperRustle();
            dispatch({ type: 'FINISH_PROLOGUE' });
          }}
          className="px-3.5 py-1.5 text-[12px] text-[#cbb38a] border border-[#8f7047]/55 hover:border-[#e6c484] hover:text-[#fff2d6] bg-[#140f0c]/80 transition-colors cursor-pointer"
          style={{ borderRadius: '3px' }}
        >
          跳过序章，直接入镇 ▸
        </button>
      </div>

      {/* Center Dramatic Insert (Phone 00:00 or Spirit Vision Cinnabar Truth) */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-6">
        {beat.visual === 'phone' && (
          <div
            className="bronze-panel px-7 py-6 max-w-[420px] text-center space-y-3"
            style={{ borderRadius: '6px' }}
          >
            <div className="font-mono-num text-[11px] tracking-[0.24em] text-[#b49c79]">
              短视频推送 · 正在循环播放
            </div>
            <div className="text-[20px] font-bold tracking-[0.18em] text-[#f4dfba]">
              “灵佛古镇 · 有求必应”
            </div>
            <p className="text-[12px] leading-relaxed text-[#cbb694]">
              镜头里金佛慈悲垂目，香火终年不绝。评论区只有整齐划一的一句话：“去了那里，就再也不苦了。”
            </p>
          </div>
        )}

        {beat.visual === 'rain_fog' && (
          <div
            className="bronze-panel-crimson px-8 py-5 text-center space-y-1.5"
            style={{ borderRadius: '6px' }}
          >
            <div className="font-mono-num text-[38px] font-bold tracking-[0.2em] text-[#f7b2a4]">
              00:00
            </div>
            <div className="text-[12px] tracking-[0.22em] text-[#d69f95]">
              无服务 · 归途已被浓雾封死
            </div>
          </div>
        )}

        {isFinalInteractive && spiritAwakened && (
          <div
            className="bronze-panel-crimson px-8 py-6 max-w-[540px] text-center space-y-3"
            style={{ borderRadius: '6px' }}
          >
            <div className="text-[12px] tracking-[0.26em] text-[#f2a094]">
              黑猫灵视已开 · 牌坊血字显形
            </div>
            <div className="text-[24px] md:text-[28px] font-bold tracking-[0.26em] text-[#ffdad2]">
              “入此坊者，只记生辰，不计归期”
            </div>
            <p className="text-[13px] leading-relaxed text-[#e6c3bc]">
              雨幕与红灯笼背后，整座灵佛镇的阴气正缓缓涌向镇北密宗古刹。提稳掌中老式油灯，沿青石山道步入 ① 主要大街探查真相吧！
            </p>
          </div>
        )}
      </div>

      {/* Bottom Narrative Subtitle Box */}
      <div className="relative z-10 px-6 pb-8 flex justify-center">
        <div
          className={`w-full max-w-[820px] px-7 py-6 space-y-4 ${
            spiritAwakened ? 'bronze-panel-crimson' : 'bronze-panel'
          }`}
          style={{ borderRadius: '6px' }}
        >
          <div className="flex items-center justify-between gap-4 border-b border-[#8f7047]/35 pb-2.5">
            <h2 className="text-[19px] font-bold tracking-[0.16em] text-[#f5e3c1]">
              {beat.title}
            </h2>
            <div className="flex items-center gap-1.5 font-mono-num text-[11px] text-[#b39b78]">
              {beatIdx + 1} / {PROLOGUE_BEATS.length}
            </div>
          </div>

          <div className="space-y-2.5 text-[14px] leading-7 text-[#ebe0ce]">
            {beat.lines.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <span className="text-[12px] text-[#d6b37c]">{beat.note}</span>

            {isFinalInteractive ? (
              <button
                type="button"
                onClick={handleTriggerFirstQ}
                className={`px-6 py-2.5 text-[14px] font-bold tracking-[0.18em] border transition-colors cursor-pointer whitespace-nowrap ${
                  spiritAwakened
                    ? 'bg-[#6b211c] hover:bg-[#822a24] border-[#f09b88] text-[#fff2e8]'
                    : 'bg-[#3e1a18] hover:bg-[#59221e] border-[#e28070] text-[#ffe8e0]'
                }`}
                style={{ borderRadius: '4px' }}
              >
                {spiritAwakened
                  ? '踏入 ⑨ 入镇牌坊 · 开启探索 ▸'
                  : '按 [Q] 开启第一次黑猫灵视'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="px-5 py-2 text-[13px] font-semibold tracking-[0.16em] bg-[#312317] hover:bg-[#433020] border border-[#d6b174] text-[#f6e6c8] transition-colors cursor-pointer whitespace-nowrap"
                style={{ borderRadius: '4px' }}
              >
                继续 (空格 / 回车) ▸
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
