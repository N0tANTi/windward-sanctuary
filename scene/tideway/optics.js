import * as T from 'three';

export const waterPass={value:0};
export const opticalUniforms={
  reflection:{value:null},transmission:{value:null},bottomDepth:{value:null},
  mirrorVP:{value:new T.Matrix4()},resolution:{value:new T.Vector2()},
  clipRange:{value:new T.Vector2()},mirrorLevel:{value:0}
};

export function waterOptics(renderer,scene,surface,effects,sky){
  const reflection=new T.WebGLRenderTarget(1,1);
  const below=new T.WebGLRenderTarget(1,1);
  below.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  const mirror=new T.PerspectiveCamera(),look=new T.Vector3(),up=new T.Vector3();
  const u=opticalUniforms;
  u.reflection.value=reflection.texture;u.transmission.value=below.texture;u.bottomDepth.value=below.depthTexture;
  return {
    reflectionCoverage(){
      const pixels=new Uint8Array(reflection.width*reflection.height*4);
      renderer.readRenderTargetPixels(reflection,0,0,reflection.width,reflection.height,pixels);
      let actorPixels=0;
      for(let i=3;i<pixels.length;i+=4)if(pixels[i]>8&&pixels[i]<125)actorPixels++;
      return actorPixels;
    },
    resize(w,h){
      u.resolution.value.set(w,h);
      reflection.setSize(Math.ceil(w*.65),Math.ceil(h*.65));below.setSize(Math.ceil(w*.72),Math.ceil(h*.72));
    },
    draw(cam,level){
      surface.visible=false;effects.visible=false;sky.visible=false;cam.updateMatrixWorld();
      u.clipRange.value.set(cam.near,cam.far);u.mirrorLevel.value=level;
      waterPass.value=-1;renderer.setRenderTarget(below);renderer.render(scene,cam);
      mirror.copy(cam,false);
      mirror.position.y=2*level-cam.position.y;
      cam.getWorldDirection(look);look.y*=-1;
      up.set(0,1,0).applyQuaternion(cam.quaternion);up.y*=-1;
      mirror.up.copy(up);mirror.lookAt(look.add(mirror.position));mirror.updateMatrixWorld();
      u.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      sky.visible=true;sky.position.copy(mirror.position);
      waterPass.value=1;renderer.setRenderTarget(reflection);renderer.render(scene,mirror);
      sky.position.copy(cam.position);surface.visible=true;effects.visible=true;
      waterPass.value=0;renderer.setRenderTarget(null);
    }
  };
}
