import * as T from 'three'

function redSilk() {
  const profile = [[.092,-.289],[.153,-.263],[.184,-.201],[.197,-.088],[.199,0],[.197,.11],[.183,.21],[.148,.266],[.09,.289]]
  const shape = new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),32)
  const fabric = new T.ShaderMaterial({
    vertexShader:`
      varying vec2 v; varying float depth; varying float facing;
      void main(){
        v=vec2(uv.x,position.y/.578+.5);
        vec4 p=modelViewMatrix*vec4(position,1.);
        depth=-p.z; facing=max(0.,dot(normalize(normalMatrix*normal),normalize(-p.xyz)));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 v; varying float depth; varying float facing;
      void main(){
        float thread=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        float core=exp(-20.*pow(abs(v.y-.48),2.))*pow(facing,4.);
        float bamboo=smoothstep(.018,.048,abs(fract(v.x*8.)-.5));
        float ribs=smoothstep(.03,.103,abs(fract(v.y*22.)-.5));
        vec3 col=mix(vec3(.42,.006,.003),vec3(1.54,.033,.009),facing)+vec3(2.7,.85,.246)*core;
        col*=(.79+.34*thread)*(.48+.52*bamboo)*(.53+.47*ribs);
        col*=.225+.775*smoothstep(.0,.26,min(v.y,1.-v.y));
        gl_FragColor=vec4(mix(col,vec3(.087,.146,.179),smoothstep(5.,21.,depth)),1.);
      }`
  })
  const frame = new T.Group()
  frame.add(new T.Mesh(shape,fabric))
  const brass=new T.MeshStandardMaterial({color:0x9a5f2a,metalness:.55,roughness:.5})
  const braid=new T.MeshStandardMaterial({color:0x751b0f,emissive:0x300500})
  const stem = (r:number,rb:number,h:number,y:number,mat:T.Material)=>{
    const m=new T.Mesh(new T.CylinderGeometry(r,rb,h,18),mat)
    m.position.y=y;frame.add(m)
  }
  stem(.086,.088,.047,.3,brass);stem(.09,.078,.05,-.296,brass)
  stem(.006,.006,.315,.466,brass);stem(.073,.085,.07,-.345,brass)
  stem(.007,.007,.15,-.424,braid);stem(.014,.024,.152,-.552,braid)
  return frame
}

export function glow() {
  const c=document.createElement('canvas');c.width=c.height=128
  const ctx=c.getContext('2d')!, g=ctx.createRadialGradient(64,64,0,64,64,64)
  for (const [x,a] of [[0,1],[.09,.48],[.23,.22],[.49,.055],[1,0]]) g.addColorStop(x,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  return new T.CanvasTexture(c)
}

export function lighting(scene:T.Scene, skyMap:T.Texture) {
  scene.fog = new T.Fog(0x577281,3.9,14.6)
  skyMap.colorSpace=T.SRGBColorSpace
  const sky = new T.Mesh(new T.SphereGeometry(46,32,18), new T.ShaderMaterial({
    uniforms:{clouds:{value:skyMap}}, side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); }`,
    fragmentShader:`uniform sampler2D clouds; varying vec3 dir;
    void main(){
      vec3 d=normalize(dir);
      vec2 uv=vec2(.51+atan(d.x,-d.z)*.308,.716+clamp(d.y*.422,0.,.284));
      vec3 s=texture2D(clouds,uv).rgb;
      vec3 sky=mix(vec3(.22,.321,.417),max(vec3(.028),s*vec3(1.41,1.69,1.87)-.105),smoothstep(.0,.3,d.y));
      gl_FragColor=vec4(sky,1.);
    }`
  }))
  sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky)
  const moon=new T.DirectionalLight(0xc4e6ff,1.19)
  moon.position.set(-2,7,-11)
  moon.position.set(-6,15,-22)
  moon.target.position.set(0,0,-9)
  moon.castShadow=true
  Object.assign(moon.shadow.camera,{left:-11,right:11,bottom:-10,top:10,near:.25,far:42})
  moon.shadow.camera.updateProjectionMatrix()
  moon.shadow.mapSize.set(2048,2048)
  moon.shadow.normalBias=.024;moon.shadow.bias=-.00025;moon.shadow.radius=3
  scene.add(moon.target)
  scene.add(moon,new T.HemisphereLight(0xbad8ef,0x40323c,.66))
  const lamp = new T.PointLight(0xff693e,3,4,2)
  const distant = new T.PointLight(0xaddbff,5.8,7,2)
  distant.position.set(.3,3,-21.6)
  scene.add(lamp,distant)
  const lantern=redSilk(), haloMap=glow()
  const fixtures:T.Group[]=[]
  function hang(x:number,y:number,z:number,size:number) {
    const pivot = new T.Group(), silk=lantern.clone()
    pivot.position.set(x,y,z);pivot.scale.setScalar(size)
    silk.position.y=-.62
    const halo=new T.Sprite(new T.SpriteMaterial({map:haloMap,color:0xff3915,transparent:true,
      depthWrite:false,opacity:.45,blending:T.AdditiveBlending}))
    halo.scale.set(2.94,3.2,1)
    silk.add(halo);pivot.add(silk);fixtures.push(pivot);scene.add(pivot)
  }
  for(const side of [-1,1])for(const z of [-2.98,-6.2,-9.8,-13.4])hang(side*2.33,3.12,z,1)
  hang(.88,2.51,-18.64,.73);hang(-.89,2.11,-24.5,.56);hang(.87,2.7,-28,.63)
  const lamps = Array.from({length:5},()=>{
    const l=new T.PointLight(0xff6836,4.8,3.9,2)
    scene.add(l);return l
  })
  const alleyFog=new T.Color(0x1d3442)
  function tick(t:number, camera:T.Camera) {
    fixtures.forEach((g,i)=>{
      g.rotation.z=Math.sin(t*1.51+i*7.1)*.034
      g.rotation.x=.024*Math.sin(t*1.09+i*456)
    })
    scene.fog!.color.setHex(0x577281).lerp(alleyFog,T.MathUtils.smoothstep(-camera.position.z,12,16))
    const nearest=[...fixtures].sort((a,b)=>a.position.distanceToSquared(camera.position)-b.position.distanceToSquared(camera.position))
    lamps.forEach((l,i)=>{
      const g=nearest[i]
      l.position.copy(g.position)
      l.position.y-=.62*g.scale.y
      l.position.x+=g.rotation.z*.62
      if(g.position.z<-16)l.position.x*=.78
      const range=Math.abs(l.position.z-camera.position.z)
      l.intensity=(g.position.z<-16? .36:1)*(1-T.MathUtils.smoothstep(range,4,9))*g.scale.y*(3.63+.13*Math.sin(5.4*t+l.position.z))
    })
  }
  return {tick,fixtures,lamp}
}

