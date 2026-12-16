import * as THREE from 'three';
import type {ZoneSceneResult} from '../scenes/types';
import {createContactShadowTexture} from './proceduralTextures';

// Keep ground contact and rain visible with hardware shadow maps disabled.
export function rainSurface(zone:ZoneSceneResult,id:string,root:THREE.Group){
  let seed=id.charCodeAt(5)+1;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const pier=id==='zone_7_pier', wild=id==='zone_8_graveyard';
  const ground=zone.getGroundHeight;
  const positions:number[]=[],colors:number[]=[];
  const color=new THREE.Color();
  const tuft=(x:number,z:number,h:number)=>{
    for(let blade=0;blade<16;blade++){
      const x0=x+rnd()*.28,y=ground(x0,z)-.046;
      const dx=(rnd()-.5)*h, dy=h*(.25+rnd()*.8);
      positions.push(x0,y,z,x0+.022+rnd()*.021,y,z+.01,x0+dx,y+dy,z+rnd()*.17);
      color.setHex([0x50513a,0x8d8051,0x2c402d,0x687049][blade%4]);
      for(const n of [.28,.35,1])colors.push(color.r*n,color.g*n,color.b*n);
    }
  };
  for(let i=0;i<(wild?380:125);i++){
    const x=rnd()*28-14;
    if(Math.abs(x)<(wild?1.2:3.8))continue;
    const z=wild?(rnd()-.65)*12:pier?-1.92+rnd()*.51:zone.bounds.minZ-.15+rnd()*.46;
    if(pier&&x>-6.1&&x<8.25)continue;
    tuft(x,z,.19+rnd()*(wild?.74:.28));
  }
  for(let i=0;i<60;i++)tuft(rnd()*26-13,zone.bounds.maxZ+1.1+rnd()*.6,rnd()*.63);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  root.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({side:THREE.DoubleSide,vertexColors:true,roughness:1})));

  const shadows=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
    map:createContactShadowTexture(),opacity:.9,depthWrite:false,transparent:true
  }),160);
  const dummy=new THREE.Object3D();dummy.rotation.x=-Math.PI/2;
  shadows.count=0;
  zone.group.updateMatrixWorld(true);
  const box=new THREE.Box3(),size=new THREE.Vector3(),center=new THREE.Vector3();
  zone.group.traverse(o=>{
    if(!(o instanceof THREE.Mesh)||!o.visible||o instanceof THREE.InstancedMesh||shadows.count>=160)return;
    const geo=o.geometry;
    if(!geo.boundingBox)geo.computeBoundingBox();
    box.copy(geo.boundingBox!).applyMatrix4(o.matrixWorld);box.getSize(size);box.getCenter(center);
    if(size.x>17||size.y<.28||size.z<.08||center.z>zone.bounds.maxZ+.5||center.z<zone.bounds.minZ-5)return;
    const y=ground(center.x,center.z);
    if(box.min.y>y+.33||box.max.y<y+.05)return;
    dummy.position.set(center.x,y+.014,center.z+.07);
    dummy.scale.set(size.x*1.58+.78,size.z*1.62+.68,1);dummy.updateMatrix();
    shadows.setMatrixAt(shadows.count++,dummy.matrix);
  });
  root.add(shadows);
  const rings=new THREE.InstancedMesh(new THREE.RingGeometry(.93,1,20),
    new THREE.MeshBasicMaterial({transparent:true,color:0xaccbe2,opacity:.35,depthWrite:false,blending:THREE.AdditiveBlending}),94);
  rings.frustumCulled=false;root.add(rings);
  const marks=Array.from({length:94},()=>({x:0,z:0,t:-1}));
  return (time:number,rain:boolean)=>{
    rings.visible=rain;
    if(!rain)return;
    for(let i=0;i<marks.length;i++){
      const mark=marks[i],clock=time*(1.28+.07*(i%6))+i*.756;
      const phase=clock%1;
      if(mark.t!==Math.floor(clock)){
        mark.x=26*rnd()-13;mark.z=zone.bounds.minZ+rnd()*(zone.bounds.maxZ-zone.bounds.minZ+1);
        mark.t=Math.floor(clock);
      }
      dummy.position.set(mark.x,ground(mark.x,mark.z)+.021,mark.z);
      dummy.scale.setScalar(.018+phase*.155);dummy.updateMatrix();rings.setMatrixAt(i,dummy.matrix);
      rings.setColorAt(i,color.setScalar(1-phase));
    }
    rings.instanceMatrix.needsUpdate=true;rings.instanceColor!.needsUpdate=true;
  }
}
