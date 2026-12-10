import * as T from 'three';

// Use a heavy nib for silhouettes and a narrower nib for changes of pigment.
export function contourPass(renderer,cam,film){
  const target=new T.WebGLRenderTarget(1,1,{samples:4,depthBuffer:true});
  const shutter=film?new T.WebGLRenderTarget(1,1,{depthBuffer:false}):null;
  target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,
    uniforms:{colour:{value:target.texture},depthMap:{value:target.depthTexture},pixel:{value:new T.Vector2()},
      nearZ:{value:cam.near},farZ:{value:cam.far},gust:{value:0},clock:{value:0},early:{value:null},blend:{value:0}},
    vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 st;uniform sampler2D colour,depthMap,early;uniform vec2 pixel;uniform float nearZ,farZ,gust,clock,blend;
    float dist(vec2 p){return nearZ*farZ/(farZ-texture2D(depthMap,p).r*(farZ-nearZ));}
    float split(float c,float l,float r){return max(l+r-2.*c,0.)/max(c,1.);}
    void main(){vec3 c=texture2D(colour,st).rgb;float d=dist(st);
      vec2 nib=pixel*mix(1.48,.64,smoothstep(16.,210.,d));
      float edge=max(split(d,dist(st+vec2(nib.x,0.)),dist(st-vec2(nib.x,0.))),
                     split(d,dist(st+vec2(0.,nib.y)),dist(st-vec2(0.,nib.y))));
      float mark=smoothstep(.014,.085,edge)*(1.-.54*smoothstep(80.,420.,d));
      vec3 neighbor=texture2D(colour,st+pixel*.72).rgb;
      float key=smoothstep(.12,.30,dot(c-neighbor,vec3(.30,.54,.16)))*(1.-smoothstep(100.,300.,d));
      vec3 pen=mix(vec3(.095,.090,.122),c*.55,smoothstep(25.,400.,d)*.68);
      float phosphor=smoothstep(.70,.90,c.g)*smoothstep(.13,.34,c.g-c.r)*smoothstep(.55,.75,c.b);
      vec3 result=mix(c,pen,max(mark*.95,key*.72)*(1.-phosphor*.90));
      vec2 v=st-vec2(.50,.56);
      float angle=(atan(v.y,v.x)+3.14159)*11.9,cell=floor(angle);
      float dice=fract(sin(cell*29.13)*4375.54);
      float rim=max(abs(v.x)*2.,abs(v.y)*1.68);
      float tip=smoothstep(.64+dice*.17,.98,rim);
      float dash=(1.-smoothstep(.016,.07,abs(fract(angle)-.47)))*tip*step(.42,dice);
      float phase=fract(rim*1.85-clock*(1.6+1.3*dice)+dice*9.);
      float sweep=smoothstep(.04,.23,phase)*(1.-smoothstep(.61,.99,phase));
      result=mix(result,mix(vec3(.16,.13,.16),vec3(.99,.85,.67),step(.72,dice)),dash*sweep*gust*.77);
      if(blend>.0)result=mix(result,texture2D(early,st).rgb,blend);
      gl_FragColor=vec4(result,1.);
    }`});
  const stage=new T.Scene(),eye=new T.Camera();
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material);mesh.frustumCulled=false;stage.add(mesh);
  return {resize(){
    const size=renderer.getDrawingBufferSize(new T.Vector2());target.setSize(size.x,size.y);
    shutter?.setSize(size.x,size.y);
    const width=Math.max(1.12,Math.min(2.5,size.y/505));material.uniforms.pixel.value.set(width/size.x,width/size.y);
  },draw(scene,gust,time,tap){
    material.uniforms.gust.value=gust;
    material.uniforms.clock.value=time;
    material.uniforms.early.value=tap===2?shutter.texture:null;material.uniforms.blend.value=tap===2?.5:0;
    renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(tap===1?shutter:null);renderer.render(stage,eye);
  }};
}
