import * as T from 'three'

// The mirror camera draws the actual façades, alley, lanterns and sky in linear light.
// Stone and water share the same plane so there is no z fighting at puddle edges.
export function floodedRoad(scene:T.Scene, stone:T.MeshStandardMaterial, lamp:T.PointLight) {
  const mirror = new T.PerspectiveCamera()
  const rt = new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType})
  const vp = new T.Matrix4()
  const u = {
    reflection:{value:rt.texture}, vp:{value:vp}, clock:{value:0}, lightPos:{value:lamp.position},
    held:{value:0}, albedo:{value:stone.map}, normals:{value:stone.normalMap}, orm:{value:stone.roughnessMap},
    fogTint:{value:scene.fog!.color}, fogEnd:{value:(scene.fog as T.Fog).far},
  }
  const road = new T.Mesh(new T.PlaneGeometry(10,44), new T.ShaderMaterial({
    uniforms:u,
    vertexShader:`
      varying vec3 wp; varying vec4 proj;
      uniform mat4 vp;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        wp=p.xyz; proj=vp*p;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 wp; varying vec4 proj;
      uniform sampler2D albedo,normals,orm,reflection;
      uniform float clock,held,fogEnd;
      uniform vec3 lightPos,fogTint;
      float hash(vec2 p){
        vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      vec3 drops(vec2 p,float t){
        vec2 id=floor(p);
        float start=hash(id);
        float age=fract(start+t);
        vec2 d=fract(p)-.5+.28*(vec2(hash(id+floor(t+start)),hash(id.yx+3.))-.5);
        float r=length(d),delta=r-.32*age;
        float ring=(.08+.92*smoothstep(.49,.82,hash(id+33.)))*cos(87.*delta)*exp(-abs(delta)*20.)*(1.-age);
        return vec3(d/(.02+r)*ring,abs(ring));
      }
      void main(){
        vec2 p=wp.xz*vec2(1.,-1.), st=p/3.2;
        vec3 base=texture2D(albedo,st).rgb;
        vec3 data=texture2D(orm,st).rgb;
        vec2 b=texture2D(normals,st).xy*2.-1.;
        vec2 fine=texture2D(normals,st*2.83+.16).xy*2.-1.;
        vec3 rip=drops(p*2.6,clock*1.36)+drops(p*3.7+1.4,clock*1.78);
        float pool=smoothstep(.34,.65,.49*noise(p*1.26)+.29*noise(p*5.)+.22*noise(p*18.)+.135-data.g*.47);
        float wet=mix(.054,.94,pool)*(.04+.96*data.b);
        vec2 n=b*mix(.43,.061,pool)+.029*fine+.19*rip.xy;
        n+=.029*vec2(noise(p*11.+clock*.6),noise(p.yx*16.-clock*.7))-.0145;
        vec3 eye=cameraPosition-wp;
        float dist=length(eye); eye/=dist;
        vec3 normal=normalize(vec3(n.x,1.,-n.y));
        float fres=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
        vec2 uv=proj.xy/proj.w*.5+.5;
        vec2 q=uv+n*vec2(.184,.586)*min(1.,5./dist);
        vec2 blur=vec2(.0008,.0025)*(1.8-wet);
        vec3 refl=.48*texture2D(reflection,q).rgb+
          .26*(texture2D(reflection,q+blur).rgb+texture2D(reflection,q-blur).rgb);
        vec3 L=lightPos-wp;
        float attenuation=held/(1.+dot(L,L));
        float gloss=pow(max(0.,dot(normal,normalize(eye+normalize(L)))),72.);
        float gutter=1.-smoothstep(1.1,2.98,abs(p.x));
        vec3 lit=vec3(.09,.11,.138)*(.45+.55*gutter)+vec3(2.1,.35,.098)*attenuation;
        vec3 col=base*lit*(1.-.42*wet)*(.4+.6*data.r);
        col+=vec3(.52,.071,.018)*gloss*attenuation;
        vec2 lightPatch=L.xz+vec2(0.,-1.97);
        float bounce=exp(-dot(lightPatch*vec2(.81,.6),lightPatch*vec2(.81,.6)));
        col+=base*vec3(1.02,.204,.055)*bounce*held*(.42+wet*.46);
        col+=vec3(.034,.004,.001)*bounce*wet*held;
        col*=.74+.31*noise(p*35.);
        // Low, stretched highlights under the red fixtures survive breaks in the water.
        vec3 hot=max(vec3(0.),refl-.22);
        vec3 wash=texture2D(reflection,q+vec2(0.,.021)).rgb+texture2D(reflection,q-vec2(0.,.021)).rgb;
        col+=vec3(.194,.027,.007)*max(0.,wash.r-wash.g*1.94)*(.12+wet);
        float streak=smoothstep(.19,.99,noise(p*vec2(7.,64.)));
        col+=vec3(.048,.075,.108)*pow(streak,3.)*wet*gutter;
        col*=1.-.55*smoothstep(14.,17.,p.y);
        col+=hot*vec3(.72,.16,.058);
        col+=refl*mix(.67,1.16,noise(p*vec2(41.,94.)))*(.045+.8*wet+.129*fres)*(.54+.46*gutter);
        col+=rip.z*(vec3(.039,.058,.084)+refl*.64);
        col*=.42+.58*data.b;
        float catShadow=exp(-length((p-vec2(-.78,17.97))*vec2(4.,8.))*2.);
        float paperShadow=exp(-length((p-vec2(.17,18.69))*vec2(2.,7.))*2.);
        col*=1.-.95*max(catShadow,paperShadow);
        col=mix(col,fogTint,smoothstep(7.,fogEnd,dist)*.53);
        gl_FragColor=vec4(col,1.);
      }`
  }))
  road.rotation.x=-Math.PI/2; road.position.z=-12;scene.add(road)
  return {
    resize(w:number,h:number){rt.setSize(Math.ceil(w*.65),Math.ceil(h*.65))},
    draw(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,t:number){
      u.clock.value=t;u.held.value=lamp.intensity*.21
      mirror.projectionMatrix.copy(camera.projectionMatrix)
      mirror.position.copy(camera.position);mirror.position.y*=-1
      mirror.rotation.set(-camera.rotation.x,camera.rotation.y,0,'YXZ')
      mirror.updateMatrixWorld()
      vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
      road.visible=false
      renderer.setRenderTarget(rt)
      renderer.render(scene,mirror)
      road.visible=true
    }
  }
}

