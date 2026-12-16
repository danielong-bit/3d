import React, { useState } from 'react';
import { soundManager } from '../../engine/soundManager';
import { RoomProps, useRelic } from './useRelic';

const wheels = [['廿二','廿三','廿四','廿五'],['春','夏','秋','冬'],['西岸','东岸','县城']];
export function PierBoatPuzzle({onNarrative}: RoomProps) {
  const {solved,finish,spirit} = useRelic('pier_boat',onNarrative,
    '转动三枚木戳，补好旧票，再把那封家书送过河。',
    '老蒋摘下【黑猫引灵铃】。莲灯驶向东岸，从此渡口的雾里多了一点暖光。');
  const [values,setValues] = useState([0,0,0]);
  const [step,setStep]=useState(0);
  function stamp() {
    if (solved) return;
    if (!step && values.join('') !== '231') {
      soundManager.playChime('locked');onNarrative('印泥一沾纸就褪了。信封上有来信的年月，收信人在东岸。');return;
    }
    if (step===2) {finish();return;}
    soundManager.playChime('paper');
    setStep(step+1);
    onNarrative(step ? '莲灯里安放着那封家书。点亮它，让水流捎它回家。' : '票根合上了。把未寄出的家书折成莲灯。');
  }
  return <section className="relic-room river">
    <div className="ticket old-slip">
      <b>灵佛渡　单程客票</b>
      <p>民国 {solved?'廿四':wheels[0][values[0]]} 年　{solved?'冬':wheels[1][values[1]]}　　灵佛渡 → {solved?'东岸':wheels[2][values[2]]}</p>
      <small>信封背书　廿四年冬　东岸家中亲启</small>
      {(step>0 || solved) && <em>验讫</em>}
    </div>
    {!solved && !step && <div className="stamps">{wheels.map((w,i)=><button key={i} onClick={()=>{
      setValues(values.map((v,j)=>j===i?(v+1)%w.length:v));
      soundManager.playMechanismClick();
    }}>{['年份','时令','航线'][i]}　{w[values[i]]} ↻</button>)}</div>}
    {solved ? <p>{spirit?'老蒋笑了。那张脸上的阴影，终于散了。':'水面上只剩一盏灯。按 Q 凝望船头。'}</p> : <button className="stamp-action" onClick={stamp}>{['补盖船戳','折家书入莲灯','放灯入河'][step]}</button>}
    {(solved || step===2) && <svg className={solved?'lotus floating':'lotus'} viewBox="0 0 120 65" aria-hidden="true">
      <path fill="#f1b289" d="M60 57Q18 60 6 26Q40 26 60 57Q80 26 114 26Q102 60 60 57"/>
      <path fill="#fde6b9" d="M60 57Q27 54 28 15Q55 24 60 57Q65 24 92 15Q93 54 60 57"/>
      <path fill="#fff9cb" d="M60 57Q38 34 60 4Q82 34 60 57"/>
    </svg>}
  </section>;
}
