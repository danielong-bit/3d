import React from 'react';
import { ASSET_REGISTRY } from '../../data/assetRegistry';
import { soundManager } from '../../engine/soundManager';
import { EndingId } from '../../store/saveManager';
import { FolkloreAssetArt } from '../ui/FolkloreAssetArt';
import { DEBATE_QUESTIONS, THREADS } from './mahaviraBoss.data';

export const BossIntroModal: React.FC<{
  introStep: 'chant' | 'awakened';
  onClose: () => void;
  onAwaken: () => void;
  onStartPhase1: () => void;
}> = ({ introStep, onClose, onAwaken, onStartPhase1 }) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-4 pointer-events-auto" role="dialog" aria-label="大雄宝殿终局对峙">
    <div className={`w-full max-w-[820px] overflow-hidden flex flex-col md:flex-row rounded-[6px] ${introStep === 'awakened' ? 'bronze-panel-crimson' : 'bronze-panel'}`}>
      <div className="w-full md:w-[290px] h-[300px] md:h-auto shrink-0 bg-[#120b09] border-b md:border-b-0 md:border-r border-[#8f7047]/40 overflow-hidden">
        <FolkloreAssetArt
          asset={ASSET_REGISTRY.bossForm(introStep === 'awakened' ? 3 : 0)}
          alt="千手肉佛"
          imgStyle={introStep === 'chant' ? { filter: 'brightness(0.55) sepia(0.35)' } : { filter: 'contrast(1.12) saturate(1.1)' }}
        />
      </div>
      <div className="flex-1 p-6 flex flex-col justify-between gap-5">
        <div className="space-y-3">
          <div className="text-[11px] tracking-[0.24em] text-[#e09d82]">
            {introStep === 'chant' ? '第 5 幕终局 · 大雄宝殿莲台' : 'Stage 3 禁忌真容显形 · 血肉骨塔与千手肉佛'}
          </div>
          <h2 className="text-[22px] font-bold tracking-[0.14em] text-[#f7e5c4]">
            {introStep === 'chant' ? '千人重叠的诵经低语' : '裂开的金佛外壳'}
          </h2>
          {introStep === 'chant' ? (
            <div className="space-y-3 text-[14px] leading-7 text-[#e8dac2]">
              <p className="italic text-[#f5d5a3]">“世人皆苦，贪嗔难平……留下来吧，我渡你入永无烦恼的极乐世界。”</p>
              <p>莲台上的巨型金佛嘴角未动，大殿穹顶却回荡着既稚嫩又叠合了千人齐诵的回声。怀中黑猫发出一声撕裂般的尖啸！</p>
            </div>
          ) : (
            <div className="space-y-3 text-[14px] leading-7 text-[#f2d8d0]">
              <p>【黑猫灵视】开启的刹那，金佛外壳轰然裂作两半——深藏其内的竟是一座缠满香灰与百年执念的**【血肉骨塔与千手肉佛】**！</p>
              <p className="text-[13px] text-[#e8b4a6]">三阶段破封之战开启：先以 WASD 躲避地面红圈冲击波，借灵视寻找 3 处发光血肉锚点并贴上【朱砂黄符】定身！</p>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#8f7047]/35">
          {introStep === 'chant' ? (
            <>
              <button type="button" onClick={onClose} className="px-4 py-2 text-[12px] text-[#baa27d] border border-[#6e5638]/55 hover:border-[#cfa76e] rounded-[3px] cursor-pointer">
                暂且整备装备
              </button>
              <button type="button" onClick={onAwaken} className="px-5 py-2.5 text-[13px] font-bold tracking-wider bg-[#6d1f1b] hover:bg-[#852722] border border-[#f09b88] text-[#fff2e8] rounded-[4px] cursor-pointer">
                按 [Q] 开启黑猫灵视 · 撕开金壳！
              </button>
            </>
          ) : (
            <button type="button" onClick={onStartPhase1} className="px-6 py-2.5 text-[14px] font-bold tracking-[0.16em] bg-[#7a211c] hover:bg-[#912822] border border-[#f5a98e] text-[#fff4ea] rounded-[4px] cursor-pointer">
              迎战千手肉佛 · 阶段一开启 ▸
            </button>
          )}
        </div>
      </div>
    </div>
  </div>
);

export const BossPaperCutModal: React.FC<{
  cutThreads: boolean[];
  onCutThread: (idx: number) => void;
}> = ({ cutThreads, onCutThread }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 pointer-events-auto" role="dialog" aria-label="斩纸替幻影特写">
    <div className="bronze-panel-crimson w-full max-w-[540px] p-6 space-y-5 rounded-[6px]">
      <div className="flex items-center justify-between border-b border-[#b5483e]/45 pb-3">
        <div>
          <div className="text-[11px] tracking-[0.22em] text-[#f09e8e]">阶段二 · 纸嫁衣民俗特写</div>
          <h3 className="text-[19px] font-bold text-[#ffeadc] tracking-wider">以【裂纹牌位】斩断替身契约</h3>
        </div>
        <span className="font-mono-num text-[12px] text-[#f5cb7f]">{cutThreads.filter(Boolean).length} / 3</span>
      </div>
      <p className="text-[13px] leading-relaxed text-[#ebd2ca]">
        老式油灯照透了纸人僵硬的笑脸——三根渗血红线正将“林小盏”三个字缝入佛腹契约！依次点击下方三道血红缝线，挥动【裂纹牌位】将其彻底斩断！
      </p>
      <div className="bg-[#13090a] border border-[#8f3c34]/60 p-4 flex flex-col items-center gap-3 rounded-[4px]">
        <svg viewBox="0 0 280 180" className="w-full max-w-[320px] h-auto" aria-label="笑脸纸替红线">
          <rect width="280" height="180" fill="#160a0b" />
          <circle cx="140" cy="48" r="22" fill="#ece2ce" stroke="#6c4d35" strokeWidth="1.5" />
          <circle cx="131" cy="45" r="2.2" fill="#1a120e" /><circle cx="149" cy="45" r="2.2" fill="#1a120e" />
          <circle cx="127" cy="52" r="3.5" fill="#c93632" opacity="0.7" /><circle cx="153" cy="52" r="3.5" fill="#c93632" opacity="0.7" />
          <path d="M132 55 Q140 62 148 55" stroke="#8f1e1a" strokeWidth="1.8" fill="none" />
          <path d="M112 76 L168 76 L184 166 L96 166 Z" fill="#dfd3bc" stroke="#6c4d35" strokeWidth="1.5" />
          <text x="140" y="128" textAnchor="middle" fill="#8c1e1a" fontSize="15" fontWeight="bold">林小盏</text>
          {THREADS.map((line, i) => (
            <g key={i}>
              {!cutThreads[i] ? (
                <line x1="28" y1={line.y} x2="252" y2={line.y} stroke="#ff362e" strokeWidth="3.5" strokeDasharray="6 3" />
              ) : (
                <>
                  <line x1="28" y1={line.y} x2="96" y2={line.y + 6} stroke="#825a34" strokeWidth="2" />
                  <line x1="184" y1={line.y - 6} x2="252" y2={line.y} stroke="#825a34" strokeWidth="2" />
                </>
              )}
            </g>
          ))}
        </svg>
        <div className="grid grid-cols-3 gap-2.5 w-full">
          {THREADS.map((t, i) => (
            <button
              key={t.label} type="button" disabled={cutThreads[i]} onClick={() => onCutThread(i)}
              className={`py-2.5 px-2 text-[12px] font-semibold border rounded-[4px] transition-colors ${
                cutThreads[i] ? 'bg-[#211811] border-[#6e5638]/50 text-[#9c8462] cursor-default' : 'bg-[#6b1b18] hover:bg-[#8a231e] border-[#f4a58a] text-[#fff0e6] cursor-pointer'
              }`}
            >
              {cutThreads[i] ? '✓ 已斩断' : t.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  </div>
);

export const BossDebateModal: React.FC<{
  debateRound: 0 | 1 | 2;
  setDebateRound: (r: 0 | 1 | 2) => void;
  goldenEvocationActive: boolean;
  onStartGoldenEvocation: () => void;
  warmthCount: number;
  hasSutra: boolean;
  hasThreeMonkClues: boolean;
  canTrueEnding: boolean;
  onCompleteSeal3AndEnd: (endingId: EndingId) => void;
  onTriggerEnding: (endingId: EndingId) => void;
}> = ({
  debateRound, setDebateRound, goldenEvocationActive, onStartGoldenEvocation,
  warmthCount, hasSutra, hasThreeMonkClues, canTrueEnding, onCompleteSeal3AndEnd, onTriggerEnding,
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-4 md:p-6 pointer-events-auto" role="dialog" aria-label="阶段三：经义与烟火破执">
    <div className="parchment-scroll w-full max-w-[960px] overflow-hidden flex flex-col rounded-[6px]">
      <div className="flex items-center justify-between px-6 py-4 bg-[#170f0c] border-b border-[#b58d54]/45">
        <div>
          <div className="text-[11px] tracking-[0.24em] text-[#e5ba73]">阶段三 · 破除【血封 3/3】终极辩法 · 第 {debateRound + 1} / 3 问</div>
          <h2 className="text-[20px] font-bold tracking-[0.16em] text-[#f7e7c8]">假佛核心与智净残魂的最后对答</h2>
        </div>
        <div className="font-mono-num text-[12px] text-[#cfa76e]">烟火记忆 {warmthCount}/10 · 智净线索 {hasThreeMonkClues ? '齐备' : '未齐'}</div>
      </div>
      {!goldenEvocationActive ? (
        <div className="p-6 grid grid-cols-1 md:grid-cols-[200px_1fr_200px] gap-5 items-center bg-[#120d0a]">
          <div className="flex flex-col items-center gap-2">
            <div className="w-[160px] h-[210px] overflow-hidden border border-[#cfa76e]/70 rounded-[4px]">
              <FolkloreAssetArt asset={ASSET_REGISTRY.npcPortrait('npc_zhijing_monk', 0)} alt="智净法师残魂" imgStyle={{ filter: 'brightness(1.05) sepia(0.15)' }} />
            </div>
            <div className="text-[12px] text-[#e6c484] font-semibold">智净法师（残魂）</div>
          </div>
          <div className="space-y-4">
            <div className="p-5 bg-[#1c1110] border border-[#b54c40]/55 space-y-2.5 rounded-[4px]">
              <div className="text-[11px] tracking-[0.2em] text-[#f09b8c]">假佛核心 · 第 {debateRound + 1} 问</div>
              <p className="text-[16px] leading-8 font-medium text-[#ffeadc]">{DEBATE_QUESTIONS[debateRound].bossQuote}</p>
              <p className="text-[12px] leading-relaxed text-[#cdb590] pt-1 border-t border-[#7a4b3d]/35">{DEBATE_QUESTIONS[debateRound].zhijingAside}</p>
            </div>
            <div className="space-y-2.5">
              {debateRound === 0 && (
                <>
                  <button type="button" onClick={() => { soundManager.playTempleBell(false); setDebateRound(1); }} className="w-full px-4 py-3 text-left bg-[#261c12] hover:bg-[#352617] border border-[#d6b174] text-[#f6e6c8] text-[13px] leading-relaxed rounded-[4px] cursor-pointer">
                    <strong className="text-[#f5d285]">{hasSutra ? '【引用《带批注的残破佛经》正法反驳】' : '【以明灯正念反驳】'}</strong>
                    “智净眉批写得明白——极乐在心，非是困人于雾！把活人锁进假梦，剥夺喜怒哀乐，绝不是普渡！”
                  </button>
                  <button type="button" onClick={() => { soundManager.playMechanismClick(); setDebateRound(1); }} className="w-full px-4 py-2.5 text-left bg-[#1d1311] hover:bg-[#2b1a17] border border-[#8f5e47]/60 text-[#dfd0bc] text-[13px] rounded-[4px] cursor-pointer">
                    “强留执念便是作祟！我今日必毁你这具伪佛躯壳！”
                  </button>
                </>
              )}
              {debateRound === 1 && (
                <>
                  <button type="button" onClick={() => { soundManager.playTempleBell(false); setDebateRound(2); }} className="w-full px-4 py-3 text-left bg-[#261c12] hover:bg-[#352617] border border-[#d6b174] text-[#f6e6c8] text-[13px] leading-relaxed rounded-[4px] cursor-pointer">
                    <strong className="text-[#f5d285]">【紧握油灯，守住本心】</strong>
                    “失业与漂泊确实让人疲惫，可哪怕现实满是未知，我也想靠自己的双脚走出去，而不是戴上假笑困在雾里！”
                  </button>
                  <button type="button" onClick={() => { soundManager.playSpiritToggle(true); onTriggerEnding('bad_bliss'); }} className="w-full px-4 py-3 text-left bg-[#331112] hover:bg-[#4b1719] border border-[#c94c42]/80 text-[#ffd7ce] text-[13px] leading-relaxed rounded-[4px] cursor-pointer">
                    <strong className="text-[#ff9c8e]">【许愿：我不想再承受现实的痛苦……】</strong>放下油灯，接受永远晴朗无忧的极乐之梦。
                  </button>
                </>
              )}
              {debateRound === 2 && (
                <>
                  {canTrueEnding ? (
                    <button type="button" onClick={onStartGoldenEvocation} className="w-full px-5 py-4 text-left bg-[#3b290f] hover:bg-[#4e3613] border-2 border-[#f7d478] text-[#fff6dc] rounded-[5px] cursor-pointer space-y-1 shadow-[0_0_24px_rgba(242,198,92,0.35)]">
                      <div className="text-[14px] font-bold tracking-[0.14em] text-[#ffe18c]">✦ 【以经义与人间烟火破执，还其本名】✦</div>
                      <div className="text-[12px] leading-relaxed text-[#f2dfb4]">
                        唤出赵师傅擦掉名字的赊账面、未缝完的红布虎头鞋、小梁想看的电灯，以及当年雨窗前智净法师教它写下的“雨、灯、友、安”四字——证明人间有苦更有暖，囚笼绝非极乐！
                      </div>
                    </button>
                  ) : (
                    <div className="px-4 py-3 bg-[#18130e] border border-[#6e5638]/45 text-[12px] text-[#9b8667] rounded-[4px]">
                      金色破执选项未解锁：需集齐《灵佛烟火志》≥ 6 则（当前 <strong className="font-mono-num text-[#d8b170]">{warmthCount}/6</strong>）且持有智净三线索（残破佛经 / 忏悔手记 / 古寺破封图）。
                    </div>
                  )}
                  <button type="button" onClick={() => { soundManager.playBossShockwave(); soundManager.playTempleBell(true); onCompleteSeal3AndEnd('normal_burn'); }} className="w-full px-4 py-3 text-left bg-[#2a1512] hover:bg-[#3c1c17] border border-[#c76450]/75 text-[#f7dcd4] text-[13px] leading-relaxed rounded-[4px] cursor-pointer">
                    <strong className="text-[#f5a894]">【强行焚毁佛腹核心，暴力逃生】</strong>以老式油灯引燃佛腹执念，趁大雄宝殿崩塌之际冲出灵佛镇！
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="w-[160px] h-[210px] overflow-hidden border border-[#c94a3e]/80 rounded-[4px]">
              <FolkloreAssetArt asset={ASSET_REGISTRY.bossForm(3)} alt="千手肉佛核心" />
            </div>
            <div className="text-[12px] text-[#f09a8b] font-semibold">假佛核心（执念本体）</div>
          </div>
        </div>
      ) : (
        <div className="p-8 bg-[#1b140b] text-center space-y-6">
          <div className="text-[12px] tracking-[0.32em] text-[#f5cf72]">血封 3/3 彻底碎裂 · 万千人间烟火共照大雄宝殿</div>
          <div className="flex items-center justify-center gap-6 text-[32px] md:text-[40px] font-bold tracking-[0.28em] text-[#ffe59c]">
            {['雨', '灯', '友', '安'].map((ch) => <span key={ch}>{ch}</span>)}
          </div>
          <div className="max-w-[660px] mx-auto space-y-3 text-[14px] leading-8 text-[#f2e2c2]">
            <p>赵师傅用袖子悄悄抹去的六碗阳春面赊账、母亲纳了一半插着绣花针的红布虎头鞋、小梁在旧作文本里写下想看整晚电灯的愿望……无数微小的民国平民暖意化作金色萤火涌入佛腹！</p>
            <p className="text-[#ffdfa0]">沉重的假佛金壳在暖光中寸寸瓦解——它终于想起许多年前那个细雨窗台，智净法师递来一盏滚烫粗茶，一笔一划教它描红的那个“友”字。</p>
          </div>
          <button type="button" onClick={() => { soundManager.playTempleBell(true); onTriggerEnding('true_dawn'); }} className="px-7 py-3 bg-[#75501a] hover:bg-[#8f6321] border border-[#ffe294] text-[#fff8e2] text-[15px] font-bold tracking-[0.2em] rounded-[4px] cursor-pointer">
            见证真结局 · 《明灯破梦》 ▸
          </button>
        </div>
      )}
    </div>
  </div>
);
