import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';
import { NPC_BY_ID } from '../../data/npcs';
import { ASSET_REGISTRY, LinExpression, NpcFormStage } from '../../data/assetRegistry';
import { computeCharacterStats } from '../../data/itemsAndEquipment';
import { audioSynth } from '../../engine/audioSynth';
import { FolkloreAssetArt } from './FolkloreAssetArt';
import { AntiqueScrollPanel } from './AntiqueScrollPanel';

const LIN_EXPR: Record<LinExpression, [string, string]> = {
  neutral: ['none', '沉静'],
  alert: ['contrast(1.06) saturate(1.05)', '警觉'],
  shocked: ['contrast(1.12) saturate(0.85)', '惊骇'],
  sad: ['saturate(0.75) brightness(0.94)', '恻然'],
  determined: ['contrast(1.1) sepia(0.1)', '决意'],
};

export const DialogueOverlay: React.FC<{ npcId: string; stage: NpcFormStage }> = ({ npcId, stage }) => {
  const { state, dispatch, closeOverlay } = useGameStore();
  const npc = NPC_BY_ID[npcId];

  const [queue, setQueue] = useState(() => npc?.scripts[stage].lines ?? []);
  const [lineIdx, setLineIdx] = useState(0);
  const [typedLen, setTypedLen] = useState(0);
  const [inReplyBranch, setInReplyBranch] = useState(false);

  useEffect(() => {
    if (npc) dispatch({ type: 'RECORD_NPC_STAGE', npcId: npc.id, stage });
  }, [npc, stage, dispatch]);

  useEffect(() => {
    if (!npc) return;
    setQueue(npc.scripts[stage].lines);
    setLineIdx(0);
    setTypedLen(0);
    setInReplyBranch(false);
  }, [npc, stage]);

  const currentLine = queue[lineIdx] ?? queue[queue.length - 1];

  useEffect(() => {
    if (!currentLine) return;
    setTypedLen(0);
    const fullLen = currentLine.text.length;
    const timer = window.setInterval(() => {
      setTypedLen((p) => { if (p >= fullLen) { window.clearInterval(timer); return fullLen; } return p + 2; });
    }, 24);
    return () => window.clearInterval(timer);
  }, [currentLine]);

  const availableChoices = useMemo(() => {
    if (!npc) return [];
    return npc.scripts[stage].choices.filter((c) => (!c.requireAct || state.currentAct >= c.requireAct) && (!c.requireSpirit || state.isSpiritVision));
  }, [npc, stage, state.currentAct, state.isSpiritVision]);

  if (!npc || !currentLine) return null;

  const isTyping = typedLen < currentLine.text.length;
  const isLastLine = lineIdx >= queue.length - 1;
  const linSpeaking = currentLine.speaker === 'lin';
  const npcSpeaking = currentLine.speaker === 'npc';
  const linExpr: LinExpression = currentLine.linExpression ?? 'neutral';
  const [linFilter, linLabel] = LIN_EXPR[linExpr];
  const stats = computeCharacterStats(state.equipped);
  const stageTitle = npc.stageNames[stage];

  const handleAdvance = () => {
    if (isTyping) return setTypedLen(currentLine.text.length);
    if (!isLastLine) { audioSynth.playChime('paper'); return setLineIdx((i) => i + 1); }
    if (inReplyBranch || availableChoices.length === 0) closeOverlay();
  };

  const handleSelectChoice = (idx: number) => {
    const choice = availableChoices[idx];
    if (!choice) return;
    audioSynth.playChime('paper');
    const choiceKey = `${npc.id}_s${stage}_c${idx}`;
    if (!state.claimedChoiceKeys.includes(choiceKey)) {
      let claimed = false;
      if (choice.rewardConsumableId) {
        dispatch({ type: 'ADD_CONSUMABLE', consumableId: choice.rewardConsumableId, count: choice.rewardConsumableCount ?? 1 });
        claimed = true;
      }
      if (choice.rewardEquipId) { dispatch({ type: 'ADD_EQUIPMENT', equipId: choice.rewardEquipId }); claimed = true; }
      if (choice.sanityDelta) {
        dispatch({ type: 'ADJUST_SANITY', delta: choice.sanityDelta < 0 ? Math.round(choice.sanityDelta * (1 - stats.eldritchResistBonus)) : choice.sanityDelta });
        claimed = true;
      }
      if (choice.yangDelta) {
        dispatch({ type: 'ADJUST_YANG', delta: choice.yangDelta < 0 ? Math.round(choice.yangDelta * (1 - stats.eldritchResistBonus)) : choice.yangDelta });
        claimed = true;
      }
      if (claimed) dispatch({ type: 'CLAIM_CHOICE', choiceKey });
    }
    setQueue(choice.replyLines);
    setLineIdx(0);
    setTypedLen(0);
    setInReplyBranch(true);
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col justify-end bg-black/72 pointer-events-auto select-none" role="dialog" aria-label={`与${npc.name}对话`}>
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3">
        <div className={`px-4 py-1.5 text-[12px] tracking-wider rounded-[4px] whitespace-nowrap ${stage === 2 ? 'bronze-panel-crimson text-[#f5b4a8]' : 'bronze-panel text-[#e6d1ab]'}`}>
          {npc.name}<span className="mx-2 text-[#7d674a]">·</span>{stageTitle}
        </div>
        <button type="button" onClick={closeOverlay} className="bronze-panel px-3 py-1.5 flex items-center gap-1 text-[12px] text-[#d6be96] hover:text-white rounded-[4px] cursor-pointer whitespace-nowrap">
          <X className="w-3.5 h-3.5" /><span>结束对话 (ESC)</span>
        </button>
      </div>

      <div className="relative w-full max-w-[1160px] mx-auto px-6 flex items-end justify-between pointer-events-none mb-[-12px]">
        <div
          className="relative w-[220px] sm:w-[270px] md:w-[300px] h-[300px] sm:h-[360px] md:h-[400px] transition-all duration-300 origin-bottom-left"
          style={{ filter: linSpeaking ? `brightness(1.08) ${linFilter}` : 'brightness(0.45) saturate(0.5)', transform: linSpeaking ? 'scale(1.04) translateY(-8px)' : 'scale(0.97) translateY(6px)' }}
        >
          <div className={`w-full h-full overflow-hidden border-2 shadow-2xl rounded-t-[6px] ${linSpeaking ? 'border-[#dfb870]' : 'border-[#5c4832]/60'}`}>
            <FolkloreAssetArt asset={ASSET_REGISTRY.linPortrait(linExpr)} alt={`林小盏（${linLabel}）`} />
          </div>
          <div className="absolute bottom-3 left-3 px-2.5 py-0.5 bg-[#120d0a]/90 border border-[#a88452]/50 text-[11px] text-[#e8d1a7]">林小盏 · {linLabel}</div>
        </div>

        <div
          className="relative w-[220px] sm:w-[270px] md:w-[300px] h-[300px] sm:h-[360px] md:h-[400px] transition-all duration-300 origin-bottom-right"
          style={{ filter: npcSpeaking ? (stage === 1 ? 'brightness(1.06) saturate(0.38) contrast(1.12)' : 'brightness(1.08)') : 'brightness(0.45) saturate(0.5)', transform: npcSpeaking ? 'scale(1.04) translateY(-8px)' : 'scale(0.97) translateY(6px)' }}
        >
          <div className={`w-full h-full overflow-hidden border-2 shadow-2xl rounded-t-[6px] ${npcSpeaking ? (stage === 2 ? 'border-[#db5246]' : 'border-[#dfb870]') : 'border-[#5c4832]/60'}`}>
            <FolkloreAssetArt asset={ASSET_REGISTRY.npcPortrait(npc.id, stage)} alt={`${npc.name} ${stageTitle}`} />
          </div>
          <div className={`absolute bottom-3 right-3 px-2.5 py-0.5 border text-[11px] ${stage === 2 ? 'bg-[#210a0b]/92 border-[#c94a3e]/70 text-[#f5b0a4]' : 'bg-[#120d0a]/90 border-[#a88452]/50 text-[#e8d1a7]'}`}>
            {npc.name} · {['常态', '虚耗', '畸变'][stage]}
          </div>
        </div>
      </div>

      <div className="relative z-10 w-full max-w-[1160px] mx-auto px-4 sm:px-6 pb-5">
        <AntiqueScrollPanel variant={stage === 2 ? 'crimson' : 'bronze'} sealText="录" className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4 mb-2.5">
            <div className="flex items-baseline gap-3">
              <span className={`text-[16px] font-bold tracking-[0.16em] ${linSpeaking ? 'text-[#f2d69b]' : stage === 2 ? 'text-[#f28f82]' : 'text-[#e8c688]'}`}>{currentLine.speakerName}</span>
              <span className="text-[11px] text-[#9e8868]">{lineIdx + 1} / {queue.length}</span>
            </div>
            <button type="button" onClick={handleAdvance} className="text-[12px] text-[#cfa76e] hover:text-[#fff1d4] cursor-pointer whitespace-nowrap">
              {isTyping ? '显示全文' : isLastLine && (inReplyBranch || availableChoices.length === 0) ? '关闭对话' : '继续 ▸'}
            </button>
          </div>
          <div onClick={handleAdvance} className="min-h-[68px] text-[15px] sm:text-[16px] leading-relaxed text-[#f2e8d8] tracking-wide cursor-pointer">
            {currentLine.text.slice(0, typedLen)}
          </div>
          {currentLine.subNote && !isTyping && (
            <div className="mt-2.5 pt-2.5 border-t border-[#a3463c]/40 text-[12px] text-[#eb9e90] leading-relaxed">{currentLine.subNote}</div>
          )}
          {!isTyping && isLastLine && !inReplyBranch && availableChoices.length > 0 && (
            <div className="mt-4 pt-3.5 border-t border-[#8f7047]/35 flex flex-wrap gap-2.5">
              {availableChoices.map((c, idx) => (
                <button key={idx} type="button" onClick={() => handleSelectChoice(idx)} className="px-4 py-2 text-[13px] text-[#f3e3c6] bg-[#1e1610] border border-[#b58f58]/60 hover:border-[#ebc986] hover:bg-[#2d2117] rounded-[4px] cursor-pointer">
                  {c.label}
                </button>
              ))}
              <button type="button" onClick={closeOverlay} className="px-4 py-2 text-[13px] text-[#baa482] bg-[#140f0c] border border-[#6e5638]/50 hover:border-[#b5915b] hover:text-[#efe0c4] rounded-[4px] cursor-pointer">
                暂且告辞
              </button>
            </div>
          )}
        </AntiqueScrollPanel>
      </div>
    </div>
  );
};
