import * as THREE from 'three';
import { ShopMesh, type Finishes } from './shopDetails';

type Point = [number,number,number];

// The intrados and both faces are solid geometry so the opening survives
// walking underneath, turning around, and being viewed in the reflection camera.
export function buildArch(scene:THREE.Scene,mats:Finishes):void {
  const stone=new ShopMesh(false,1.3), brick=new ShopMesh(false,.5), slate=new ShopMesh(false,.86);
  const spring=1.93, radius=2.05, rise=1.8, half=.52, width=3.29, crown=4.73;
  const count=21, step=Math.PI/count;
  const arc=(a:number,r:number,z:number):Point=>[-Math.cos(a)*(radius+r),spring+Math.sin(a)*(rise+r),z];
  let seed=731;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

  // Keep all brick courses horizontal across the triangular spandrels.
  function wall(a:Point,b:Point,c:Point,d:Point,tone:number) {
    brick.face(a,b,c,d,tone*.74,tone);
    let n=brick.uv.length-8;
    for(const [x,y] of [a,b,c,d]) {
      brick.uv[n++]=x*.5+.61; brick.uv[n++]=y*.5+.52;
    }
  }
  function band(a:number,b:number,r0:number,r1:number,z:number,k:number,tone:number){
    const l=arc(a,r0,z),r=arc(b,r0,z),u=arc(b,r1,k),v=arc(a,r1,k);
    if(z+k>0)stone.face(l,r,u,v,tone*.84,tone);
    else stone.face(r,l,v,u,tone*.84,tone);
  }
  for(let i=0;i<count;i++) {
    const a=i*step, b=(i+1)*step;
    const left=arc(a,.33,half),right=arc(b,.33,half);
    wall(left,right,[right[0],crown,half],[left[0],crown,half],.86);
    wall([right[0],right[1],-half],[left[0],left[1],-half],[left[0],crown,-half],[right[0],crown,-half],.94);

    // Recessed dark bedding seen between individual, slightly uneven wedge stones.
    for(const sign of [-1,1])band(a,b,.029,.36,sign*.504,sign*.504,.24);
    stone.face(arc(a,.029,.51),arc(a,.029,-.51),arc(b,.029,-.51),arc(b,.029,.51),.13);
    const key=i===Math.floor(count/2);
    const start=a+.0021,end=b-.0021;
    const inner=random()*.009, rim=.341+random()*.018+(key?.086:0);
    const depth=.546+random()*.023+(key?.052:0);
    const shade=(key?1.19:.74)+random()*.32;
    const chamfer=.017+.01*random();
    const edge=depth-chamfer;
    for(const sign of [-1,1]){
      band(start,end,inner,inner+chamfer,sign*edge,sign*depth,shade*1.28);
      band(start,end,inner+chamfer,rim-.015,sign*depth,sign*depth,shade);
      band(start,end,rim-.015,rim,sign*depth,sign*edge,shade*1.04);
    }
    stone.face(arc(start,inner,edge),arc(start,inner,-edge),arc(end,inner,-edge),arc(end,inner,edge),shade*.64);
    stone.face(arc(start,rim,edge),arc(end,rim,edge),arc(end,rim,-edge),arc(start,rim,-edge),shade*.55);
    stone.face(arc(start,inner,edge),arc(start,rim,edge),arc(start,rim,-edge),arc(start,inner,-edge),.24);
    stone.face(arc(end,rim,edge),arc(end,inner,edge),arc(end,inner,-edge),arc(end,rim,-edge),.22);
  }
  for(const s of [-1,1]){
    const x=s*(radius+width)/2;
    const wallLeft=s<0?-width:radius+.33,wallRight=s<0?-radius-.33:width;
    wall([wallLeft,spring,half],[wallRight,spring,half],[wallRight,crown,half],[wallLeft,crown,half],.86);
    wall([wallRight,spring,-half],[wallLeft,spring,-half],[wallLeft,crown,-half],[wallRight,crown,-half],.94);
    brick.face([width*s,spring,half*s],[width*s,spring,-half*s],[width*s,crown,-half*s],[width*s,crown,half*s],.68);
    // Stepped plinth, recessed courses, wrapped impost and chipped corner quoins.
    brick.box(x,1.045,0,width-radius,1.62,1.04,.87);
    stone.box(x,.083,0,1.53,.186,1.41,.58);
    stone.box(x,.194,0,1.472,.058,1.335,.98);
    stone.box(x,.265,0,1.372,.087,1.21,.69);
    for(let j=0;j<6;j++){
      const y=.309+.24*(j+.5);
      const w=.279+random()*.177;
      stone.box(s*(radius+w/2-.007),y,0,w,.226,1.089+random()*.012,.65+random()*.34);
      for(const f of [-1,1]){
        const h=.035+random()*.045;
        stone.box(s*(radius+.012),y,f*.544,.041,.21-h,.026,.71);
      }
    }
    stone.box(x,1.765,0,1.326,.057,1.116,.6);
    slate.box(x,1.807,0,1.378,.029,1.177,.7);
    stone.box(x,1.863,0,1.451,.094,1.262,1.15);
    stone.box(x,1.918,0,1.49,.039,1.31,.9);
  }

  slate.box(0,4.43,0,6.69,.067,1.13,.85);
  stone.box(0,4.55,0,6.82,.162,1.225,.88);
  stone.box(0,4.672,0,6.98,.089,1.36,.98);
  slate.box(0,4.756,0,7.12,.083,1.48,.84);
  for(let i=-20;i<=20;i++){
    const x=i*.172;
    slate.box(x,4.821+.104*Math.pow(i/20,6),0,.165,.082,1.59,.68+random()*.34);
  }
  const staging=new THREE.Scene();
  for(const [key,batch] of [['stone',stone],['brick',brick],['roof',slate]] as const){
    batch.commit(staging,mats[key],'gate.'+key);
  }
  for(const part of [...staging.children]){
    part.rotation.y=Math.PI/2;
    part.position.z=-4.25;
    scene.add(part);
  }
}
