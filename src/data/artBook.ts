import {CONSUMABLE_LIST,EQUIPMENT_LIST} from './itemsAndEquipment';
import {ITEM_CATALOG} from './questsAndGates';
import {CORE_NPCS} from './npcs';
import {WORLD_ZONES,MAHAVIRA_HALL_ZONE} from './worldMap';
import {ASSET_REGISTRY as art} from './assetRegistry';
import street from '../assets/street.png';
import portrait from '../assets/lin.png';
import arch from '../assets/images/title_lingfo_archway_rain_1797410828536.jpg';
import {itemDrawing} from './itemDrawing';

type Entry={key:string,label:string,category:string,defaultImage?:string};
export const artBook:Entry[]=[];
const add=(category:string,label:string,key:string,defaultImage?:string)=>artBook.push({category,label,key,defaultImage});
for(const [tab,items] of [['消耗品',CONSUMABLE_LIST],['任务道具',Object.values(ITEM_CATALOG)],['装备',EQUIPMENT_LIST]] as const){
  for(const item of items)add(tab,item.name,'items/'+item.id,itemDrawing(item.id))
}
const architecture={
  archway_main:'入镇牌坊',street_baicaotang:'百草堂',street_noodle_shop:'赵记茶面',lin_house_main:'林宅',canal_paper_shop:'纸扎铺',school_main_building:'古镇学校',mystery_house_main:'神秘老宅',pier_ticket_booth:'渡口售票亭',graveyard_charnel_house:'义庄',temple_grand_hall:'古寺',ground_cobble:'石板地面',ground_cobble_normal:'石板法线'
};
for(const [id,name] of Object.entries(architecture))add('建筑地面',name,'diorama/'+id);
for(const [id,name] of Object.entries({alley_normal_wall:'小巷暗墙',lin_house_altar:'林家供桌',paper_shop_dual:'纸扎铺',mystery_house_monk:'老宅佛匣',graveyard_lanterns:'引灯阵',temple_censer:'香炉',temple_well:'古井',apothecary:'药柜',school_classroom:'教室',pier_boat:'渡船'}))add('解谜叠图',name,'paper_bride/'+id);
add('界面','标题背景','ui/title_backdrop','/assets/aistudio/image_b3c7bd45.png');
add('界面','开场牌坊','ui/intro',arch);
add('界面','标题闪帧','ui/ghost',art.bossForm(3).generatedUrl);
add('界面','青铜边框','ui/bronze_frame');
add('界面','行囊底纹','ui/bag');
add('界面','装备底纹','ui/gear');
add('界面','状态栏头像','ui/avatar',portrait);
add('行走','林小盏 · 三向十二帧','sprites/lin_walk','/assets/aistudio/image_88b438d7.png');
add('行走','黑猫 · 单帧','sprites/black_cat');
const entry=(tab:string,label:string,e:ReturnType<typeof art.linFullBody>)=>add(tab,label,assetKey(e.externalUrl),e.generatedUrl);
entry('角色','林小盏 · 全身',art.linFullBody());entry('角色','玄猫',art.blackCatPortrait());
(['neutral','alert','shocked','sad','determined'] as const).forEach((id,i)=>entry('角色','林小盏 · '+['平静','警觉','震惊','悲悯','坚定'][i],art.linPortrait(id)));
for(const npc of CORE_NPCS)for(const stage of [0,1,2] as const)entry('角色',npc.name+' · '+npc.stageNames[stage],art.npcPortrait(npc.id,stage));
for(const z of [...WORLD_ZONES,MAHAVIRA_HALL_ZONE])for(const m of ['surface','spirit'] as const)entry('区域图鉴',z.shortName+(m==='surface'?' · 表':' · 里'),art.scenePreview(z.id,m));
for(const i of [0,1,2,3] as const)entry('终局','千手肉佛 · '+i,art.bossForm(i));
(['true_dawn','normal_burn','bad_bliss'] as const).forEach((id,i)=>entry('终局',['明灯破梦','燃尽旧梦','长留极乐'][i],art.endingArt(id)));

export function assetKey(url:string){return url.replace(/^\.\/assets\//,'').replace(/\.png$/,'')}
export type Pictures=Record<string,string>;
export let pictures:Pictures={};
export function picture(key:string,fallback=''){return pictures[key]||fallback}
export function cssImage(key:string){return pictures[key]?'url("'+pictures[key]+'")':'none'}
export function bundle(data:Pictures){
  return {format:'lingfo-art-1',assets:artBook.map(({key,label,category})=>({key,label,category,image:data[key]||null}))};
}
export async function readImage(value:unknown){
  if(typeof value!=='string'||!/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(value))throw Error('仅接受 PNG、JPEG 或 WebP');
  const img=new Image(); img.src=value;await img.decode();
  if(img.width>8192||img.height>8192||img.width*img.height>18000000)throw Error('单张图片过大，请缩小到 1800 万像素以内');
  return value
}
export async function parseBundle(value:unknown){
  const file=value as ReturnType<typeof bundle>;
  if(file?.format!=='lingfo-art-1'||!Array.isArray(file.assets))throw Error('请选择安乐镇素材包');
  const result:Pictures={};
  for(const row of file.assets){
    if(row.image&&artBook.some(a=>a.key===row.key))result[row.key]=await readImage(row.image)
  }
  return result;
}
const recordKey='gallery:'+location.pathname;
async function store(data?:Pictures):Promise<Pictures>{
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('LingfoArt',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('packs');
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
  try{
    return await new Promise<Pictures>((resolve,reject)=>{
      const tx=db.transaction('packs',data?'readwrite':'readonly'),table=tx.objectStore('packs');
      const req=data?table.put(data,recordKey):table.get(recordKey);
      tx.oncomplete=()=>resolve(data??req.result??{});tx.onabort=()=>reject(tx.error);
    })
  }finally{db.close()}
}
export async function restorePictures(){
  try{pictures=await store()}catch{pictures={}}
}
export async function savePictures(data:Pictures){
  await store(data);location.reload();
}
