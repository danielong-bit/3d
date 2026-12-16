import { useEffect, useRef } from 'react';
import { soundManager } from '../../engine/soundManager';
import { useGameStore } from '../../store/gameStore';
import './relicRooms.css';

export type RoomProps = { onNarrative: (line: string) => void };
const relics = {
  apothecary: 'equip_bronze_ruler',
  school_classroom: 'equip_red_paper_umbrella',
  pier_boat: 'equip_cat_spirit_bell',
};

export function useRelic(id: keyof typeof relics, onNarrative: RoomProps['onNarrative'], opening: string, ending: string) {
  const {state, dispatch} = useGameStore();
  const solved = state.solvedPuzzles.includes(id);
  const claimed = useRef(false);
  useEffect(() => onNarrative(solved ? ending : opening), [onNarrative, solved, opening, ending]);
  function finish() {
    if (solved || claimed.current) return;
    claimed.current = true;
    dispatch({type:'COMPLETE_PUZZLE', puzzleId:id});
    if (id === 'apothecary') dispatch({type:'ADD_CONSUMABLE', consumableId:'cons_apothecary_broth'});
    dispatch({type:'ADD_EQUIPMENT', equipId:relics[id]});
    soundManager.playChime('unlock');
  }
  return {solved, finish, spirit: state.isSpiritVision, dispatch};
}
