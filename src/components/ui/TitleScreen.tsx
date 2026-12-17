import {picture} from '../../data/artBook';
import {ArtStudio} from './ArtStudio';
import {useEffect,useState,useMemo} from 'react';
import {Volume2, VolumeX, Eye, EyeOff} from 'lucide-react';
import {useGameStore} from '../../store/gameStore';
import {loadProgressSave,formatSaveTimestamp} from '../../store/saveManager';
import {soundManager as sound} from '../../engine/soundManager';
import {LIN_KEY_ART_URL} from '../../engine/chromaKey.utils';
import apparition from '../../assets/images/boss_thousand_arm_buddha_1797410828676.jpg';

export function Rain(){
  return <div className="drizzle" aria-hidden>{Array.from({length:120},(_,i)=><i key={i} style={{left:(i*31.73%101)+'%',animationDelay:-i*.073+'s',animationDuration:(.55+i%10*.04)+'s'}}/>)}</div>
}

export function TitleScreen(){
  const {state,dispatch,openOverlay}=useGameStore();
  const [backdrop,setBackdrop]=useState(picture('ui/title_backdrop',LIN_KEY_ART_URL));
  useEffect(()=>{
    if(picture('ui/title_backdrop')||'lingfoArt' in globalThis)return;
    const img=new Image();
    img.onload=()=>setBackdrop(img.src);
    img.src='./assets/ui/title_backdrop.png';
    return()=>{img.onload=null}
  },[]);
  const saved=useMemo(loadProgressSave,[]);
  const [flashes,setFlashes]=useState(()=>{try{return (localStorage.getItem('lingfo.flash')??String(!matchMedia('(prefers-reduced-motion: reduce)').matches))==='true'}catch{return false}});
  const [ghost,reveal]=useState(false);
  const [ask,confirm]=useState(false);
  const [cut,power]=useState(false);
  const [choice,select]=useState(saved?1:0);
  const [studio,setStudio]=useState(false);
  const blocked=studio||!!state.activeOverlay||ask||cut;
  useEffect(()=>{
    sound.scoreLevel(1);sound.setRainAmbience(true);
    return ()=>sound.scoreLevel(.2)
  },[]);
  useEffect(()=>{
    if(blocked||!flashes)return;
    let on:number, off:number;
    function schedule(){
      on=window.setTimeout(()=>{
        if(!document.hidden){ reveal(true);sound.buzz();off=window.setTimeout(()=>reveal(false),125) }
        schedule()
      },6000+Math.random()*4000)
    }
    schedule();return ()=>{ clearTimeout(on);clearTimeout(off);reveal(false) }
  },[flashes,blocked]);
  function start(resume=false){
    if(cut)return;
    confirm(false);power(true);sound.playMechanismClick();sound.scoreLevel(0);sound.setRainAmbience(false);
    setTimeout(()=>sound.playTempleBell(true),165);
    setTimeout(()=>{sound.setRainAmbience(true);dispatch({type:resume?'CONTINUE_SAVED_GAME':'START_NEW_GAME'})},1100)
  }
  function choose(i:number){
    if(blocked)return;
    if(i===0) saved?confirm(true):start();
    if(i===1&&saved) start(true);
    if(i===2) {sound.playPaperRustle();openOverlay({type:'codex',initialTab:'endings'})}
  }
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.repeat||state.activeOverlay||cut)return;
      if(ask){if(e.code==='Escape')confirm(false);return}
      if(studio)return;
      if(e.code==='F8'){e.preventDefault();setStudio(true);return}
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault();const d=e.key==='ArrowDown'?1:2;let i=(choice+d)%3;
        if(i===1&&!saved)i=(i+d)%3;select(i);document.getElementById('menu'+i)?.focus()
      }else if(e.code==='Enter'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();choose(choice)}
    };
    window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)
  });
  return <section className={'night '+(ghost?'haunted':'')} aria-label="明灯传·极乐之梦">
    <img className="quay" src={backdrop} alt="灵佛镇雨夜"/><Rain/>
    {ghost&&<img className="apparition" alt="" src={picture('ui/ghost',apparition)}/>}
    <div className="ink"/>
    <div className="title-tools">
      <button disabled={blocked} onClick={()=>setStudio(true)}>素材册　F8</button>
      <button onClick={()=>{setFlashes(!flashes);try{localStorage.setItem('lingfo.flash',String(!flashes))}catch{}}} title="切换标题惊悚闪帧" aria-pressed={flashes}>{flashes?<Eye/>:<EyeOff/>}闪帧{flashes?'开':'关'}</button>
      <button onClick={()=>dispatch({type:'TOGGLE_MUTE'})} aria-label="切换声音">{state.isMuted?<VolumeX/>:<Volume2/>}</button>
    </div>
    <div className="frontispiece">
      <header><span className="seal">灵<br/>佛</span><h1>明灯传</h1><b>极乐之梦</b></header>
      <nav>{['开始游戏','继续游戏','灵佛图鉴'].map((name,i)=><button key={name} id={'menu'+i} disabled={blocked||(!saved&&i===1)} onMouseEnter={()=>select(i)} onFocus={()=>select(i)} onClick={()=>choose(i)} className={choice===i?'chosen':''}>{name}{i===1&&saved&&<small>第 {saved.currentAct} 幕　{formatSaveTimestamp(saved.savedAt)}</small>}</button>)}</nav>
    </div>
    <div className="archive-count">烟火志　{state.globalMeta.collectedWarmthIds.length} / 10　　 结局　{state.globalMeta.unlockedEndings.length} / 3</div>
    {studio&&<ArtStudio close={()=>setStudio(false)}/>}
    {ask&&<div className="cinema-dialog"><div className="bronze-panel"><p>重新入镇将覆盖当前进度，已收录的图鉴会保留。</p><button autoFocus onClick={()=>confirm(false)}>取消</button><button onClick={()=>start()}>重新入镇</button></div></div>}
    {cut&&<div className="blackout"/>}
  </section>
}
