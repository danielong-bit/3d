import * as THREE from 'three';
import { Vector3 as V } from 'three';

// Batch static details in local space. Each roof, tree or set of carvings
// has a single geometry, no extra textures and no per-instance GPU buffers.
class Detail {
  positions:number[]=[];
  colors:number[]=[];
  color = new THREE.Color();
  face(color:number,a:V,b:V,c:V,d?:V) {
    this.color.setHex(color);
    this.positions.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
    if(d)this.positions.push(a.x,a.y,a.z,c.x,c.y,c.z,d.x,d.y,d.z);
    for(let i=0;i<(d?6:3);i++)this.colors.push(this.color.r,this.color.g,this.color.b);
  }
  beam(color:number,x:number,y:number,z:number,w:number,h:number,d:number){
    const corner=(i:number)=>new V(x+(i&1?w:-w)/2,y+(i&2?h:-h)/2,z+(i&4?d:-d)/2);
    const a=Array.from({length:8},(_,i)=>corner(i));
    this.face(color,a[4],a[5],a[7],a[6]);
    this.face(color,a[1],a[0],a[2],a[3]);
    this.face(color,a[0],a[4],a[6],a[2]);
    this.face(color,a[5],a[1],a[3],a[7]);
    this.face(color,a[6],a[7],a[3],a[2]);
    this.face(color,a[0],a[1],a[5],a[4]);
  }
  taper(color:number,a:V,b:V,r:number,s:number,n=5){
    const dir=b.clone().sub(a).normalize();
    const u=dir.clone().cross(Math.abs(dir.z)<.95?new V(0,0,1):new V(1,0,0)).normalize();
    const v=dir.clone().cross(u);
    const radial=(t:number)=>u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v,Math.sin(t));
    let last=radial(0);
    for(let i=1;i<=n;i++){
      const next=radial(2*Math.PI*i/n);
      this.face(color,a.clone().addScaledVector(last,r),a.clone().addScaledVector(next,r),
        b.clone().addScaledVector(next,s),b.clone().addScaledVector(last,s));
      last=next;
    }
  }
  mesh(roughness=.82){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));
    g.computeVertexNormals();
    const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness}));
    m.castShadow=m.receiveShadow=true;
    return m;
  }
}

export function tree(style:'willow'|'cypress'){
  const t=new Detail();
  let seed=139;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const willow=style==='willow';
  const bark=0x392d28;
  const height=willow?4.55:5.74;
  const trunk=(v:number)=>new V((willow?.30:.115)*Math.sin(v*9)-v*.16,v*height,Math.sin(v*11)*.12);
  for(let i=0;i<10;i++) {
    const th=2*Math.PI*i/10;
    t.taper(bark,trunk(.125),new V(Math.sin(th)*.84,-.08,Math.cos(th)*.65),.145,.055);
    t.taper(bark,trunk(i/10),trunk((i+1)/10),.245-i*.023,.222-i*.023,8);
  }
  const greens=willow?[0x243d30,0x354935,0x536540,0x6a754a,0x435636]:[0x152924,0x233628,0x304635,0x365342,0x435c41];
  function leaf(a:V,b:V,width:number){
    const color=greens[Math.floor(rnd()*greens.length)];
    const mid=a.clone().lerp(b,.4);
    const offset=new V(width,width*.26,(rnd()-.5)*width*2);
    t.face(color,a,mid.clone().add(offset),b,mid.sub(offset));
  }
  function spray(origin:V,angle:number){
    const out=new V(Math.sin(angle),0,Math.cos(angle));
    if(willow){
      // Gravity turns each twig from the outward arch into a hanging curtain.
      const length=.72+rnd()*1.65;
      let p=origin;
      for(let i=1;i<=10;i++){
        const f=i/10;
        const q=origin.clone().addScaledVector(out,.52*Math.sin(f*2.3));
        q.y+=.18*Math.sin(f*4)-length*f;
        q.x+=.14*f*f+.05*Math.sin(f*6);
        t.face(0x3c452a,p,q,q.clone().add(new V(.016,0,0)),p.clone().add(new V(.016,0,0)));
        for(let j=0;j<4;j++){
          const a=p.clone().lerp(q,rnd());
          leaf(a,a.clone().add(new V((j%2?-1:1)*(.035+.125*rnd()),-.1-rnd()*.20,(rnd()-.5)*.21)),.018+.012*rnd());
        }
        p=q;
      }
    }else{
      // Flat, layered fans taper to points, with gaps between sprays.
      for(let i=0;i<14;i++){
        const a=origin.clone().addScaledVector(out,rnd()*.18);
        const b=a.clone().addScaledVector(out,.12+.19*rnd());
        b.x+=rnd()*.36-.18;
        b.y+=rnd()*.38-.085;
        leaf(a,b,.045+rnd()*.055);
      }
    }
  }
  const count=willow?13:32;
  for(let i=0;i<count;i++){
    const f=i/count;
    const angle=i*2.4;
    const direction=new V(Math.cos(angle),0,Math.sin(angle));
    const a=trunk(.28+.6*f);
    const span=willow?(1.88-.8*f)*(.77+rnd()*.33):(.99-.87*f)*(.76+rnd()*.4);
    const b=a.clone().addScaledVector(direction,span*.43);
    b.y+=willow?.9-.4*f:.07;
    const c=b.clone().addScaledVector(direction,span*.57);
    c.y+=willow?.47+.52*rnd():.24;
    t.taper(bark,a,b,willow?.107:.06,willow?.062:.036);
    t.taper(bark,b,c,willow?.067:.042,.019);
    for(let j=0;j<6;j++){
      const start=b.clone().lerp(c,j/6);
      const angle2=angle+(j%2?-1:1)*(rnd()+.45);
      const end=start.clone().add(new V(Math.cos(angle2)*.36,rnd()*.43,Math.sin(angle2)*.36));
      t.taper(0x41382a,start,end,.027,.007,3);
      spray(end,Math.PI/2-angle2);
    }
  }
  const group=new THREE.Group();group.add(t.mesh(.96));return group;
}

