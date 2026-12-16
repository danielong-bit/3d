import React from 'react';
import { X, RotateCcw } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';

export const PrologueModal: React.FC = () => {
  const { state, closeOverlay, dispatch } = useGameStore();

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4 md:p-6 pointer-events-auto"
      role="dialog"
      aria-label="序章·明灯传极乐之梦"
    >
      <div
        className="parchment-scroll w-full max-w-[740px] max-h-[86vh] flex flex-col overflow-hidden"
        style={{ borderRadius: '6px' }}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#a88452]/35 bg-[#16100c]">
          <h2 className="text-[19px] font-bold tracking-[0.2em] text-[#ecd7b2]">
            序章 · 极乐灵佛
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
          <div className="flex flex-wrap items-center gap-4 text-[12px] text-[#bfa782] pb-3 border-b border-[#8f7047]/30">
            <span>
              当前主线：<strong className="font-mono-num text-[#e6c484]">第 {state.currentAct} 幕</strong> / 5
            </span>
            <span aria-hidden="true">·</span>
            <span>
              已破血封：<strong className="font-mono-num text-[#e6c484]">{state.bloodSeals}</strong> / 3
            </span>
            <span aria-hidden="true">·</span>
            <span>
              古寺进度：<strong className="font-mono-num text-[#e6c484]">{state.templeStage}</strong> / 3
            </span>
          </div>

          <div className="space-y-3 text-[14px] leading-8 text-[#e7dbc7]">
            <p>
              江南深雾处有古镇名曰“灵佛”。近年网络风传镇北密宗古刹许愿极灵，一时游人如织，青石长街重挂红灯。
            </p>
            <p>
              唯有提着祖传黄铜油灯归乡的林小盏与随行黑猫知晓——这满街笑脸迎客的“极乐盛景”，不过是遮蔽百年死气的表世界假象。一旦以黑猫灵视窥破浓雾，便见朱符压墙、镇民神魂虚耗，而路边那些温情脉脉的民国旧碑，早停留在近百年前的冬月。
            </p>
          </div>

          <div className="p-4 bg-[#140f0c] border border-[#8f7047]/35 space-y-2 text-[13px] text-[#cbb89a]">
            <div className="font-semibold text-[#e6c68a] tracking-wider mb-1">
              灵佛镇九区漫游与主线指引
            </div>
            <div>1. 使用 WASD + Shift 漫步 9 大立体 2.5D 区域，靠近边缘路牌按 E 步行跨区，或按 M 打开《全域城镇舆图》快速传送。</div>
            <div>2. 按 Q 随时切换【表世界 ⇄ 黑猫灵视】（纸嫁衣特写解谜中同样生效），按 T 切换晴日 / 细雨 / 黑灰异象。</div>
            <div>3. 第 1 幕调查①大街法线暗墙；第 2 幕解开⑤林家供桌与⑥纸扎铺红线朱砂阵；第 3 幕用铁钥开启③学校铁门，显露隐藏的④神秘老宅并破第 1 道血封。</div>
            <div>4. 第 4 幕在⑧荒山乱葬岗点亮无名木牌灯阵，再赴②密宗古刹青铜香炉燃残香、后院古井贴黄符摇铜铃破第 2 道血封，开启大雄宝殿终局之门。</div>
          </div>

          <div className="pt-2 flex justify-end">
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
