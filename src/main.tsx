import {restorePictures,cssImage,picture} from './data/artBook';
import { createRoot } from 'react-dom/client';
import App from './App';
import { soundManager } from './engine/soundManager';
import './index.css';
import './cinema.css';

const files = import.meta.glob<string>(['./assets/*.png','!./assets/atlas.png','./assets/images/*.jpg','!./assets/images/lin*.jpg'], { eager:true, import:'default', query:'?url' });
const stage = document.getElementById('boot')!;
const art = Object.values(files).map(url => { const img=new Image(); img.src=url; return img });
let done=0;
const progress=()=>stage.style.setProperty('--load',String(++done/(art.length+1)));
async function boot(){
  await restorePictures();
  const style=document.documentElement.style;
  for (const key of ['bag','gear'])if(picture('ui/'+key))style.setProperty('--'+key,cssImage('ui/'+key));
  if(picture('ui/bronze_frame'))style.setProperty('--frame',cssImage('ui/bronze_frame')+' 24 / 12px stretch');
  else if(!('lingfoArt' in globalThis)){
    const frame=new Image();
    frame.onload=()=>document.documentElement.style.setProperty('--frame','url("./assets/ui/bronze_frame.png") 24 / 12px stretch');
    frame.src='./assets/ui/bronze_frame.png';
  }
  const ready=art.map(img=>img.decode().catch(()=>{}).then(progress));
  try { soundManager.prepareMusic() } catch { /* A silent session is playable. */ }
  progress();
  await Promise.all([Promise.all(ready), new Promise(resolve=>setTimeout(resolve,1350))]);
  window.addEventListener('pointerdown',soundManager.unlock,{once:true});
  window.addEventListener('keydown',soundManager.unlock,{once:true});
  createRoot(document.getElementById('root')!).render(<App/>);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{ stage.style.opacity='0'; setTimeout(()=>stage.remove(),650) }));
}
void boot();