// Rolled ridge tiles, sweeping corners, rafter ends and wet glazed caps.
export function tiledRoof(width:number,depth:number,rise:number,mono=false){
  const t=new Detail();
  const cols=Math.ceil(width/.198);
  const run=mono?depth:depth/2;
  const rows=Math.ceil(run/.31);
  const corner=mono?.23:Math.min(rise*.58,.56);
  const y=(x:number,f:number)=>rise*Math.max(0,1-f)**1.65+corner*(.55+.45*f)*Math.pow(Math.abs(2*x/width),5);
  for(const side of mono?[1]:[1,-1]){
    const at=(x:number,f:number,dy=0)=>new V(x,y(x,f)+dy,side*f*run-(mono?depth/2:0));
    for(let i=0;i<cols;i++){
      const x=width*(i/cols-.5),x2=x+width/cols;
      for(let j=0;j<rows;j++){
        const f=j/rows,b=(j+1)/rows;
        t.face((i+j)%3?0x25313a:0x313e47,at(x,f),at(x2,f),at(x2,b,.023),at(x,b,.023));
        // Two shallow facets catch the light differently across each rib.
        for(const s of [-.048,.048])
          t.face(s>0?0x35414a:0x46535b,at(x+s,f),at(x,f,.065),at(x,b,.082),at(x+s,b,.02));
      }
      t.face(0x18222a,at(x,1,.03),at(x2,1,.03),at(x2,1,-.115),at(x,1,-.115));
      t.face(0x52616b,at(x,1,.017),at(x2,1,.017),at(x2,1,-.015),at(x,1,-.015));
      t.taper(0x39474e,at(x,.99),at(x,1.026),.071,.069,8);
      const tip=at(x,1.026);
      for(let k=0;k<8;k++){
        const p=(n:number)=>tip.clone().add(new V(.07*Math.cos(n*.7854),.07*Math.sin(n*.7854),0));
        t.face(0x313d44,tip,p(k),p(k+1));
      }
      if(i%2===0)t.taper(0x4e3228,at(x,.38,-.08),at(x,.975,-.096),.078,.067,4);
      t.face(0x221c1d,at(x,0,-.09),at(x2,0,-.09),at(x2,1,-.10),at(x,1,-.10));
      if(!mono && side===1)t.taper(0x52616a,at(x,0,.05),at(x2,0,.05),.119,.119,6);
    }
    for(const s of [-1,1]){
      let a=at(s*width/2,0,.04);
      for(let j=1;j<=rows;j++){
        const b=at(s*width/2,j/rows,.04);
        t.taper(0x53606a,a,b,.087,.086);
        a=b;
      }
      t.taper(0x485661,a,a.clone().add(new V(s*.20,.21,side*.08)),.1,.012);
    }
  }
  return t.mesh(.5);
}

