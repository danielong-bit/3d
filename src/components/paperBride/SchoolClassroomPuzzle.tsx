import React, { useState } from 'react';
import { soundManager } from '../../engine/soundManager';
import { RoomProps, useRelic } from './useRelic';

const notes = ['一、烛火照墙，有影有它。','二、游子还乡，只此一字。','三、林下有夕，一觉方醒。','一截红粉笔，木盒内刻着「从左至右」。'];
export function SchoolClassroomPuzzle({onNarrative}: RoomProps) {
  const {solved,finish,spirit} = useRelic('school_classroom',onNarrative,
    '点开四张课桌的抽屉，找齐纸条与红粉笔。按 Q 看清黑板。',
    '小梁：“先生，您怎么回家？” 沈先生：“我等下一阵雨停。” 讲台下，那柄【驱邪红纸伞】已撑开。');
  const [found,setFound] = useState<number[]>([]);
  const [word,setWord] = useState('');
  function open(i:number) {
    if (!found.includes(i)) setFound([...found,i]);
    soundManager.playMechanismClick();
    onNarrative(notes[i]);
  }
  function write(c:string) {
    if (solved || !spirit || found.length<4) return;
    const next=word+c;
    soundManager.playChime('paper');
    if (next.length<3) {setWord(next);return;}
    if (next==='光归梦') {setWord(next);finish();}
    else {setWord('');onNarrative('粉笔字渗进了黑板。重新翻阅抽屉里的三张纸条，按序填写。');}
  }
  return <section className="relic-room classroom">
    <div className="school-lamp"/>
    <div className="slate">
      <small>灵佛小学　·　民国廿四年　冬</small>
      {solved ? <p>雨再大，先生也等你回家。</p> : spirit ? <>
        <p className="red-chalk">灯下有【{word[0] || '　'}】　等你【{word[1] || '　'}】　莫入【{word[2] || '　'}】</p>
        {found.length===4 ? <div>{['家','梦','归','光','雨'].map(c=><button key={c} onClick={()=>write(c)}>{c}</button>)}<button onClick={()=>setWord('')}>擦去</button></div> : '翻开课桌，寻齐纸条与粉笔　'+found.length+'/4'}
      </> : <><p>三七廿一　　三八廿四　　三九……</p>启灵视 [Q] · 辨认擦去的字迹</>}
    </div>
    <div className="desk-row">{notes.map((note,i)=><button disabled={solved} key={i} aria-label={'课桌'+(i+1)} aria-pressed={found.includes(i)} onClick={()=>open(i)}>{found.includes(i) ? note : '课桌　'+'壹贰叁肆'[i]}</button>)}</div>
  </section>;
}
