import * as T from 'three';

const fullscreen=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;

// Evaluate the shutter from camera poses, so a seek renders exactly the same exposure.
export function optics(renderer,scene,camera,atmosphere) {
  // Keep a single depth sample for the nursery cut's coastline and cloud layers.
  const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:__NURSERY__?0:2});
  target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  const glow=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
  const passScene=new T.Scene(),passCamera=new T.Camera();
  const highlights=new T.ShaderMaterial({vertexShader:fullscreen,depthTest:false,depthWrite:false,
    uniforms:{film:{value:target.texture},stepUV:{value:new T.Vector2()}},
    fragmentShader:`varying vec2 v;uniform sampler2D film;uniform vec2 stepUV;
      void main(){vec3 sum=vec3(0.);float norm=0.;
        for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
          vec2 d=vec2(i,j);float weight=exp(-dot(d,d)*.34);
          vec3 c=texture2D(film,v+stepUV*d).rgb;float l=max(c.r,max(c.g,c.b));
          sum+=c*smoothstep(.65,2.8,l)*weight;norm+=weight;
        }gl_FragColor=vec4(sum/norm,1.);}`});
  const uniforms={film:{value:target.texture},depth:{value:target.depthTexture},glow:{value:glow.texture},
    inverseVP:{value:new T.Matrix4()},previousVP:{value:new T.Matrix4()},aspect:{value:1},time:{value:0}};
  const finish=new T.ShaderMaterial({vertexShader:fullscreen,uniforms,depthWrite:false,depthTest:false,
    fragmentShader:`varying vec2 v;uniform sampler2D film,depth,glow;uniform mat4 inverseVP,previousVP;uniform float aspect,time;
      void main(){
        float d=texture2D(depth,v).r;
        vec4 w=inverseVP*vec4(v*2.-1.,d*2.-1.,1.);w/=w.w;
        vec4 old=previousVP*w;vec2 flow=(v-(old.xy/max(.01,old.w)*.5+.5));
        float speed=length(flow*vec2(aspect,1.));flow*=min(1.,mix(.024,.008,smoothstep(.9991,1.,d))/max(speed,.00001));
        vec3 col=texture2D(film,v).rgb;float sum=1.;
        for(int i=0;i<10;i++){
          float t=(float(i)+.5)/10.-.5;vec2 p=clamp(v+t*flow,0.,1.);
          float dz=abs(texture2D(depth,p).r-d);
          float weight=exp(-t*t*4.)/(1.+1100.*dz);
          col+=texture2D(film,p).rgb*weight;sum+=weight;
        }
        col/=sum;vec3 bloom=vec3(0.);
        for(int i=0;i<8;i++){float a=float(i)*.785398; bloom+=texture2D(glow,v+vec2(cos(a)/aspect,sin(a))*.008).rgb;}
        col+=bloom*.019;
        float l=dot(col,vec3(.2126,.7152,.0722));
        col=mix(vec3(l),col,1.07)*vec3(1.015,.996,1.017);
        col*=1.-.13*smoothstep(.22,.72,length(v-.5));gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy+mod(floor(time*60.),19.),vec2(.06711056,.00583715))))-.5;
        gl_FragColor.rgb+=grain*.005;
      }`});
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),highlights);passScene.add(quad);
  const prevCamera=new T.PerspectiveCamera();
  return (w,h,t,pose,shotStart=0)=>{
    if(target.width!==w||target.height!==h){
      target.setSize(w,h);glow.setSize(Math.max(1,w>>3),Math.max(1,h>>3));
      highlights.uniforms.stepUV.value.set(2.75/w,2.75/h);
    }
    camera.updateMatrixWorld();prevCamera.aspect=camera.aspect;prevCamera.near=camera.near;prevCamera.far=camera.far;
    pose(prevCamera,Math.max(shotStart,t-.016));prevCamera.updateMatrixWorld();
    uniforms.inverseVP.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
    uniforms.previousVP.value.multiplyMatrices(prevCamera.projectionMatrix,prevCamera.matrixWorldInverse);
    uniforms.aspect.value=w/h;uniforms.time.value=t;
    renderer.setRenderTarget(target);renderer.render(scene,camera);
    const film=atmosphere?atmosphere(target,camera,uniforms.previousVP.value,t):target.texture;
    highlights.uniforms.film.value=film;uniforms.film.value=film;
    quad.material=highlights;renderer.setRenderTarget(glow);renderer.render(passScene,passCamera);
    quad.material=finish;renderer.setRenderTarget(null);renderer.render(passScene,passCamera);
  };
}
