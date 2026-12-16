import React, { useEffect, useMemo, useState } from 'react';
import { X, Eye } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';
import { NPC_BY_ID } from '../../data/npcs';
import { ASSET_REGISTRY, LinExpression, NpcFormStage } from '../../data/assetRegistry';
import { computeCharacterStats } from '../../data/itemsAndEquipment';
import { audioSynth } from '../../engine/audioSynth';
import { FolkloreAssetArt } from './FolkloreAssetArt';

interface DialogueOverlayProps {
  npcId: string;
  stage: NpcFormStage;
}

const LIN_EXPR_FILTER: Record<LinExpression, string> = {
  neutral: 'none',
  alert: 'contrast(1.06) saturate(1.05)',
  shocked: 'contrast(1.12) saturate(0.85)',
  sad: 'saturate(0.75) brightness(0.94)',
  determined: 'contrast(1.1) sepia(0.1)',
};

const LIN_EXPR_LABEL: Record<LinExpression, string> = {
  neutral: '沉静',
  alert: '警觉',
  shocked: '惊骇',
  sad: '恻然',
  determined: '决意',
};

export const DialogueOverlay: React.FC<DialogueOverlayProps> = ({ npcId, stage }) => {
  const { state, dispatch, closeOverlay, toggleSpiritVision } = useGameStore();
  const npc = NPC_BY_ID[npcId];

  const [queue, setQueue] = useState(() => npc?.scripts[stage].lines ?? []);
  const [lineIdx, setLineIdx] = useState(0);
  const [typedLen, setTypedLen] = useState(0);
  const [inReplyBranch, setInReplyBranch] = useState(false);

  // Record this NPC form in the Character Encyclopedia immediately upon opening
  useEffect(() => {
    if (!npc) return;
    dispatch({ type: 'RECORD_NPC_STAGE', npcId: npc.id, stage });
  }, [npc, stage, dispatch]);

  // Reset script cleanly if stage changes live (e.g. player presses Q inside dialogue!)
  useEffect(() => {
    if (!npc) return;
    setQueue(npc.scripts[stage].lines);
    setLineIdx(0);
    setTypedLen(0);
    setInReplyBranch(false);
  }, [npc, stage]);

  const currentLine = queue[lineIdx] ?? queue[queue.length - 1];

  // Typewriter reveal
  useEffect(() => {
    if (!currentLine) return;
    setTypedLen(0);
    const fullLen = currentLine.text.length;
    const timer = window.setInterval(() => {
      setTypedLen((prev) => {
        if (prev >= fullLen) {
          window.clearInterval(timer);
          return fullLen;
        }
        return prev + 2;
      });
    }, 24);
    return () => window.clearInterval(timer);
  }, [currentLine]);

  const availableChoices = useMemo(() => {
    if (!npc) return [];
    return npc.scripts[stage].choices.filter((c) => {
      if (c.requireAct && state.currentAct < c.requireAct) return false;
      if (c.requireSpirit && !state.isSpiritVision) return false;
      return true;
    });
  }, [npc, stage, state.currentAct, state.isSpiritVision]);

  if (!npc || !currentLine) return null;

  const isTyping = typedLen < currentLine.text.length;
  const isLastLine = lineIdx >= queue.length - 1;
  const linSpeaking = currentLine.speaker === 'lin';
  const npcSpeaking = currentLine.speaker === 'npc';
  const linExpr: LinExpression = currentLine.linExpression ?? 'neutral';

  const stats = computeCharacterStats(state.equipped);

  const handleAdvance = () => {
    if (isTyping) {
      setTypedLen(currentLine.text.length);
      return;
    }
    if (!isLastLine) {
      audioSynth.playChime('paper');
      setLineIdx((i) => i + 1);
      return;
    }
    if (inReplyBranch || availableChoices.length === 0) {
      closeOverlay();
    }
  };

  const handleSelectChoice = (choiceIdx: number) => {
    const choice = availableChoices[choiceIdx];
    if (!choice) return;
    audioSynth.playChime('paper');

    const choiceKey = `${npc.id}_s${stage}_c${choiceIdx}`;
    const alreadyClaimed = state.claimedChoiceKeys.includes(choiceKey);

    if (!alreadyClaimed) {
      if (choice.rewardConsumableId) {
        dispatch({
          type: 'ADD_CONSUMABLE',
          consumableId: choice.rewardConsumableId,
          count: choice.rewardConsumableCount ?? 1,
        });
        dispatch({ type: 'CLAIM_CHOICE', choiceKey });
      }
      if (choice.rewardEquipId) {
        dispatch({ type: 'ADD_EQUIPMENT', equipId: choice.rewardEquipId });
        dispatch({ type: 'CLAIM_CHOICE', choiceKey });
      }
      if (choice.sanityDelta) {
        const scaled =
          choice.sanityDelta < 0
            ? Math.round(choice.sanityDelta * (1 - stats.eldritchResistBonus))
            : choice.sanityDelta;
        dispatch({ type: 'ADJUST_SANITY', delta: scaled });
        dispatch({ type: 'CLAIM_CHOICE', choiceKey });
      }
      if (choice.yangDelta) {
        const scaled =
          choice.yangDelta < 0
            ? Math.round(choice.yangDelta * (1 - stats.eldritchResistBonus))
            : choice.yangDelta;
        dispatch({ type: 'ADJUST_YANG', delta: scaled });
        dispatch({ type: 'CLAIM_CHOICE', choiceKey });
      }
    }

    setQueue(choice.replyLines);
    setLineIdx(0);
    setTypedLen(0);
    setInReplyBranch(true);
  };

  const npcPortraitAsset = ASSET_REGISTRY.npcPortrait(npc.id, stage);
  const linPortraitAsset = ASSET_REGISTRY.linPortrait(linExpr);

  const stageTitle = npc.stageNames[stage];

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col justify-end bg-black/72 pointer-events-auto select-none"
      role="dialog"
      aria-label={`与${npc.name}对话`}
    >
      {/* Top Bar: Current NPC Stage & Quick Live [Q] Vision Switch */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3">
        <div
          className={`px-4 py-1.5 text-[12px] tracking-wider whitespace-nowrap ${
            stage === 2
              ? 'bronze-panel-crimson text-[#f5b4a8]'
              : 'bronze-panel text-[#e6d1ab]'
          }`}
          style={{ borderRadius: '4px' }}
        >
          <span>{npc.name}</span>
          <span className="mx-2 text-[#7d674a]">·</span>
          <span>{stageTitle}</span>
        </div>

        <button
          type="button"
          onClick={() => toggleSpiritVision()}
          className={`px-3 py-1.5 flex items-center gap-1.5 text-[12px] tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
            state.isSpiritVision
              ? 'bronze-panel-crimson text-[#f7b2a6]'
              : 'bronze-panel text-[#e2cba1] hover:border-[#e3be7c]'
          }`}
          style={{ borderRadius: '4px' }}
          title="对话中亦可切换黑猫灵视窥探真容"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>{state.isSpiritVision ? '关闭灵视 (Q)' : '开启灵视 (Q)'}</span>
        </button>

        <button
          type="button"
          onClick={closeOverlay}
          className="bronze-panel px-3 py-1.5 flex items-center gap-1 text-[12px] text-[#d6be96] hover:text-white cursor-pointer whitespace-nowrap"
          style={{ borderRadius: '4px' }}
        >
          <X className="w-3.5 h-3.5" />
          <span>结束对话 (ESC)</span>
        </button>
      </div>

      {/* ============ DUAL PORTRAIT STAGE (Left: 林小盏 | Right: Current NPC) ============ */}
      <div className="relative w-full max-w-[1160px] mx-auto px-6 flex items-end justify-between pointer-events-none mb-[-12px]">
        {/* LEFT PORTRAIT: 林小盏 */}
        <div
          className="relative w-[220px] sm:w-[270px] md:w-[300px] h-[300px] sm:h-[360px] md:h-[400px] transition-all duration-300 origin-bottom-left"
          style={{
            filter: linSpeaking
              ? `brightness(1.08) ${LIN_EXPR_FILTER[linExpr]}`
              : 'brightness(0.45) saturate(0.5)',
            transform: linSpeaking ? 'scale(1.04) translateY(-8px)' : 'scale(0.97) translateY(6px)',
          }}
        >
          <div
            className={`w-full h-full overflow-hidden border-2 shadow-2xl ${
              linSpeaking ? 'border-[#dfb870]' : 'border-[#5c4832]/60'
            }`}
            style={{ borderRadius: '6px 6px 0 0' }}
          >
            <FolkloreAssetArt asset={linPortraitAsset} alt={`林小盏（${LIN_EXPR_LABEL[linExpr]}）`} />
          </div>
          <div className="absolute bottom-3 left-3 px-2.5 py-0.5 bg-[#120d0a]/90 border border-[#a88452]/50 text-[11px] text-[#e8d1a7]">
            林小盏 · {LIN_EXPR_LABEL[linExpr]}
          </div>
        </div>

        {/* RIGHT PORTRAIT: Current NPC (Stage 0 / 1 / 2) */}
        <div
          className="relative w-[220px] sm:w-[270px] md:w-[300px] h-[300px] sm:h-[360px] md:h-[400px] transition-all duration-300 origin-bottom-right"
          style={{
            filter: npcSpeaking
              ? stage === 1
                ? 'brightness(1.06) saturate(0.38) contrast(1.12)'
                : 'brightness(1.08)'
              : 'brightness(0.45) saturate(0.5)',
            transform: npcSpeaking ? 'scale(1.04) translateY(-8px)' : 'scale(0.97) translateY(6px)',
          }}
        >
          <div
            className={`w-full h-full overflow-hidden border-2 shadow-2xl ${
              npcSpeaking
                ? stage === 2
                  ? 'border-[#db5246]'
                  : 'border-[#dfb870]'
                : 'border-[#5c4832]/60'
            }`}
            style={{ borderRadius: '6px 6px 0 0' }}
          >
            <FolkloreAssetArt asset={npcPortraitAsset} alt={`${npc.name} ${stageTitle}`} />
          </div>
          <div
            className={`absolute bottom-3 right-3 px-2.5 py-0.5 border text-[11px] ${
              stage === 2
                ? 'bg-[#210a0b]/92 border-[#c94a3e]/70 text-[#f5b0a4]'
                : 'bg-[#120d0a]/90 border-[#a88452]/50 text-[#e8d1a7]'
            }`}
          >
            {npc.name} · {stage === 0 ? '常态' : stage === 1 ? '虚耗' : '畸变'}
          </div>
        </div>
      </div>

      {/* ============ BOTTOM CARVED BRONZE DIALOGUE BOX + CHOICES ============ */}
      <div className="relative z-10 w-full max-w-[1160px] mx-auto px-4 sm:px-6 pb-5">
        <div
          className={`p-5 sm:p-6 ${
            stage === 2 ? 'bronze-panel-crimson' : 'bronze-panel'
          }`}
          style={{ borderRadius: '6px' }}
        >
          {/* Speaker Header */}
          <div className="flex items-center justify-between gap-4 mb-2.5">
            <div className="flex items-baseline gap-3">
              <span
                className={`text-[16px] font-bold tracking-[0.16em] ${
                  linSpeaking
                    ? 'text-[#f2d69b]'
                    : stage === 2
                      ? 'text-[#f28f82]'
                      : 'text-[#e8c688]'
                }`}
              >
                {currentLine.speakerName}
              </span>
              <span className="text-[11px] text-[#9e8868]">
                {lineIdx + 1} / {queue.length}
              </span>
            </div>

            <button
              type="button"
              onClick={handleAdvance}
              className="text-[12px] text-[#cfa76e] hover:text-[#fff1d4] cursor-pointer whitespace-nowrap"
            >
              {isTyping ? '显示全文' : isLastLine && (inReplyBranch || availableChoices.length === 0) ? '关闭对话' : '继续 ▸'}
            </button>
          </div>

          {/* Typewriter Dialogue Text */}
          <div
            onClick={handleAdvance}
            className="min-h-[68px] text-[15px] sm:text-[16px] leading-relaxed text-[#f2e8d8] tracking-wide cursor-pointer"
          >
            {currentLine.text.slice(0, typedLen)}
          </div>

          {/* Optional Crimson Folklore / Spirit Vision Sub-Note */}
          {currentLine.subNote && !isTyping && (
            <div className="mt-2.5 pt-2.5 border-t border-[#a3463c]/40 text-[12px] text-[#eb9e90] leading-relaxed">
              {currentLine.subNote}
            </div>
          )}

          {/* Branching Dialogue Choices (shown when reaching last line of opening script) */}
          {!isTyping && isLastLine && !inReplyBranch && availableChoices.length > 0 && (
            <div className="mt-4 pt-3.5 border-t border-[#8f7047]/35 flex flex-wrap gap-2.5">
              {availableChoices.map((choice, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectChoice(idx)}
                  className="px-4 py-2 text-[13px] text-[#f3e3c6] bg-[#1e1610] border border-[#b58f58]/60 hover:border-[#ebc986] hover:bg-[#2d2117] transition-colors cursor-pointer"
                  style={{ borderRadius: '4px' }}
                >
                  {choice.label}
                </button>
              ))}
              <button
                type="button"
                onClick={closeOverlay}
                className="px-4 py-2 text-[13px] text-[#baa482] bg-[#140f0c] border border-[#6e5638]/50 hover:border-[#b5915b] hover:text-[#efe0c4] transition-colors cursor-pointer"
                style={{ borderRadius: '4px' }}
              >
                暂且告辞
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
