import React, { useState } from 'react';
import { soundManager } from '../../engine/soundManager';
import { RoomProps, useRelic } from './useRelic';

const drawers = ['白芷','艾叶','茯苓','桔梗','朱砂','陈皮','甘草','曼陀罗','黄芪','当归','干姜','川芎'];
export function ApothecaryPuzzle({onNarrative}: RoomProps) {
  const {solved, finish, dispatch} = useRelic('apothecary', onNarrative,
    '翻看旧方笺，从百子柜取出三味药，放上铜秤。再点一次可放回。',
    '暗柜里压着【残缺青铜法尺】和一碗【安神驱邪汤】。账簿上百来个名字，诊金一栏却全是空的。');
  const [herbs,setHerbs] = useState<string[]>([]);
  const [smoke,setSmoke] = useState(0);
  function draw(name: string) {
    if (solved) return;
    if (name === '曼陀罗') {
      soundManager.playChime('locked');
      setSmoke(n => n+1);
      setHerbs([]);
      dispatch({type:'ADJUST_YANG',delta:-5});
      onNarrative('秤盘涌起一团黑烟。阳火 −5，翻一翻方笺末行，再取一次。');
      return;
    }
    const next = herbs.includes(name) ? herbs.filter(h => h!==name) : [...herbs,name];
    if (next.length > 3) { onNarrative('秤盘满了。点已拉开的药屉，把那味药放回。'); return; }
    setHerbs(next);
    soundManager.playMechanismClick();
    onNarrative(next.length===3 ? '三味已齐。按下铜秤，看看暗柜会不会打开。' : '还需取药 '+(3-next.length)+' 味。');
  }
  function weigh() {
    if (herbs.length===3 && ['朱砂','干姜','艾叶'].every(h=>herbs.includes(h))) finish();
    else { soundManager.playChime('locked'); onNarrative('秤杆没有平。哪一味药与方笺不符？点击药屉换一味试试。'); }
  }
  return <section className="relic-room pharmacy">
    <div className="cabinet">{drawers.map(h=><button key={h} disabled={solved} aria-pressed={herbs.includes(h)} onClick={()=>draw(h)}><span>{h}</span><i/></button>)}</div>
    <div className="remedy">
      <div className="old-slip"><b>百草堂 · 赠药笺</b><br/>朱砂定心，干姜温脉，艾叶辟邪。<br/>切忌误取曼陀罗。</div>
      <button className="balance" onClick={weigh} disabled={solved}>
        <svg viewBox="0 0 200 86" aria-hidden="true"><path fill="none" stroke="#d3a35d" strokeWidth="2" d="M100 76V4M22 14H178M42 14L10 60H74ZM158 14L126 60H190ZM72 78H128"/><path fill="#ad7939" d="M10 59Q42 85 74 59M126 59Q158 85 190 59M81 77L100 54L119 77Z"/></svg>
        {smoke>0 && <i key={smoke} className="black-smoke"/>}
        {solved?'暗柜已开 · 青铜法尺':'过秤 · '+ (herbs.join('、') || '空盘')}
      </button>
    </div>
  </section>;
}
