import {picture} from '../../data/artBook';
import {useEffect} from 'react';
import {useGameStore} from '../../store/gameStore';
import {Rain} from './TitleScreen';
import arch from '../../assets/images/title_lingfo_archway_rain_1797410828536.jpg';
export function PrologueSequence(){
  const {dispatch}=useGameStore();
  const finish=()=>dispatch({type:'FINISH_PROLOGUE'});
  useEffect(()=>{
    const timer=setTimeout(finish,18500);
    const key=(e:KeyboardEvent)=>{if(!e.repeat && ['Escape','Space','Enter'].includes(e.code)){e.preventDefault();finish()}};
    window.addEventListener('keydown',key);
    return()=>{clearTimeout(timer);window.removeEventListener('keydown',key)}
  },[]);
  return <section className="night opening">
    <div className="push"><img src={picture('ui/intro',arch)} alt="入镇牌坊"/><Rain/></div>
    {['我叫林小盏。失业第十七天，我刷到了一条视频。','“安乐镇，有求必应。”　我抱着猫，赶上了末班车。','跨过牌坊，手机上的时间停在了零点。'].map((line,i)=><p key={line} style={{animationDelay:(i*5.75+.4)+'s'}}>{line}</p>)}
    <button onClick={finish}>跳过　Esc</button>
  </section>
}
