import * as T from 'three';
export const sunlight={sunDepth:{value:null},sunMatrix:{value:new T.Matrix4()}};
export const sunDirection=new T.Vector3(.64,.68,.32).normalize();
export const shadowGL=`
uniform sampler2D sunDepth;uniform mat4 sunMatrix;
const vec3 keyDir=normalize(vec3(.64,.68,.32));
float sunSeen(vec3 w){
  vec4 projection=sunMatrix*vec4(w,1.);vec3 q=.5+.5*projection.xyz/projection.w;
  if(min(min(q.x,q.y),1.-max(q.x,q.y))<.001||q.z<0.||q.z>1.)return 1.;
  return step(q.z-.001,texture2D(sunDepth,q.xy).r);
}
float solidShadow(vec3 w){
  vec4 clip=sunMatrix*vec4(w,1.);
  vec3 q=clip.xyz/clip.w*.5+.5;
  if(min(min(q.x,q.y),1.-max(q.x,q.y))<.001||q.z<0.||q.z>1.)return 0.;
  float occluded=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    float depth=texture2D(sunDepth,q.xy+vec2(float(i),float(j))*.00043).x;
    occluded+=step(depth+.00074,q.z);
  }
  return occluded/9.;
}`;
export function bakeSun(renderer,scene){
  const size=4096;
  const target=new T.WebGLRenderTarget(size,size,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
  target.depthTexture=new T.DepthTexture(size,size,T.UnsignedIntType);
  const center=new T.Vector3(54,6,-10),camera=new T.OrthographicCamera(-105,105,82,-82,.5,330);
  camera.position.copy(center).addScaledVector(sunDirection,155);
  camera.lookAt(center);camera.updateMatrixWorld();
  sunlight.sunMatrix.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const depthMaterial=new T.MeshDepthMaterial({side:T.DoubleSide});
  scene.overrideMaterial=depthMaterial;
  renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);
  scene.overrideMaterial=null;depthMaterial.dispose();sunlight.sunDepth.value=target.depthTexture;
  return target;
}
