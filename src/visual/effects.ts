import * as T from 'three'

export function weather(scene:T.Scene,lights:T.Group[]) {
  const clock={value:0},origin={value:new T.Vector3()}
  const lines=new T.BufferGeometry(), drops=[], ends=[]
  let seed=743870
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<3900;i++){
    const values=[(rand()-.5)*7,rand()*7,rand()*15]
    drops.push(...values,...values);ends.push(0,1)
  }
  lines.setAttribute('position',new T.Float32BufferAttribute(drops,3))
  lines.setAttribute('tip',new T.Float32BufferAttribute(ends,1))
  const rain=new T.LineSegments(lines,new T.ShaderMaterial({
    uniforms:{clock,origin},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute float tip; uniform float clock; uniform vec3 origin; varying float alpha;
      void main(){
        float h=fract(position.z*73.32);
        vec3 p=position;
        p.y=mod(p.y-clock*(6.+h*3.),7.)+tip*(.072+h*.18);
        p.x+=p.y*.093+.12*sin(clock*.71+position.z);
        p.z=origin.z+1.-mod(p.z+origin.z,15.);
        float d=distance(p,origin);
        alpha=(.02+.152*h*h)*(1.-smoothstep(3.,13.,d))*smoothstep(.32,1.5,d)
          *(1.-tip*.9)*smoothstep(.02,.36,p.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying float alpha;
      void main(){gl_FragColor=vec4(.55,.76,1.,alpha);}`
  }))
  rain.frustumCulled=false; scene.add(rain)
  const dustGeo=new T.BufferGeometry()
  const dustP=lights.flatMap(l=>Array.from({length:17},()=>[l.position.x+rand()-.5,l.position.y-rand()*1.54,l.position.z+rand()-.5]).flat())
  dustGeo.setAttribute('position',new T.Float32BufferAttribute(dustP,3))
  const dust=new T.Points(dustGeo,new T.ShaderMaterial({uniforms:{clock},transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,
    vertexShader:`
      uniform float clock; varying float light;
      void main(){
        vec3 p=position+.085*sin(vec3(clock,clock*.74,clock*.39)+position.yzx*6.);
        vec4 q=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*q;
        gl_PointSize=clamp(5./max(.3,-q.z),1.,3.5);
        light=.5*(.5+.5*sin(position.x*17.+clock*2.))*(1.-smoothstep(2.,8.,-q.z));
      }`,
    fragmentShader:`varying float light;void main(){gl_FragColor=vec4(1.,.45,.24,light*(1.-smoothstep(.2,.5,length(gl_PointCoord-.5))));}`
  }))
  scene.add(dust)
  return (t:number,camera:T.Camera)=>{clock.value=t;origin.value.copy(camera.position)}
}

let audio:AudioContext|undefined
function rustle() {
  const ac=audio??=new AudioContext()
  void ac.resume()
  const b=ac.createBuffer(1,Math.floor(ac.sampleRate*.32),ac.sampleRate)
  const buf=b.getChannelData(0)
  for(let i=0;i<buf.length;i++){
    const p=i/buf.length
    buf[i]=(Math.random()*2-1)*(.1+.9*Math.abs(Math.sin(p*24)))*Math.pow(1-p,1.6)*.45
  }
  const src=ac.createBufferSource(), filter=ac.createBiquadFilter()
  src.buffer=b;filter.type='bandpass';filter.Q.value=.88
  filter.frequency.setValueAtTime(5200,ac.currentTime);filter.frequency.exponentialRampToValueAtTime(940,ac.currentTime+.28)
  src.connect(filter).connect(ac.destination);src.start()
}

export function film(){
  const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType})
  const view=new T.OrthographicCamera(-1,1,1,-1,0,2),screen=new T.Scene()
  const u={frame:{value:target.texture},impact:{value:0},paper:{value:0},time:{value:0}}
  const mat=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:u,
    vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 st;uniform sampler2D frame;uniform float impact,paper,time;
      void main(){
        float noise=fract(52.982*fract(dot(gl_FragCoord.xy+fract(time)*17.,vec2(.06711,.00584))))-.5;
        vec3 col=texture2D(frame,st).rgb;
        float contrast=1.-1.39*dot(st-.5,st-.5);
        vec2 dx=vec2(.004,.0071);
        vec3 sparks=texture2D(frame,st+dx).rgb+texture2D(frame,st-dx).rgb
          +texture2D(frame,st+vec2(-dx.x,dx.y)).rgb+texture2D(frame,st+vec2(dx.x,-dx.y)).rgb;
        col+=.105*max(vec3(0.),sparks*.25-.5);
        col=max(col*contrast-vec3(.003,.0035,.004),vec3(.0001));
        col=col*(1.04+col*.111)/(.91+col);
        float y=dot(col,vec3(.23,.69,.08));
        float red=smoothstep(.08,.3,col.r-col.g*1.7);
        if(paper>.0){
          float ink=smoothstep(.014,.45,y);
          vec3 printColor=vec3(1.,.98,.91)*(.9-.58*ink+noise*.14);
          col=mix(printColor,vec3(.63,.004,.003),red*.87)*paper;
        }
        if(impact>.0) col=mix(vec3(step(y,.115)),vec3(.97,0.,.003),step(.36,red));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=noise*.019;
      }`
  })
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
  let firstImpact=-1, firstPaper=-1, frames=-1
  function flicker(){
    frames=0;firstPaper=-1;rustle()
  }
  return {target,flicker,
    draw(r:T.WebGLRenderer,t:number){
      // A queued RAF timestamp can predate the keypress by hundreds of ms
      // after loading or audio unlock. Time each phase from its first draw.
      const now=performance.now()
      if(frames===0)firstImpact=now
      const hit=frames===0 || (frames===1 && now-firstImpact<35)
      u.impact.value=hit?1:0
      if(hit)frames++
      else if(frames>0){firstPaper=now;frames=-1}
      const age=now-firstPaper
      u.paper.value=firstPaper>=0 && age<200 ? .89+.11*Math.sin(age*.14) : 0
      u.time.value=t
      r.setRenderTarget(null);r.render(screen,view)
    }
  }
}

