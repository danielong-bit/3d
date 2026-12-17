import * as THREE from 'three';

export type Finishes = Record<'wood' | 'brick' | 'stone' | 'roof', THREE.MeshStandardMaterial>;
type Point = [number, number, number];
const dist = (a: Point, b: Point) => Math.hypot(b[0]-a[0], b[1]-a[1], b[2]-a[2]);

// In each bay, x runs along the frontage and positive z faces the street.
// Faces share a buffer per finish, with per-board grain direction and baked recess shading.
export class ShopMesh {
  positions: number[] = [];
  uv: number[] = [];
  colors: number[] = [];
  indices: number[] = [];
  side = 1;
  offset = 0;
  setback = 0;
  constructor(private grain = false, private scale = 1) {}

  place(side: number, at: number, setback: number) {
    this.side = side; this.offset = at; this.setback = setback;
  }
  face(a: Point, b: Point, c: Point, d: Point, shade: number, top = shade) {
    const first = this.positions.length / 3;
    const w = dist(a,b)*this.scale, h = dist(a,d)*this.scale;
    const u = (this.offset*.341 + first*.0134) % 1;
    const v = (this.offset*.13 + first*.023) % 1;
    if (this.grain && w > h) this.uv.push(u,v,u,v+w,u+h,v+w,u+h,v);
    else this.uv.push(u,v,u+w,v,u+w,v+h,u,v+h);
    for (const [x,y,z] of [a,b,c,d]) this.positions.push(this.side*(this.setback-z),y,this.offset+this.side*x);
    for (const value of [shade,shade,top,top]) this.colors.push(value,value,value);
    this.indices.push(first, first+1, first+2, first, first+2, first+3);
  }
  // Timber mouldings and lattice bars have no exposed back or end grain.
  box(x:number,y:number,z:number,w:number,h:number,depth:number,shade=1,trim=false) {
    const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5,f=z+depth*.5,k=z-depth*.5;
    this.face([l,b,f],[r,b,f],[r,t,f],[l,t,f],shade*.82,shade);
    if(!trim || h>w) {
      this.face([r,b,f],[r,b,k],[r,t,k],[r,t,f],shade*.57,shade*.71);
      this.face([l,b,k],[l,b,f],[l,t,f],[l,t,k],shade*.65,shade*.75);
    }
    if(!trim || w>=h) {
      this.face([l,t,f],[r,t,f],[r,t,k],[l,t,k],shade,shade*.55);
      this.face([l,b,k],[r,b,k],[r,b,f],[l,b,f],shade*.48);
    }
    if(!trim) this.face([r,b,k],[l,b,k],[l,t,k],[r,t,k],shade*.74);
  }
  column(x:number,z:number,b:number,t:number,r:number,shade:number) {
    for(let i=0;i<12;i++){
      const a=Math.PI*i/6, e=a+Math.PI/6;
      const pt=(ang:number,y:number):Point=>[x+r*Math.sin(ang),y,z+r*Math.cos(ang)];
      this.face(pt(a,b),pt(e,b),pt(e,t),pt(a,t),shade*.53,shade);
    }
  }
  brace(x:number,y:number,z:number,length:number,rise:number,w:number) {
    for(const d of [-1,1]){
      const s=x+d*w;
      this.face([s,y-w,z],[s,y-w+rise,z+length],[s,y+w+rise,z+length],[s,y+w,z],.48,.92);
      this.face([s,y-w,z],[s,y+w,z],[s,y+w+rise,z+length],[s,y-w+rise,z+length],.48,.92);
    }
    this.face([x-w,y-w,z],[x+w,y-w,z],[x+w,y-w+rise,z+length],[x-w,y-w+rise,z+length],.6);
    this.face([x-w,y+w+rise,z+length],[x+w,y+w+rise,z+length],[x+w,y+w,z],[x-w,y+w,z],.85);
  }
  commit(scene:THREE.Scene, source:THREE.MeshStandardMaterial,name:string) {
    if(!this.positions.length)return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));
    geo.setIndex(this.indices);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const mat=source.clone(); mat.vertexColors=true;
    const mesh=new THREE.Mesh(geo,mat);
    mesh.name='Anle.Street.'+name;mesh.castShadow=mesh.receiveShadow=true;
    scene.add(mesh);
  }
}

// A pitched surface with swept corners, rolled seams, hollow pan tiles and circular drip ends.
export function tiledEave(roof:ShopMesh, timber:ShopMesh, width:number, y:number, overhang:number, high:boolean){
  const n=Math.round(width/.166), pitch=width/n;
  const run=high?3.05:1.26, rise=high?1.22:.38;
  const yAt=(x:number,t:number)=>y+rise*(t*.38+t*t*.62)+Math.pow(Math.abs(2*x/width),6)*(high?.31:.115)*(1-t*.8);
  const p=(x:number,t:number,h=0):Point=>[x,yAt(x,t)+h,overhang-t*run];
  const segments=high?5:3;
  const profile=[.022,.043,.022,-.013,-.013,.022];
  const across=[0,.11,.22,.39,.83,1];
  for(let i=0;i<n;i++){
    const left=i*pitch-width/2, right=left+pitch;
    const shade=.76+.3*Math.sin(i*152.48);
    for(let j=0;j<segments;j++){
      const a=j/segments,b=(j+1)/segments;
      for(let k=0;k<5;k++){
        const x=left+pitch*across[k],u=left+pitch*across[k+1];
        roof.face(p(x,a,profile[k]),p(u,a,profile[k+1]),p(u,b,profile[k+1]),p(x,b,profile[k]),shade,shade*.76);
      }
      timber.face(p(right,a,-.069),p(left,a,-.069),p(left,b,-.069),p(right,b,-.069),.48);
    }
    roof.face(p(left,0,-.066),p(right,0,-.066),p(right,0,.018),p(left,0,.018),.47,.81);
    const x=left+.11*pitch;
    const lip=(a:number):Point=>[x+.038*Math.cos(a),yAt(x,0)+.009+.038*Math.sin(a),overhang+.004];
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2;
      roof.face(lip(a),lip(a+.785),lip(a+1.571),[x,yAt(x,0)+.009,overhang+.004],.84,1.2);
    }
    if(i%2===0)timber.box(x,yAt(x,.04)-.106,overhang*.45,.084,.10,overhang*.97,.73);
  }
  timber.box(0,y-.14,overhang-.18,width-.08,.15,.11,.81);
  timber.box(0,y-.06,overhang-.11,width-.02,.068,.086,1.15);
  if(high)roof.box(0,y+rise,overhang-run,width+.06,.17,.19,.83);
}
