import React from 'react';
import { X, RotateCcw } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';

export const PrologueModal: React.FC = () => {
  const { state, closeOverlay, dispatch } = useGameStore();

  const actObjective =
    state.currentAct === 1
      ? '前往【① 主要大街】夹道暗巷，用老式油灯斜照法线暗墙，取得《镇民许愿名册残页》。'
      : state.currentAct === 2
        ? '回【⑤ 林家老宅】排定祖龛牌位，并前往【⑥ 纸扎铺】完成辨伪与红线朱砂阵，取得【生锈铁钥匙】与【朱砂黄符】。'
        : state.currentAct === 3
          ? '赴【③ 古镇学校】打开西端封锁铁门进入隐藏的【④ 神秘老宅】，拼合智净残经并破解“极乐在心”佛匣锁，破除第 1 道血封。'
          : state.currentAct === 4
            ? '先赴【⑧ 荒山乱葬岗】按年份点亮无名木牌白灯笼取得【镇魂铜铃】；再赴【② 密宗古刹】青铜香炉燃残香，入后院古井贴黄符摇铜铃破第 2 道血封。'
            : '大雄宝殿巍峨殿门已开！携【镇心佛钥】与人间烟火旧忆踏入正殿，直面“极乐之梦”终章。';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 md:p-6 pointer-events-auto"
      role="dialog"
      aria-label="序章·明灯传极乐之梦"
    >
      <div
        className="parchment-scroll w-full max-w-[780px] max-h-[88vh] flex flex-col overflow-hidden"
        style={{ borderRadius: '6px' }}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#a88452]/35 bg-[#16100c]">
          <h2 className="text-[19px] font-bold tracking-[0.2em] text-[#ecd7b2]">
            序章古卷 · 误入安乐镇
          </h2>
          <button
            type="button"
            onClick={closeOverlay}
            className="px-3 py-1.5 flex items-center gap-1.5 text-[12px] text-[#d6be96] border border-[#8f7047]/50 hover:border-[#d9b273] transition-colors cursor-pointer"
            style={{ borderRadius: '3px' }}
          >
            <X className="w-3.5 h-3.5" />
            <span>收卷 (ESC)</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto antique-scroll p-6 space-y-5">
          {/* Progress Summary Strip */}
          <div className="flex flex-wrap items-center gap-4 text-[12px] text-[#bfa782] pb-3 border-b border-[#8f7047]/30">
            <span>
              当前主线：<strong className="font-mono-num text-[#e6c484]">第 {state.currentAct} 幕</strong> / 5
            </span>
            <span aria-hidden="true">·</span>
            <span>
              古刹血封：<strong className="font-mono-num text-[#eb8f82]">{state.bloodSeals}</strong> / 3
            </span>
            <span aria-hidden="true">·</span>
            <span>
              烟火收集：<strong className="font-mono-num text-[#e6c484]">{state.collectedWarmthIds.length}</strong> / 10
            </span>
          </div>

          {/* Prologue Backstory */}
          <div className="space-y-3 text-[14px] leading-8 text-[#e7dbc7]">
            <p>
              连日求职碰壁的深秋雨夜，失业的林小盏抱着收养的黑猫缩在出租屋里，手机屏幕上突然不断弹出一条诡异的同城短视频——“江南秘境安乐镇，密宗古刹许愿必灵，烦恼尽消，一夜极乐”。
            </p>
            <p>
              鬼使神差之下，她提着外婆遗留的祖传老式黄铜油灯、抱起黑猫循着定位来到山雾深处的安乐镇。可就在踏过西南【⑨ 入镇牌坊】的刹那，背后浓雾骤然凝成死墙封死归路；手机信号彻底断绝，长街虽挂满红灯、笑脸迎客，可每当借黑猫双瞳开启【灵视】，便见朱符压墙、镇民神魂虚耗畸变，而街角那些温热鲜活的民国旧物，竟全停笔于近百年前的冬月……
            </p>
          </div>

          {/* Current Objective */}
          <div className="p-4 bg-[#18120d] border border-[#b58f58]/45 space-y-1.5">
            <div className="text-[12px] font-semibold text-[#ebd09c] tracking-widest">
              当前主线目标
            </div>
            <p className="text-[13px] text-[#dfd1ba] leading-relaxed">{actObjective}</p>
          </div>

          {/* Full Controls Keybind Overview */}
          <div className="p-4 bg-[#140f0c] border border-[#8f7047]/35 space-y-2 text-[12px] text-[#cbb89a]">
            <div className="font-semibold text-[#e6c68a] tracking-wider mb-1 text-[13px]">
              操作键位一览
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-1.5 gap-x-6">
              <div><strong className="font-mono-num text-[#ebd09c]">WASD / Shift</strong> — 2.5D 立体漫步与轻跑</div>
              <div><strong className="font-mono-num text-[#ebd09c]">E / 空格</strong> — 对话、调查烟火、解谜与跨区</div>
              <div><strong className="font-mono-num text-[#ebd09c]">Q</strong> — 切换【表世界 ⇄ 黑猫灵视】（特写与对话通用）</div>
              <div><strong className="font-mono-num text-[#ebd09c]">M</strong> — 打开《安乐镇·全域城镇舆图》传送</div>
              <div><strong className="font-mono-num text-[#ebd09c]">I</strong> — 打开双页背包（消耗品 / 任务道具）</div>
              <div><strong className="font-mono-num text-[#ebd09c]">C</strong> — 打开林小盏 7 部位引线装备界面</div>
              <div><strong className="font-mono-num text-[#ebd09c]">B</strong> — 打开三合一图鉴（场景 / 角色三态 / 烟火志）</div>
              <div><strong className="font-mono-num text-[#ebd09c]">1–4 / T</strong> — 快捷使用消耗品 / 切换晴雨黑灰天气</div>
            </div>
          </div>

          <div className="pt-1 flex justify-end">
            <button
              type="button"
              onClick={() => {
                dispatch({ type: 'RESET_SAVE' });
                closeOverlay();
              }}
              className="px-3.5 py-2 flex items-center gap-1.5 text-[12px] text-[#bfa786] border border-[#6e5638]/55 hover:border-[#c97a6e] hover:text-[#f0c0b8] transition-colors cursor-pointer"
              style={{ borderRadius: '3px' }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>重置本轮演示进度</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
