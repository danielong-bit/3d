import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { plates } from './plates'
import { alley, splints } from './alley'
import type { Finishes } from './shopDetails'

// Add one file to src/visual/models and reload Vite (rebuild for Electron).
// All standing models are centered over the ground. Front = +Z, up = +Y.
const files=import.meta.glob<string>('./models/*.glb',{eager:true,query:'?url',import:'default'})
const heights={paper:1.82,cat:.48,hand:1,clutter:0}
type Slot=keyof typeof heights

export function slots(scene:T.Scene, mats:Finishes, lamp:T.PointLight, three:T.Texture, four:T.Texture) {
  const art=plates(three,four)
  const wall=alley(scene,mats,art.paper.material.alphaMap!,lamp)
  const states:Record<Slot,string>={paper:'占位',cat:'占位',hand:'占位',clutter:'空'}
  const handScene=new T.Scene()
  const ortho=new T.OrthographicCamera(-1,1,1,-1,.02,6);ortho.position.z=2
  handScene.add(new T.HemisphereLight(0xe2f6ff,0xff733a,1.5))
  const handFill=new T.PointLight(0xff7c49,1.6,2)
  handFill.position.set(.48,-.82,.39);handScene.add(handFill)
  const loader=new GLTFLoader()
  function mount(id:Slot,parent:T.Scene,x:number,y:number,z:number,placeholder?:T.Mesh){
    const g=new T.Group();g.name='Anle.'+id;g.position.set(x,y,z);parent.add(g)
    if(placeholder)g.add(placeholder)
    const uri=files['./models/'+id+'.glb']
    if(uri){
      states[id]='读取中'
      loader.load(uri,({scene:model})=>{
        const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3())
        if(size.y<.0001){states[id]='模型无效';return}
        const scale=heights[id]?heights[id]/size.y:1
        const center=bounds.getCenter(new T.Vector3())
        if(id==='clutter')center.y=bounds.min.y
        const root=new T.Group()
        root.add(model);root.scale.setScalar(scale);root.position.copy(center).multiplyScalar(-scale)
        if(placeholder)placeholder.visible=false
        g.add(root);states[id]='GLB'
      },undefined,()=>{states[id]='加载失败'})
    }
    return g
  }
  const hand=mount('hand',handScene,0,0,0,art.hand)
  const paper=mount('paper',scene,.17,.88,-18.69,art.paper)
  const cat=mount('cat',scene,-.78,.221,-17.97,art.cat)
  mount('clutter',scene,2.48,.16,-8.6)
  art.cat.material.color.setScalar(1.76)
  art.cat.material.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 collar;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncollar=uv;')
    s.fragmentShader='varying vec2 collar;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=vec3(.37,.58,.76)*exp(-length(collar-vec2(.765,.769))*131.);
      #include <opaque_fragment>`)
  }
  art.paper.material.onBeforeCompile=s=>{
    s.uniforms.through=wall.power
    s.vertexShader='varying vec2 paperUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npaperUV=uv;')
    s.fragmentShader='uniform float through;varying vec2 paperUV;\n'+splints+
      s.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 d=(paperUV-vec2(.59,.63))*vec2(2.8,5.7);
        float core=exp(-dot(d,d));
        float shade=1.-bamboo(paperUV)*.92;
        vec3 fibre=sqrt(diffuseColor.rgb+.002);
        outgoingLight*=(.33+.48*through)*smoothstep(-.02,.13,paperUV.y);
        outgoingLight+=vec3(1.74,.241,.05)*core*fibre*shade*through;
        #include <opaque_fragment>`)
  }
  // Match the masonry extinction so the plate doesn't turn into a luminous
  // cutout when it is viewed from beyond the fog depth.
  for(const mesh of [art.paper,art.cat]){
    const mat=mesh.material, hook=mat.onBeforeCompile
    mat.customProgramCacheKey=()=>hook.toString()
    mat.onBeforeCompile=(s,r)=>{
      hook.call(mat,s,r)
      s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>',`
        float f=smoothstep(fogNear,fogFar,vFogDepth);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*.65,.71*f*f);
      `)
    }
  }
  let lag=0, lift=0
  return {states,handScene,ortho,
    tick(camera:T.PerspectiveCamera,t:number,step:number,speed:number,dt:number,on:boolean,reset:boolean) {
      const pos=camera.position, ratio=camera.aspect
      const side=Math.sin(step)*speed, bob=Math.sin(step*2+.7)*speed
      const proximity=T.MathUtils.smoothstep(-pos.z,13.1,16)
      const direction=camera.getWorldDirection(new T.Vector3())
      const towardPaper=paper.position.clone().sub(pos).normalize()
      const alignment=T.MathUtils.smoothstep(direction.dot(towardPaper),.28,.86)
      const strength=(on?1:.066)*proximity*alignment
      lag=T.MathUtils.damp(reset?0:lag,side*.047+.013*Math.sin(t*1.4),6,reset?2:dt)
      lift=T.MathUtils.damp(reset?0:lift,bob*.041+.014*Math.sin(t*2)+.048*strength,9,reset?2:dt)
      const sz=Math.min(.854,ratio*.64)
      ortho.right=ratio;ortho.left=-ratio;ortho.updateProjectionMatrix()
      hand.scale.setScalar(sz)
      hand.position.set(ratio-.695*sz+lag,-1+.43*sz+lift,0)
      hand.rotation.z=-lag*.51
      handFill.position.set(hand.position.x-.24,hand.position.y-.24,.38)
      lamp.position.set(.37+lag,.0+lift-.53,-.88).applyQuaternion(camera.quaternion).add(pos)
      lamp.intensity=(on?2.34:.63)*(1+proximity*.47)*(.99+.016*Math.sin(t*12))
      wall.tick(strength*(1+.023*Math.sin(5.7*t)))
      art.hand.material.color.setScalar(on?.99-.27*proximity:.48-.16*proximity)
      if(states.paper!=='GLB')paper.rotation.y=Math.atan2(pos.x-paper.position.x,pos.z-paper.position.z)*.38
      if(states.cat!=='GLB')cat.rotation.y=Math.atan2(pos.x-cat.position.x,pos.z-cat.position.z)
    }
  }
}

