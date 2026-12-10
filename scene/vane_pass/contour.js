import * as T from 'three';

// A one-pixel ink key on the near side of a depth break keeps wings and rock
// silhouettes legible. Second differences leave a slowly receding floor alone.
export function contourPass(renderer,cam){
  const target=new T.WebGLRenderTarget(1,1,{samples:4,depthBuffer:true});
  target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,
    uniforms:{colour:{value:target.texture},depthMap:{value:target.depthTexture},pixel:{value:new T.Vector2()},
      nearZ:{value:cam.near},farZ:{value:cam.far}},
    vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 st;uniform sampler2D colour,depthMap;uniform vec2 pixel;uniform float nearZ,farZ;
    float dist(vec2 p){return nearZ*farZ/(farZ-texture2D(depthMap,p).r*(farZ-nearZ));}
    float split(float c,float l,float r){return max(l+r-2.*c,0.)/max(c,1.);}
    void main(){vec3 c=texture2D(colour,st).rgb;float d=dist(st);
      float edge=max(split(d,dist(st+vec2(pixel.x,0.)),dist(st-vec2(pixel.x,0.))),
                     split(d,dist(st+vec2(0.,pixel.y)),dist(st-vec2(0.,pixel.y))));
      float mark=smoothstep(.024,.13,edge)*(1.-.9*smoothstep(30.,290.,d));
      gl_FragColor=vec4(mix(c,c*vec3(.48,.39,.45)+vec3(.045,.018,.032),mark*.86),1.);
    }`});
  const stage=new T.Scene(),eye=new T.Camera();
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material);mesh.frustumCulled=false;stage.add(mesh);
  return {resize(){
    const size=renderer.getDrawingBufferSize(new T.Vector2());target.setSize(size.x,size.y);
    const width=Math.max(.9,Math.min(1.55,size.y/770));material.uniforms.pixel.value.set(width/size.x,width/size.y);
  },draw(scene){
    renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(stage,eye);
  }};
}