export function joinery(w:number,h:number,sign:string|undefined,recess:boolean){
  const t=new Detail();
  const walnut=0x462c21, ebon=0x261c19,brass=0xc49a51;
  const pharmacy=sign==='百草堂';
  for(const y of [3.02,h+.25]){
    t.beam(ebon,0,y,.31,w+.26,.235,.4);
    t.beam(0x83442a,0,y+.036,.523,w+.25,.064,.034);
    for(const s of [-1,1]){
      const x=s*(w/2-.82);
      for(let j=0;j<3;j++)t.beam(j%2?0x894339:walnut,x,y-.27+j*.078,.34,.33+j*.24,.085,.43+j*.137);
    }
  }
  for(const x of [-w*.28,0,w*.28]){
    for(const s of [-1,0,1])t.beam(walnut,x+s*.296,h-.85,.16,.035,1.04,.06);
    for(const s of [-1,1])t.beam(walnut,x,h-.85+s*.27,.166,.92,.046,.06);
    t.beam(ebon,x,h-1.48,.144,1.32,.11,.23);
  }
  if(recess){
    for(let j=0;j<10;j++){
      const x=(j-4.5)*.195;
      t.beam(j%3?0x523025:0x643a28,x,1.66,.096,.178,2.36,.02);
    }
    for(const s of [-1,1]){
      t.beam(ebon,s*.04,1.68,.125,.07,2.4,.035);
      for(const y of [.58,1.26,2.73])t.beam(walnut,s*.51,y,.125,.95,.083,.04);
      t.beam(brass,s*.24,1.65,.125,.087,.143,.042);
    }
  }
  const bay=Math.max(w*.5-2.13,.57);
  for(const s of [-1,1]){
    const x=s*(1.19+bay/2);
    for(let j=0;j<7;j++)t.beam(walnut,x+(j-3)*bay/7,.73,.155,bay/7-.012,.53,.21);
    t.beam(ebon,x,1.86,.052,bay,1.66,.1);
    t.beam(0x7c4e2d,x,1.01,.30,bay+.12,.105,.63);
    if(pharmacy){
      for(let j=0;j<4;j++)for(let k=0;k<6;k++){
        const x1=x+(j-1.5)*bay/4,y=1.21+k*.255;
        const z=.165+((j*3+k*7)%11===0?.082:0);
        t.beam((j+k)%3?0x764228:0x673821,x1,y,z,bay/4-.016,.236,.116);
        t.beam(0xd2b581,x1,y+.045,z+.063,.12,.055,.013);
        t.beam(brass,x1,y-.034,z+.079,.048,.038,.043);
      }
      for(let j=-1;j<=1;j++){
        const at=(y:number)=>new V(x+j*.25,y,.43);
        t.taper(0xc2b59d,at(1.06),at(1.29),.085,.111,10);
        t.taper(0xc2b59d,at(1.29),at(1.34),.111,.065,10);
        t.taper(0x632621,at(1.34),at(1.39),.078,.086,10);
        t.beam(0x39465c,x+j*.25,1.204,.534,.094,.078,.009);
      }
    }else{
      for(let j=-3;j<=3;j++)t.beam(walnut,x+j*bay/7,1.86,.184,.036,1.63,.066);
      for(const y of [1.23,1.41,2.37,2.51,2.70])t.beam(walnut,x,y,.18,bay,.048,.067);
    }
  }
  if(sign==='赵记茶面'){
    // Tea bowls, chopsticks and bamboo steamers on the projecting stall.
    for(const x of [-1.74,-.13]){
      const at=(y:number)=>new V(x,y,1.03);
      t.taper(0xddd4bb,at(.924),at(1.102),.093,.184,14);
      t.taper(0x28425a,at(1.10),at(1.128),.185,.185,14);
      for(const dx of [.04,.082])t.taper(walnut,at(1),new V(x+dx+.12,1.44,1.04),.015,.012);
    }
    for(let i=0;i<3;i++){
      const y=.92+.126*i;
      t.taper(0xb88042,new V(-.3,y,.68),new V(-.3,y+.111,.68),.25,.25,16);
      t.taper(0x5d4127,new V(-.3,y+.11,.68),new V(-.3,y+.128,.68),.256,.256,16);
    }
  }
  return t.mesh(.68);
}

export function gateCarvings(){
  const t=new Detail();
  for(const side of [-1,1]){
    for(const x of [1.7,3.8]){
      const y=x<2?6.7:5.23;
      for(let j=0;j<4;j++){
        t.beam(j%2?0x622b1e:0x833b26,side*x,y-.62+j*.155,0,.45+j*.286,.135,.69+j*.18);
        t.beam(0xc1914a,side*x,y-.65+j*.155,.35+j*.09,.34+j*.28,.03,.035);
      }
      for(const y0 of [.135,.72,.91])t.beam(0x505359,side*x,y0,0,.87,.113,1.02);
      for(const y0 of [1.08,1.23,3.75])t.taper(0xaa773b,new V(side*x,y0,0),new V(side*x,y0+.073,0),.241,.241,12);
    }
    for(let i=0;i<8;i++)t.beam(0x6d3820,side*(1.91+i*.23),4.77,0,.102,.82,.27);
    for(const y of [4.43,4.56,4.99,5.17])t.beam(0x85422c,side*2.75,y,0,2.49,.093,.41);
    for(let j=0;j<4;j++)t.beam(0x572e22,side*1.70,4.55+j*.138,0,.48+j*.22,.118,.54);
  }
  for(const y of [5.13,5.34,6.49])t.beam(0xc18e48,0,y,.24,4.18,.065,.045);
  t.beam(0x50261c,0,6.528,0,4.06,.215,.446);
  return t.mesh(.69);
}
