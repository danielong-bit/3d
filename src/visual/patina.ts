import * as T from 'three'

// World-space runoff breaks up the repeating PBR tiles and darkens footing seams.
// Apply after the paper projection hook, retaining each material's original program.
export function weatheredStone(scene:T.Scene, detail:T.Texture) {
  const seen=new Set<T.MeshStandardMaterial>()
  scene.traverse(object=>{
    if(!(object instanceof T.Mesh))return
    const mat=object.material
    if(mat instanceof T.MeshStandardMaterial&&mat.normalMap){
      object.castShadow=true;object.receiveShadow=true
    }
    if(!(mat instanceof T.MeshStandardMaterial)||!mat.normalMap||seen.has(mat))return
    seen.add(mat)
    const previous=mat.onBeforeCompile, key=previous.toString()
    mat.customProgramCacheKey=()=>key+'-runoff'
    mat.onBeforeCompile=(s,r)=>{
      previous.call(mat,s,r)
      s.uniforms.grit={value:detail}
      s.vertexShader='varying vec3 stoneP;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nstoneP=(modelMatrix*vec4(position,1.)).xyz;')
      s.fragmentShader='varying vec3 stoneP;uniform sampler2D grit;\n'+s.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 surface=vec2(stoneP.x+stoneP.z,stoneP.y);
        vec2 patina=vec2(texture2D(grit,surface*vec2(.42,.216)).g,
                         texture2D(grit,surface*vec2(1.68,.36)+.37).g);
        float micro=texture2D(grit,surface*4.3).r;
        float deposits=texture2D(grit,surface*vec2(.96,.118)+.1*patina.y).g;
        float age=smoothstep(.068,.162,patina.x*.36+patina.y*.37+micro*.15+deposits*.12);
        float grime=smoothstep(.04,.64,stoneP.y+patina.y*.94);
        float damp=mix(.21,1.,age)*(.35+.65*grime);
        diffuseColor.rgb*=mix(vec3(.29,.34,.26),vec3(1.4,1.45,1.46),damp);
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+patina.x*.45-.092,.15,.93);
      `).replace('#include <fog_fragment>',`
        float upFace=max(0.,(vec4(normal,0.)*viewMatrix).y);
        float recess=smoothstep(.024,.64,stoneP.y+.19);
        float lane=smoothstep(14.7,16.5,-stoneP.z);
        float occlusion=mix(.205,1.,recess)*mix(.56,1.,damp);
        float eaves=1.-.56*smoothstep(2.13,3.,stoneP.y)*(1.-smoothstep(3.2,3.5,stoneP.y));
        float streak=smoothstep(.065,.136,deposits*.57+.43*micro);
        gl_FragColor.rgb*=occlusion*eaves*mix(1.,.49,lane)*(.66+.49*streak);
        gl_FragColor.rgb+=vec3(.001,.0018,.0023)*pow(streak,8.)*smoothstep(0.,1.,age);
        gl_FragColor.rgb+=vec3(.008,.011,.015)*grime*(1.-lane);
        float rimLight=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
        gl_FragColor.rgb+=vec3(.027,.044,.063)*rimLight*damp*(1.-.63*lane);
        gl_FragColor.rgb+=vec3(.013,.02,.029)*damp*grime*(.2+.8*upFace);
        float lowMist=1.-smoothstep(.25,2.6,stoneP.y);
        float f=smoothstep(fogNear,fogFar,vFogDepth);
        vec3 beam=fogColor*mix(.62,1.17,smoothstep(.7,5.,stoneP.y));
        // Keep depth in receding rooftops rather than saturating all at the same grey.
        beam+=vec3(.012,.018,.021)*lowMist;
        float extinction=(.375+.365*lowMist)*f*f*f+.097*f;
        gl_FragColor.rgb=mix(gl_FragColor.rgb,beam,min(extinction,.92));
      `)
    }
  })
}

// A bounded light cone evaluated from the viewer through the rain, fading at
// its edges. Depth testing keeps foreground silhouettes in front of the beam.
export function backscatter(scene:T.Scene){
  const intensity={value:0}
  const beam=new T.Mesh(new T.PlaneGeometry(3.8,3.45),new T.ShaderMaterial({
    uniforms:{intensity},transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 v;uniform float intensity;
      void main(){
        vec2 d=v-vec2(.73,.582);
        float lengthAlong=dot(d,vec2(-.77,-.64));
        float across=dot(d,vec2(.64,-.77));
        float z=max(0.,lengthAlong);
        float w=.038+.188*z;
        float edge=exp(-across*across/(w*w))*(1.-smoothstep(.13,.72,z));
        float shine=edge*smoothstep(-.09,.01,lengthAlong)/(1.+7.*z);
        float halo=exp(-length(d)*12.);
        gl_FragColor=vec4(vec3(1.,.42,.17)*(shine*1.22+halo*.44),intensity);
      }`
  }))
  beam.position.set(0,1.84,-18.85)
  scene.add(beam)
  return intensity
}

