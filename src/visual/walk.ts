import * as T from 'three'

export type Pose='gate'|'alley'
export function walk(camera:T.PerspectiveCamera,canvas:HTMLCanvasElement, events:EventTarget=window){
  const keys=new Set<string>()
  let yaw=0,pitch=0,x=0,z=0,speed=0,step=0,drag=false,locked=false,manual=false
  let fixed=false,frames=0
  function shot(key:Pose){
    const side=key==='alley'
    yaw=side?.33:0; pitch=side?-.18:0
    x=side?.60:0;z=side?-16.2:0;step=speed=frames=0
    manual=false;fixed=true; keys.clear()
  }
  function move(dt:number,t:number) {
    const axis=(a:string,b:string)=>Number(keys.has(a))-Number(keys.has(b))
    const f=axis('w','s'), side=axis('d','a')
    const rx=axis('arrowleft','arrowright'),ry=axis('arrowup','arrowdown')
    if(rx || ry)manual=true
    yaw+=rx*dt*1.16;pitch+=ry*dt*.91
    const distance=dt*1.68/Math.max(1,Math.hypot(f,side))
    const ox=x,oz=z
    x+=distance*(side*Math.cos(yaw)-f*Math.sin(yaw))
    z=T.MathUtils.clamp(z-distance*(f*Math.cos(yaw)+side*Math.sin(yaw)),-16.28,.8)
    const arch=T.MathUtils.smoothstep(Math.abs(z+4.25),.72,1.67)
    const neck=T.MathUtils.smoothstep(-z,13.3,15.18)
    const width=T.MathUtils.lerp(1.73+.88*arch,.94,neck)
    x=T.MathUtils.clamp(x,-width,width)
    if(!manual && (f||side)){
      const focus=T.MathUtils.smoothstep(-z,13.8,16.3)
      yaw=.33*focus;pitch=-.18*focus
      if(!side && f>0 && z<-12.5)x=T.MathUtils.damp(x,.74,2.45,dt)
    }
    yaw=T.MathUtils.clamp(yaw,-1.25,1.25);pitch=T.MathUtils.clamp(pitch,-.97,.69)
    const traveled=Math.hypot(x-ox,z-oz)
    speed=T.MathUtils.damp(speed,Math.min(1,traveled/Math.max(.001,dt*1.68)),10,dt)
    step+=traveled*5.12
    camera.rotation.set(pitch+speed*.003*Math.cos(step*2),yaw,0,'YXZ')
    camera.position.set(x+speed*.022*Math.sin(step),1.58+(fixed?0:.005*Math.sin(t*2))+.018*speed*Math.sin(step*2),z)
    return {speed,step,fixed,reset:frames++===0}
  }
  canvas.onpointerdown=e=>{
    if(locked)return
    canvas.setPointerCapture(e.pointerId);drag=true
  }
  canvas.onlostpointercapture=()=>{drag=false}
  canvas.onpointermove=e=>{
    if(drag&&!locked){
      yaw-=e.movementX*.0031;pitch-=e.movementY*.0027;fixed=false;manual=true
    }
  }
  events.addEventListener('blur',()=>{keys.clear();drag=false})
  events.addEventListener('keyup',e=>keys.delete((e as KeyboardEvent).key.toLowerCase()))
  return {shot,move,position:()=>({x,y:camera.position.y,z,pitch,yaw}),
    hold(v:boolean){locked=v;keys.clear();drag=false},
    press(k:string){
      if(!locked && /^(w|a|s|d|arrowup|arrowdown|arrowleft|arrowright)$/.test(k)){
        keys.add(k);fixed=false
      }
    },
    ready:()=>frames>=3}
}

