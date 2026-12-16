import {useState,useEffect,useRef} from 'react';
import {useGameStore} from '../../store/gameStore';
import {SCENE_HOTSPOTS,evaluateHotspotGate,ITEM_CATALOG} from '../../data/questsAndGates';
import {EQUIPMENT_CATALOG} from '../../data/itemsAndEquipment';
import {NPC_BY_ID} from '../../data/npcs';

export function ToastManager(){
  const {state}=useGameStore();
  const last=useRef(state);
  const [queue,setQueue]=useState<string[]>([]);
  const add=(...messages:string[])=>setQueue(old=>[...new Set([...old,...messages])].slice(-10));
  useEffect(()=>{
    const old=last.current;
    const messages:string[]=[];
    if(state.toast&&state.toast!==old.toast)messages.push(state.toast);
    for(const id of state.inventoryIds)if(!old.inventoryIds.includes(id)&&ITEM_CATALOG[id]&&!state.toast?.includes(ITEM_CATALOG[id].name))messages.push('获得　'+ITEM_CATALOG[id].name);
    for(const id of state.ownedEquipmentIds)if(!old.ownedEquipmentIds.includes(id)&&EQUIPMENT_CATALOG[id]&&!state.toast?.includes(EQUIPMENT_CATALOG[id].name))messages.push('获得　'+EQUIPMENT_CATALOG[id].name);
    if(state.collectedWarmthIds.length>old.collectedWarmthIds.length)messages.push('灵佛烟火志　'+state.collectedWarmthIds.length+'/10');
    for(const [id,stages] of Object.entries(state.seenNpcStages)){
      if(stages.length>(old.seenNpcStages[id]?.length??0)&&NPC_BY_ID[id])messages.push('图鉴已更新　'+NPC_BY_ID[id].name);
    }
    for(const h of SCENE_HOTSPOTS)if(h.paperBridePuzzleId && evaluateHotspotGate(h,old)==='SURFACE_LOCKED' && evaluateHotspotGate(h,state)==='UNLOCKED_INTERACTIVE')messages.push(h.label+'　已可探查');
    if(messages.length)add(...messages);
    last.current=state;
  },[state]);
  useEffect(()=>{
    if(last.current.toast)add(last.current.toast);
    const saved=(e:Event)=>add((e as CustomEvent).detail?'已自动存档':'未能保存，请检查存储权限');
    window.addEventListener('lingfo:saved',saved);
    return()=>window.removeEventListener('lingfo:saved',saved);
  },[]);
  const first=queue[0];
  useEffect(()=>{
    if(!first)return;
    const timer=setTimeout(()=>setQueue(q=>q.slice(1)),2800);
    return()=>clearTimeout(timer)
  },[first]);
  return first?<aside key={first} role="status" className="notice">✦　{first}</aside>:null
}
