import {useEffect,useState,useRef} from 'react';
import type {TownEngine} from '../../engine/TownEngine';
import {ZONE_BY_ID} from '../../data/worldMap';
import {CORE_NPCS} from '../../data/npcs';
import {WARMTH_MEMORIES} from '../../data/warmthMemories';
import {SCENE_HOTSPOTS} from '../../data/questsAndGates';
import {ENDING_CATALOG} from '../../store/saveManager';
import {PUZZLE_META} from '../paperBride/PaperBrideModal';

const slots={
  sky_sunny:'360° 晴天天空球',
  sky_rain:'360° 雨天天空球',
  sky_spirit:'360° 灵视天空球',
  horizon_town:'360° 中远景古镇画卷',
  horizon_mountains:'360° 极远景远山画卷',
  player:'林小盏',
  cat:'黑猫',
  facade:'当前区域建筑切片',
  ground:'地面石板贴图',
  ui:'青铜暗木边框',
};
type Slot=keyof typeof slots;
const ENV_SLOTS=new Set<Slot>(['sky_sunny','sky_rain','sky_spirit','horizon_town','horizon_mountains']);
interface Props{engine:TownEngine|null}
function checkData(){
  const zones=Object.values(ZONE_BY_ID);
  const puzzles=Object.keys(PUZZLE_META);
  return [
    ['九区与大雄宝殿',zones.length===10&&zones.every(z=>z.has3DScene&&z.portals.every(p=>!p.targetZone||ZONE_BY_ID[p.targetZone]))],
    ['八个谜室 · 含三段仪式',puzzles.length===10&&puzzles.every(id=>SCENE_HOTSPOTS.some(h=>h.paperBridePuzzleId===id))],
    ['十则烟火志',WARMTH_MEMORIES.length===10&&WARMTH_MEMORIES.every(m=>SCENE_HOTSPOTS.some(h=>h.warmthMemoryId===m.id))],
    ['七位镇民 · 三态',CORE_NPCS.length===7&&CORE_NPCS.every(n=>n.stageNames.length===3&&n.stageArchives.length===3&&[0,1,2].every(k=>n.scripts[k as 0|1|2]?.lines?.length))],
    ['三结局登记',!!(ENDING_CATALOG.true_dawn&&ENDING_CATALOG.normal_burn&&ENDING_CATALOG.bad_bliss)]
  ] as const;
}
export function ReleasePanel({engine}:Props){
  const [checks,run]=useState<ReturnType<typeof checkData>>();
  const [info,update]=useState(engine?.getMetrics());
  useEffect(()=>{if(!checks)return;const t=setInterval(()=>update(engine?.getMetrics()),600);return()=>clearInterval(t)},[checks,engine]);
  return <div className="release">
    <button onClick={()=>run(checkData())}>发行自检</button>
    {checks&&<div role="status">{checks.map(([name,ok])=><p key={name} style={{color:ok?'#aedf94':'#ff7575'}}>{ok?'✓':'×'}　{name}</p>)}<p>{info?.fps} FPS　几何体 {info?.geometries}　纹理 {info?.textures}</p></div>}
    <details open><summary>360° 天空 / 远景 / 角色素材热替换</summary>
      {(Object.keys(slots) as Slot[]).map(key=><AssetSlot key={key} kind={key} engine={engine}/>)}
    </details>
  </div>
}
function AssetSlot({engine,kind}:Props&{kind:Slot}){
  const url=useRef('');
  const [scale,size]=useState(1),[dy,offset]=useState(0);
  const [name,setName]=useState('');
  const isEnv=ENV_SLOTS.has(kind);
  function apply(src:string,s=scale,y=dy){
    if(kind==='ui') document.documentElement.style.setProperty('--frame',src?'url("'+src+'") 24 / 12px stretch':'none');
    else engine?.previewAsset(kind,src,s,y);
  }
  function load(file?:File){
    if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type))return;
    const reader=new FileReader();
    reader.onload=()=>{url.current=String(reader.result);apply(url.current);setName(file.name)};
    reader.readAsDataURL(file);
  }
  return <div className="slot">
    <label onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();load(e.dataTransfer.files[0])}}>{slots[kind]}　{ name||'拖入 / 选择' }
    <input hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>load(e.target.files?.[0])}/></label>
    {!isEnv&&kind!=='ui'&&<div>缩放 <input type="range" min=".25" max="3" step=".05" value={scale} onChange={e=>{size(+e.target.value);apply(url.current,+e.target.value)}}/> {scale.toFixed(2)}</div>}
    {!isEnv&&kind!=='ground'&&kind!=='ui'&&<div>贴地 <input type="range" min="-2" max="2" step=".05" value={dy} onChange={e=>{offset(+e.target.value);apply(url.current,scale,+e.target.value)}}/> {dy.toFixed(2)}</div>}
    <button onClick={()=>{apply('',1,0);url.current='';size(1);offset(0);setName('')}}>还原</button>
  </div>
}
