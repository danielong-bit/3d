import * as T from 'three'
import { buildArch } from './arch'
import { buildStreet } from './street'
import { surfaces } from './surfaces'
import { lighting } from './lights'
import { slots } from './slots'
import { weather,film } from './effects'
import { floodedRoad } from './wet'
import { walk, type Pose } from './walk'
import skyUrl from './sky.jpeg'
import alleyUrl from './alley.png'
import gateUrl from './gate.jpeg'
import './visual.css'
import { weatheredStone } from './patina'

async function run(){
  const boot=document.getElementById('boot')!
  const loader=new T.TextureLoader()
  boot.style.setProperty('--load','.25')
  const [sky,three,four]=await Promise.all([skyUrl,alleyUrl,gateUrl].map(url=>loader.loadAsync(url)))
  boot.style.setProperty('--load','.61')
  await new Promise<void>(done=>requestAnimationFrame(()=>done()))
  const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  // Only the rigid buildings cast moon shadows. Update once for both passes.
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  const canvas=renderer.domElement
  canvas.setAttribute('aria-label','安乐镇 · 林小盏 · 雨夜主街')
  document.getElementById('root')!.append(canvas)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.035,64)
  const mats=surfaces(), lights=lighting(scene,sky)
  buildStreet(scene,mats);buildArch(scene,mats)
  const mounted=slots(scene,mats,lights.lamp,three,four)
  weatheredStone(scene,mats.stone.map!)
  const road=floodedRoad(scene,mats.slate,lights.lamp)
  const rain=weather(scene,lights.fixtures), post=film()
  const player=walk(camera,canvas)
  const panel=document.createElement('aside')
  panel.hidden=true
  panel.innerHTML=`<header>安乐镇　<span>雨夜光影</span><button id="close">×</button></header>
    <p id="stats"></p><div><button id="gate">牌坊望街</button><button id="alley">夹巷墙侧</button></div>
    <div><button id="lamp">切换提灯</button><button id="impact">冲击帧</button></div>
    <p id="files"></p><footer>WASD 行走　拖动 / 方向键 环顾<br>E 提灯　F 闪烁　F9 收起</footer>`
  document.body.append(panel)
  const find=(id:string)=>panel.querySelector<HTMLElement>('#'+id)!
  let strong=true, elapsed=0, last=0, nextReport=0, count=0, fps=0, freezeAt=0
  function open(visible:boolean){
    panel.hidden=!visible
    player.hold(visible)
    nextReport=0
  }
  function shot(key:Pose){player.shot(key);strong=true;freezeAt=2.31;open(false)}
  function impact(){open(false);post.flicker()}
  function toggle(){strong=!strong;nextReport=0}
  find('gate').onclick=()=>shot('gate');find('alley').onclick=()=>shot('alley')
  find('close').onclick=()=>open(false);find('lamp').onclick=toggle;find('impact').onclick=impact
  window.addEventListener('keydown',e=>{
    const k=e.key.toLowerCase()
    if(k==='f9'||k.startsWith('arrow'))e.preventDefault()
    if(e.repeat)return
    if(k==='f9')open(!!panel.hidden)
    else if(k==='escape')open(false)
    else if(panel.hidden){
      if(k==='e')toggle()
      else if(k==='f')impact()
      else player.press(k)
    }
  })
  function resize(){
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
    camera.aspect=w/h;camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(1.5,devicePixelRatio,Math.sqrt(3200000/(w*h))))
    renderer.setSize(w,h)
    post.target.setSize(canvas.width,canvas.height)
    road.resize(canvas.width,canvas.height)
  }
  resize();addEventListener('resize',resize)
  const bridge={shot,ready:player.ready,position:player.position,flicker:impact,toggleLight:toggle}
  Object.assign(window,{anle:bridge})
  renderer.info.autoReset=false
  boot.style.setProperty('--load','1')
  let sampled=0
  renderer.setAnimationLoop(now=>{
    const dt=last?Math.min((now-last)*.001,.12):1/60
    elapsed+=dt;last=now
    const p=player.move(dt,elapsed)
    const t=p.fixed?freezeAt:elapsed
    mounted.tick(camera,t,p.step,p.speed,dt,strong,p.reset)
    lights.tick(t,camera);rain(t,camera)
    renderer.info.reset()
    road.draw(renderer,camera,t)
    renderer.setRenderTarget(post.target)
    renderer.render(scene,camera)
    renderer.autoClear=false
    renderer.clearDepth();renderer.render(mounted.handScene,mounted.ortho)
    post.draw(renderer,t)
    renderer.autoClear=true
    if(boot.isConnected && player.ready())boot.remove()
    count++
    if(now-sampled>=650){fps=count*1000/(now-sampled);count=0;sampled=now}
    if(!panel.hidden && now>=nextReport){
      nextReport=now+250
      const {geometries,textures}=renderer.info.memory
      const {x,z}=camera.position
      find('stats').innerText='林小盏　1.58 m　·　'+x.toFixed(2)+' / '+z.toFixed(2)+
        ' m\n'+fps.toFixed(1)+' FPS　'+geometries+' 几何　'+textures+' 纹理\n'+renderer.info.render.calls+' 次绘制　雾距 14.6 m'
      find('lamp').innerText=strong?'E　强光':'E　弱光'
      const s=mounted.states
      find('files').innerText='提灯 '+s.hand+'　纸人 '+s.paper+'\n黑猫 '+s.cat+'　杂物 '+s.clutter
    }
  })
}
run().catch(error=>{
  const boot=document.getElementById('boot')!
  boot.textContent='安乐镇载入失败，请检查 WebGL 2 与本地资源。'
  console.error(error)
})

