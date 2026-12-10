import * as T from 'three';

const fullscreen='varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}';
const luminance='float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}';

export function finish(renderer){
  const image=new T.WebGLRenderTarget(1,1,{samples:4});
  image.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  const bloom=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
  const u={picture:{value:image.texture},depthMap:{value:image.depthTexture},glow:{value:bloom.texture},
    texel:{value:new T.Vector2()},bloomStep:{value:new T.Vector2()},currentInverse:{value:new T.Matrix4()},
    lastVP:{value:new T.Matrix4()},riderShift:{value:new T.Vector3()},graded:{value:1},frame:{value:0}};
  function shader(body){return new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,
    vertexShader:fullscreen,fragmentShader:'varying vec2 U;uniform sampler2D picture;uniform vec2 texel;'+luminance+body});}
  // A low-resolution bright pass gives sunlit stone and spray a soft, wide halo.
  const extract=shader(`void main(){
    vec3 c=vec3(0.);
    for(int i=0;i<4;i++)for(int j=0;j<4;j++){
      vec3 p=texture2D(picture,U+(vec2(float(i),float(j))-1.5)*texel*2.).rgb;
      c+=p*smoothstep(.66,.95,luma(p))*.0625;
    }
    gl_FragColor=vec4(c,1.);}`);
  const finishMat=shader(`uniform sampler2D depthMap,glow;uniform mat4 currentInverse,lastVP;
    uniform vec3 riderShift;uniform vec2 bloomStep;uniform float frame,graded;
    void main(){
      vec4 center=texture2D(picture,U);
      float depth=texture2D(depthMap,U).r,actor=1.-smoothstep(.30,.82,center.a);
      vec4 p=currentInverse*vec4(U*2.-1.,depth*2.-1.,1.);p/=p.w;
      p.xyz-=actor*riderShift;
      vec4 previous=lastVP*p;
      vec2 velocity=U-(previous.xy/previous.w*.5+.5);
      velocity*=min(1.,9./max(.01,length(velocity/texel)));
      vec3 c=center.rgb;float sum=1.;
      for(int i=0;i<8;i++){
        float f=(float(i)+.5)/8.-.5;vec2 uv=clamp(U+velocity*f,0.,1.);
        vec4 sampleColor=texture2D(picture,uv);
        float d=texture2D(depthMap,uv).r;
        float sameDepth=1.-smoothstep(.00024,.0018,abs(d-depth));
        float weight=(.93-.56*abs(f))*(1.-smoothstep(.20,.65,abs(sampleColor.a-center.a)))*sameDepth;
        c+=sampleColor.rgb*weight;sum+=weight;
      }
      c/=sum;
      if(graded>.5){
        vec3 glaze=vec3(0.);float total=0.;
        for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){
          vec2 q=vec2(float(i),float(j));float w=exp(-dot(q,q)*.39);
          glaze+=texture2D(glow,U+q*bloomStep*1.45).rgb*w;total+=w;
        }
        glaze/=total;
        // Smooth small variations within a colour area while retaining hard silhouettes.
        vec3 pigment=c;float weight=1.;
        for(int i=0;i<4;i++){
          vec2 off=i<2?vec2(i==0?-1.:1.,.36):vec2(.35,i==2?-1.:1.);
          vec3 v=texture2D(picture,U+off*texel*1.60).rgb;
          float w=.25*(1.-smoothstep(.022,.098,length(v-c)));pigment+=v*w;weight+=w;
        }
        c=mix(c,pigment/weight,.45);
        float y=luma(c),sun=smoothstep(.40,.91,y),shade=1.-smoothstep(.10,.53,y);
        float sky=smoothstep(.44,.76,y)*smoothstep(.08,.31,c.b-c.r);
        float blue=smoothstep(.012,.35,c.b-c.r)*smoothstep(.0,.22,c.b-c.g)*(1.-smoothstep(.44,.72,y));
        c.g+=blue*.056;c.b-=blue*.022;
        c*=mix(vec3(.79,.90,.96),vec3(1.095,1.042,.953),smoothstep(.085,.78,y));
        c+=vec3(-.010,.004,.008)*shade+vec3(.039,.026,.004)*sun+sky*vec3(.0,-.018,.048);
        c=mix(vec3(luma(c)),c,1.09-.18*sun);
        c+=glaze*vec3(.22,.177,.115)*(1.-.38*c);
        c=mix(c,vec3(1.,.979,.914),.21*smoothstep(.75,1.04,luma(c)));
        float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy+mod(frame,29.)*13.,vec2(.06711056,.00583715))))-.5;
        c+=grain*(.008+.011*sun);
      }
      gl_FragColor=vec4(clamp(c,0.,1.),1.);}`);
  const screen=new T.Scene(),quad=new T.Mesh(new T.PlaneGeometry(2,2),finishMat),camera=new T.Camera();
  screen.add(quad);
  return {resize(w,h){
    image.setSize(w,h);const bw=Math.ceil(w/8),bh=Math.ceil(h/8);
    bloom.setSize(bw,bh);u.texel.value.set(1/w,1/h);u.bloomStep.value.set(1/bw,1/bh);
  },draw(scene,cam,last,shift,t,graded){
    u.frame.value=Math.floor(t*60+.001);u.graded.value=Number(graded);
    u.currentInverse.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);
    u.lastVP.value.multiplyMatrices(last.projectionMatrix,last.matrixWorldInverse);u.riderShift.value.copy(shift);
    renderer.setRenderTarget(image);renderer.render(scene,cam);
    if(graded){quad.material=extract;renderer.setRenderTarget(bloom);renderer.render(screen,camera);}
    quad.material=finishMat;renderer.setRenderTarget(null);renderer.render(screen,camera);
  }};
}
