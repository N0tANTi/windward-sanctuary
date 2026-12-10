import * as T from 'three';

// The stills, movie and live player pass through the same display-space finish.
export function finish(renderer){
  const target=new T.WebGLRenderTarget(1,1,{samples:4,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  const uniforms={picture:{value:target.texture},stepUV:{value:new T.Vector2()},frame:{value:0}};
  const mat=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,
    vertexShader:`varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 U;uniform sampler2D picture;uniform vec2 stepUV;uniform float frame;
    float luma(vec3 c){return dot(c,vec3(.23,.68,.09));}
    vec3 bright(vec2 uv){vec3 c=texture2D(picture,uv).rgb;float v=max(max(c.r,c.g),c.b);return c*smoothstep(.83,.99,v);}
    void main(){
      vec3 c=texture2D(picture,U).rgb;float y=luma(c);
      vec3 halo=vec3(0.);
      for(int i=0;i<8;i++){
        float a=float(i)*.785398;vec2 dir=vec2(cos(a),sin(a))*stepUV;
        halo+=.65*bright(U+dir*3.5)+.35*bright(U+dir*8.5);
      }
      c+=halo*.0072;
      float shade=1.-smoothstep(.18,.77,y),sun=smoothstep(.52,.95,y);
      c=(c-.44)*1.10+.44;
      c=mix(vec3(luma(c)),c,1.14);
      c+=shade*vec3(-.009,.003,.011)+sun*vec3(.018,.008,-.003);
      vec2 xy=gl_FragCoord.xy+vec2(mod(frame,37.),mod(frame,19.))*17.;
      float grain=fract(52.9829189*fract(dot(xy,vec2(.06711056,.00583715))))-.5;
      c+=grain*(.010+.008*sun);
      c*=1.-.041*dot(U-.5,U-.5);
      gl_FragColor=vec4(clamp(c,0.,1.),1.);
    }`});
  const screen=new T.Scene();screen.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
  const camera=new T.Camera();
  return {resize(w,h){target.setSize(w,h);uniforms.stepUV.value.set(1/w,1/h);},
    draw(scene,cam,t){renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(null);
      uniforms.frame.value=Math.floor(t*60+.001);renderer.render(screen,camera);}};
}
