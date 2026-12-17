import * as THREE from 'three';
import {picture,assetKey} from '../data/artBook';
import {rainSurface} from './rainSurface';
import {ridge,mistTexture} from './riverMist';
import {buildPerimeterEnclosure} from './dioramaEnclosure.utils';
import type { ZoneId } from '../data/worldMap';
import type { ZoneSceneResult } from '../scenes/types';

type Facade = [string, string, number, number, number, number, number];
const buildings: Partial<Record<ZoneId, Facade[]>> = {
  zone_9_archway: [['archway_main', '安乐镇', 0, -2.47, 9.7, 6.6, 0]],
  zone_1_street: [['street_baicaotang', '百草堂', -7.6, -3.52, 6.7, 5.6, .15],
    ['street_noodle_shop', '趙記茶麵', -1.3, -3.52, 5.8, 5.1, .15]],
  zone_3_school: [['school_main_building', '靈佛小學', 1.5, -3.52, 15.8, 7, 0]],
  zone_4_mystery_house: [['mystery_house_main', '沈 宅', -1.5, -3.19, 10, 8, .57]],
  zone_5_lin_house: [['lin_house_main', '林 府', 0, -3.55, 9.7, 6.8, .57]],
  zone_6_paper_shop: [['canal_paper_shop', '孫記紙紮', 6.8, -3.4, 6.9, 5.8, 0]],
  zone_7_pier: [['pier_ticket_booth', '靈佛渡', -4.6, -1.66, 3.7, 3.4, 0]],
  zone_8_graveyard: [['graveyard_charnel_house', '義 莊', 8.6, -5.3, 6.6, 4.6, 0]],
  zone_2_temple: [['temple_grand_hall', '大雄寶殿', 0, -4.94, 10.8, 7.8, .85]],
};

