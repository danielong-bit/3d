import * as THREE from 'three';
import { ShopMesh, tiledEave, type Finishes } from './shopDetails';

export function buildStreet(scene:THREE.Scene, mats:Finishes):void {
  const wood=new ShopMesh(true), stone=new ShopMesh(false,.5), brick=new ShopMesh(false,.5);
  const roof=new ShopMesh(), panes=new ShopMesh(), bronze=new ShopMesh();
  const batches={wood,stone,brick,roof,panes,bronze};
  let seed=134;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const board=(x:number,y:number,z:number,w:number,h:number,d:number,tone=1)=>wood.box(x,y,z,w,h,d,tone,true);

  function leaf(x:number,w:number,bottom:number,top:number,style:number,glow:number,upper=false) {
    const low=bottom+(top-bottom)*(upper?.09:.39), high=top-.112;
    const winHeight=high-low, mid=(high+low)*.5;
    const shade=.76+random()*.34;
    const outer=w*.5-.034;
    // Solid lower panelling surrounded by an inset frame and a rolled sill.
    if(!upper){
      const h=low-bottom;
      wood.box(x,bottom+h*.5,.013,w-.009,h,.05,.52);
      board(x,bottom+h*.50,.051,w-.195,h-.21,.026,.85*shade);
      for(const d of [-1,1]){
        board(x+d*(outer-.052),bottom+h*.5,.066,.018,h-.135,.023,1.22*shade);
        board(x,bottom+h*.5+d*(h*.5-.077),.066,w-.155,.023,.023,.96*shade);
      }
    }
    for(const d of [-1,1])board(x+outer*d,(top+bottom)/2,.05,.061,top-bottom,.091,shade);
    board(x,low-.014,.054,w-.036,.083,.115,shade*1.13);
    board(x,high+.04,.054,w-.036,.104,.1,shade);
    panes.face([x-w/2,low,-.009],[x+w/2,low,-.009],[x+w/2,high,-.009],[x-w/2,high,-.009],
      glow*.29,glow);
    // Thin mortised frames stand proud of the recessed paper and pick up red edge light.
    const r=outer-.037, n=style===2?5:4;
    for(let k=1;k<n;k++)board(x-r+2*r*k/n,mid,.041,.022,winHeight,.039,shade*.84);
    if(style===0){
      for(let j=1;j<7;j++)board(x,low+j*winHeight/7,.047,r*2,.02,.043,shade);
    } else {
      for(const d of [-1,1]){
        const y=mid+d*(winHeight/2-.145);
        board(x,y,.055,r*2,.024,.037,shade);
        board(x,y-.091*d,.047,r*2,.021,.038,shade);
        if(style===1){
          for(let k=0;k<n;k++)board(x-r+2*r*(k+.5)/n,y+.071*d,.036,.015,.139,.031,.77);
        }
      }
      if(style===2)board(x,mid,.055,r*2,.035,.039,.87);
    }
  }

  function bay(side:number, start:number, end:number, level:number, style:number, high:boolean) {
    const w=end-start, middle=(end+start)*.5;
    const setback=3.42+random()*.19;
    for(const batch of Object.values(batches))batch.place(side,middle,setback);
    const t=level, cap=high?level+2.14:level+.23;
    brick.box(0,cap*.5-.05,-1.94,w,cap+.1,3.69,.68);
    const ledge=.65+random()*.17;
    const count=Math.floor(w/.76);
    for(let j=0;j<count;j++){
      const x=-w/2+w*(j+.5)/count;
      stone.box(x,.088,ledge/2-.057,w/count-.009,.2,ledge+.18,.67+random()*.41);
      stone.box(x,.031,ledge+.126,w/count-.009,.094,.252,.61+random()*.42);
      stone.box(x,.194,ledge*.52-.033,w/count-.008,.041,ledge+.16,.92+random()*.28);
    }
    const plinth=.295;
    stone.box(0,.238,.049,w,.12,.455,.69);
    const leaves=2*Math.max(2,Math.floor(w/1.22));
    const width=(w-.376)/leaves;
    for(let i=0;i<leaves;i++){
      const x=(i-(leaves-1)*.5)*width;
      const central=i===leaves/2-1||i===leaves/2;
      const levelGlow=central?.003:style===1?.052:.009;
      leaf(x,width,plinth,t-.644,style,levelGlow*(.73+random()*.3));
      if(central) {
        const grip=x-Math.sign(x)*(width*.5-.072);
        bronze.box(grip,1.244,.117,.071,.099,.036,.77);
        bronze.box(grip,1.196,.142,.025,.115,.026,1.08);
      }
    }
    for(const d of [-1,1]){
      const x=(w*.5-.094)*d;
      wood.column(x,.132,.285,t-.07,.109,.93);
      stone.box(x,.368,.108,.271,.326,.315,.78);
      stone.box(x,.552,.109,.257,.061,.282,.9);
      for(let j=0;j<3;j++){
        wood.box(x,t-.52+j*.108,.227+j*.074,.215+.12*j,.113,.334+.165*j,.74+j*.075);
      }
      wood.brace(x,t-.859,.235,.528,.556,.04);
    }
    // Lintel, carved frieze and rafters beneath the projecting canopy.
    wood.box(0,t-.611,.042,w,.16,.27,.81);
    wood.box(0,t-.387,.034,w-.21,.318,.13,.53);
    board(0,t-.527,.176,w-.266,.027,.036,1.17);
    board(0,t-.255,.126,w,.047,.057,1.22);
    for(let i=0;i<leaves;i++){
      const cx=(i-(leaves-1)*.5)*width;
      board(cx,t-.395,.103,width-.08,.162,.027,.79);
      for(const d of [-1,1])board(cx+width*.324*d,t-.397,.127,.023,.154,.026,1.14);
    }
    tiledEave(roof,wood,w-.014,t,.895, !high);

    if(high){
      const b=t+.354;
      wood.box(0,b,.019,w,.19,.182,.79);
      const n=2*Math.floor(w/1.41);
      for(let i=0;i<n;i++){
        const win=(w-.32)/n;
        leaf((i-(n-1)*.5)*win,win,b+.067,cap-.31,(style+1)%3,
          style===0?.062+random()*.023:.007,true);
      }
      for(const d of [-1,1])wood.box(d*(w*.5-.09),b+.774,.087,.179,1.6,.223,.96);
      wood.box(0,cap-.231,.075,w,.19,.26,.74);
      tiledEave(roof,wood,w+.042,cap,.69,true);
      // Narrow firebreak parapet visible between roofs of different heights.
      const edge=side*(w/2-.10);
      for(let k=0;k<3;k++){
        const h=cap+.43+k*.36;
        brick.box(edge,(h+level)/2,-.53-k*1.14,.24,h-level,1.16,.84);
        roof.box(edge,h,-.53-k*1.14,.324,.108,1.22,.92);
      }
    }
  }

  for(const side of [-1,1]){
    const stagger=side===1?.23:-.10;
    bay(side,-3.70,3.0,3.398,1,side===1);
    bay(side,-8.28+stagger,-4.8,3.402,0,side===-1);
    bay(side,-11.92+stagger,-8.28+stagger,3.33,2,side===1);
    bay(side,-15.53,-11.92+stagger,3.52,1,true);
    for(const at of [-2.98,-6.2,-9.8,-13.4]){
      for(const batch of Object.values(batches))batch.place(side,at,3.42);
      wood.box(0,3.164,.447,.081,.088,1.427,1.03);
      wood.brace(0,2.796,-.047,.773,.325,.038);
      bronze.box(0,3.116,1.09,.056,.064,.067,.58);
    }
  }
  for(const [name,mat] of Object.entries(mats)) {
    if(name==='wood'||name==='stone'||name==='brick'||name==='roof')batches[name].commit(scene,mat,name);
  }
  const glass=new THREE.MeshStandardMaterial({color:0x291a18,roughness:.51});
  const metal=new THREE.MeshStandardMaterial({color:0x97704b,roughness:.42,metalness:.62});
  panes.commit(scene,glass,'windows'); bronze.commit(scene,metal,'bronze');
  const windows=scene.getObjectByName('Anle.Street.windows') as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;
  // Let the same vertex tint attenuate backlight and diffuse paper.
  windows.material.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vec3(.78,.26,.081);');
  };
  glass.dispose();metal.dispose();
}
