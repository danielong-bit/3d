import { laneRoof } from './laneRoof'
import { backscatter } from './patina'
import * as T from 'three'
import { type Finishes } from './shopDetails'

// One optical mask, shared between the transmissive screen and the wet wall.
// The outline comes from the same alpha plate that is mounted in the paper slot.
export const splints = `
float cane(float a){return 1.-smoothstep(.009,.018,abs(a));}
float bamboo(vec2 q){
  vec2 p=q-vec2(.565,.616);
  float crossRibs=max(cane(p.y-.45*p.x),cane(p.y+.48*p.x));
  float hoops=cane(p.y-.113)+cane(p.y+.083)+cane(p.y-.028);
  float uprights=cane(p.x*.63-.106)+cane(p.x*.65+.138);
  return clamp(hoops+crossRibs+uprights,0.,1.)*
    (1.-smoothstep(.142,.192,abs(p.y)))*(1.-smoothstep(.29,.39,abs(p.x)));
}
`

export function alley(scene:T.Scene,mats:Finishes,alpha:T.Texture,lamp:T.PointLight){
  const power=backscatter(scene),center={value:new T.Vector2(-18.6,1.05)}
  const left=mats.brick.clone()
  left.roughness=.78
  left.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{paperMask:{value:alpha},through:power,origin:center})
    s.vertexShader='varying vec3 wallP;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nwallP=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader='varying vec3 wallP;uniform sampler2D paperMask;uniform float through;uniform vec2 origin;\n'+
      splints+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 d=vec2(origin.x-wallP.z,wallP.y-origin.y);
        vec2 q=d/vec2(1.59,2.36)+.5;
        float coverage=texture2D(paperMask,q).g;
        float inFrame=step(max(abs(q.x-.5),abs(q.y-.5)),.499);
        float shadow=coverage*inFrame*(.855+.143*bamboo(q));
        float falloff=exp(-dot(d*vec2(1.51,1.1),d*vec2(1.51,1.1)));
        vec3 brickLight=diffuseColor.rgb*max(0.,.88+normal.z*1.04+normal.x*.42);
        outgoingLight+=through*vec3(8.7,1.51,.29)*falloff*(1.-shadow)*
          (brickLight*1.72+.018);
        #include <opaque_fragment>`)
  }
  function wall(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material) {
    const geo=new T.BoxGeometry(w,h,d)
    const a=geo.attributes.uv
    for(let i=0;i<a.count;i++){
      const face=Math.floor(i/4)
      a.setXY(i,a.getX(i)*(face<2?d:w)/2,a.getY(i)*(face===2||face===3?d:h)/2)
    }
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);scene.add(m)
    return m
  }
  for(const s of [-1,1]){
    const h=s<0?3.79:4.1
    wall(2.98*s,h/2,-23.5,3.41,h,16,s<0?left:mats.brick)
    wall(2.98*s,.16,-15.46,3.5,.32,.26,mats.stone)


    wall(s*1.252,.08,-23.5,.145,.16,16,mats.stone)


    for(const z of [-15.52,-20.15,-23.8,-27.6]){
      wall(1.21*s,1.51,z,.185,3.02,.19,mats.wood)
      wall(1.19*s,.19,z,.245,.38,.25,mats.stone)
    }
    if(s>0)wall(1.1,2.55,-18.64,.56,.083,.083,mats.wood)
  }
  laneRoof(scene,mats)
  wall(0,1.89,-30.1,3,3.78,.4,mats.brick)
  return {power, tick(strength:number) {
    power.value=strength
    // Model a focused reflector aimed across the lane at the paper.
    center.value.set(-18.57-(lamp.position.z+17)*.44,1.05-(lamp.position.y-1.05)*.65)
  }}
}