export function buildDiorama(zone:ZoneSceneResult,id:ZoneId) {
  const root=new THREE.Group();
  const textures=new Set<THREE.Texture>();
  const keep=<T extends THREE.Texture>(t:T)=>{textures.add(t);return t};
  let dead=false;
  const loader=new THREE.TextureLoader();
  const fetchTexture=(url:string,accept:(tex:THREE.Texture)=>void)=>{
    if(url.startsWith(base))url=picture(assetKey(url),url);
    if(url.startsWith(base)&&'lingfoArt' in globalThis)return;
    loader.load(url,texture=>{
      if(dead){texture.dispose();return}
      texture.colorSpace=THREE.SRGBColorSpace;texture.magFilter=THREE.NearestFilter;
      accept(keep(texture));
    },undefined,()=>{/* The hand-drawn canvas remains active when an optional PNG is absent. */});
  };
  function layer<T extends THREE.Material>(mat:T,w:number,h:number,x:number,z:number,y=0){
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
    mesh.position.set(x,y+h/2,z);root.add(mesh);return mesh;
  }
  const base=import.meta.env.BASE_URL+'assets/diorama/';
  const seed=Number(id.split('_')[1])||1;
  const enclosure=buildPerimeterEnclosure(zone,id,seed);
  root.add(enclosure.group);
  const far=layer(new THREE.MeshBasicMaterial({map:keep(ridge(true,seed)),fog:false,toneMapped:false}),144,24,0,-24,-3.2);
  const near=layer(new THREE.MeshBasicMaterial({map:keep(ridge(false,seed)),fog:false,toneMapped:false,transparent:true,alphaTest:.06}),118,18,0,-16.5,-2.5);
  const bank=keep(mistTexture());
  const mist=[-11.5,-6.2].map((z,i)=>layer(new THREE.MeshBasicMaterial({map:bank,transparent:true,depthWrite:false,fog:false,opacity:.32}),96,6.4-i,0,z,-1.0));
  const entries=(buildings[id]??[]).map(([name,,x,z,w,h,y])=>{
    const mat=new THREE.MeshStandardMaterial({alphaTest:.5,transparent:true,roughness:.83,emissive:0x111016});
    const mesh=layer(mat,w,h,x,z,y);
    mesh.castShadow=mesh.receiveShadow=true;
    // Keep physical buildings in view unless an art pack explicitly supplies a replacement.
    mesh.visible=false;
    const entry={mesh,mat,y,h,x,original:null as THREE.Texture|null};
    fetchTexture(base+name+'.png',tex=>{entry.original=tex;if(!temps.facade||entry!==entries[0]){mesh.visible=true;mat.map=tex;mat.needsUpdate=true}});
    return entry;
  });
  const ground=zone.wetMaterials[0];
  if(ground&&id!=='zone_8_graveyard') {
    const repeat=new THREE.Vector2(8,3);
    for(const tex of [ground.map,ground.bumpMap,ground.roughnessMap])if(tex)tex.repeat.copy(repeat);
    ground.bumpScale=.035;
    const tile=(tex:THREE.Texture)=>{tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.copy(repeat)};
    fetchTexture(base+'ground_cobble.png',tex=>{tile(tex);originalGround=tex;ground.map=tex;ground.emissiveMap=null;ground.emissive.setHex(0);ground.needsUpdate=true});
    fetchTexture(base+'ground_cobble_normal.png',tex=>{tile(tex);tex.colorSpace=THREE.NoColorSpace;ground.normalMap=tex;ground.needsUpdate=true});
  }
  const posts:THREE.Group[]=[];
  zone.group.traverse(o=>{if(o.userData.occluder)posts.push(o as THREE.Group)});
  for(const post of posts){
    post.position.z=Math.min(4.2,post.position.z);
    post.scale.x=.82; post.scale.z=.82;
  }
  const flower=new THREE.Group();root.add(flower);
  if(id==='zone_7_pier'){
    const material=new THREE.MeshBasicMaterial({color:0xffae67});
    const geo=new THREE.SphereGeometry(1,8,6);
    for(let i=0;i<8;i++){
      const petal=new THREE.Mesh(geo,material);
      const a=i*Math.PI/4;petal.scale.set(.09,.14,.05);
      petal.position.set(Math.cos(a)*.13,0,Math.sin(a)*.13);petal.rotation.set(0,-a,-.58);flower.add(petal);
    }
    flower.add(new THREE.PointLight(0xffaa45,1.3,2.5));
  }
  const drips=rainSurface(zone,id,root);
  zone.group.add(root);
  let originalGround=ground?.map;

  const versions={facade:0,ground:0};
  const temps:Partial<Record<'facade'|'ground',THREE.Texture>>={};
  return {
    preview(kind:'facade'|'ground',url:string,scale:number,dy:number){
      const item=entries[0];if(!item)return;
      const ver=++versions[kind];
      const apply=(t:THREE.Texture|null)=>{
        if(kind==='facade'){
          item.mesh.scale.setScalar(scale);item.mesh.position.y=item.y+dy+item.h*scale/2;
          item.mesh.visible=!!t; if(t){item.mat.map=t;item.mat.needsUpdate=true;}
        }else if(ground){
          if(t&&url){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(14/scale,5/scale)}
          ground.map=t;if(ground.emissiveMap)ground.emissiveMap=t;ground.needsUpdate=true;
        }
      };
      const old=temps[kind];
      if(!url){apply(kind==='ground'?originalGround:item.original);if(old){textures.delete(old);old.dispose();delete temps[kind]}return}
      fetchTexture(url,t=>{
        if(ver!==versions[kind]){textures.delete(t);t.dispose();return}
        if(old){textures.delete(old);old.dispose()}
        temps[kind]=t;apply(t);
      });
    },
    update(dt:number,time:number,player:THREE.Vector3,camera:THREE.Camera,lotus:boolean,cat:THREE.Vector3,rain:boolean,spirit:boolean){
      drips(time,rain);
      enclosure.update(time,rain,spirit);
      far.material.color.setHex(spirit?0x842b36:rain?0xbdd6f4:0xfff1dc);
      near.material.color.setHex(spirit?0x973444:0xffffff);
      mist.forEach((strip,i)=>{
        strip.position.x=4*Math.sin(time*.084+i*3);
        strip.material.color.setHex(spirit?0xb54030:0xa0bcd3);
        strip.material.opacity=(rain?.57:.29)+.08*Math.cos(time*.27+i);
      });
      for(const post of posts){
        const p=post.position, v=camera.position;
        const blocks=(a:THREE.Vector3)=>{
          const t=(p.z-a.z)/(v.z-a.z);
          return t>=0&&Math.abs(p.x-THREE.MathUtils.lerp(a.x,v.x,t))<.88;
        };
        const hide=blocks(player)||blocks(cat);
        post.children.forEach(o=>{
          const m=(o as THREE.Mesh<THREE.BufferGeometry,THREE.Material>).material;
          m.opacity=THREE.MathUtils.damp(m.opacity,hide?.16:1,12,dt);
        });
      }
      flower.visible=lotus;
      flower.position.set(-.65+.3*Math.sin(time*.4),-.27+.035*Math.sin(time*1.5),-4.4);
    },
    dispose(){dead=true;enclosure.dispose();textures.forEach(t=>t.dispose());textures.clear()},
  };
}
