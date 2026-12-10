import * as T from 'three';
import {clamp,ease,seeded,V} from './ink.js';

// Hand-cut letter outlines in a common 60 × 84 cell; inner loops make counters.
const letters={
  B:['0,4 34,0 51,7 55,23 48,37 58,44 58,62 45,78 3,84','18,18 19,34 32,30 36,22 32,16','20,49 21,64 36,59 39,49 33,45'],
  O:['0,24 13,5 40,0 55,10 59,49 49,72 27,82 7,72','18,29 21,58 29,62 40,54 40,26 34,18 25,19'],
  M:['1,79 3,4 19,0 33,31 45,2 63,0 68,78 47,82 46,43 34,61 22,44 23,79'],
  K:['2,3 21,1 19,34 42,1 65,0 39,39 62,74 41,83 21,51 20,78 0,83'],
  R:['1,5 36,0 52,8 55,29 43,44 61,74 40,82 23,53 21,78 2,83','20,19 20,37 32,31 36,21 31,17'],
  A:['0,80 17,5 40,0 64,77 43,82 39,63 23,65 19,81','26,47 36,45 30,24'],
  '!':['5,2 27,0 19,51 7,55','5,65 22,62 21,78 4,82']
};
function texture(width,height,paint){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  paint(canvas.getContext('2d'));
  const map=new T.CanvasTexture(canvas);map.anisotropy=4;return map;
}
function wordMap(word){
  const map=texture(768,384,ctx=>{
    const path=new Path2D(),widths={M:67,'!':26};
    let x=0;
    for(const [i,ch] of [...word].entries()){
      const letter=new Path2D();
      for(const loop of letters[ch]){
        loop.split(' ').forEach((point,j)=>{
          const [px,py]=point.split(',').map(Number);
          if(j)letter.lineTo(px,py);else letter.moveTo(px,py);
        });letter.closePath();
      }
      const matrix=new DOMMatrix().translate(x,[2,-2,1,-4,0][i%5]).rotate([0,-4,1,3,-7][i%5]);
      path.addPath(letter,matrix);x+=(widths[ch]??57)+3;
    }
    ctx.translate(378,195);ctx.rotate(-.12);const scale=Math.min(2.35,615/x);
    ctx.scale(scale,scale);ctx.transform(1,0,-.16,1,0,0);ctx.translate(-x*.5,-41);
    ctx.lineJoin='round';ctx.strokeStyle='#271d2b';
    ctx.save();ctx.translate(5,8);ctx.lineWidth=10;ctx.stroke(path);ctx.fillStyle='#271d2b';ctx.fill(path,'evenodd');ctx.restore();
    ctx.lineWidth=9;ctx.strokeStyle='#fff2c6';ctx.stroke(path);
    ctx.lineWidth=5;ctx.strokeStyle='#271d2b';ctx.stroke(path);
    ctx.save();ctx.clip(path,'evenodd');ctx.fillStyle='#ffce45';ctx.fillRect(-10,-10,x+40,120);
    ctx.fillStyle='#fff2af';ctx.fillRect(-10,-10,x+40,26);ctx.fillStyle='#f17b25';ctx.fillRect(-10,51,x+40,55);
    ctx.fillStyle='#b93637';
    for(let y=52;y<90;y+=4)for(let col=-4;col<x+20;col+=4){
      ctx.beginPath();ctx.arc(col+(y%8?2:0),y,.44+(y-52)*.039,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  });
  map.colorSpace=T.SRGBColorSpace;return map;
}
function impactMap(cloud){
  return texture(512,512,ctx=>{
    const rand=seeded(cloud?881:519);ctx.translate(256,256);
    ctx.lineJoin='round';
    function star(tips,outer,inner,fill,stroke,width){
      ctx.beginPath();
      for(let i=0;i<tips*2;i++){
        const a=(i+.32*rand())*Math.PI/tips, r=(i%2?inner:outer)*(.72+.28*rand());
        const x=Math.cos(a)*r,y=Math.sin(a)*r*.88;i?ctx.lineTo(x,y):ctx.moveTo(x,y);
      }
      ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke();
    }
    if(!cloud){
      star(16,244,97,'#ff8235','#352333',8);star(12,166,64,'#ffd142','#ef6438',5);
      star(9,108,36,'#fff4bd','#fff4bd',3);
    }else{
      for(let i=0;i<11;i++){
        const a=i*2.39996,r=26+i*10,rad=37+27*rand(),x=r*Math.cos(a),y=r*Math.sin(a)*.8;
        ctx.beginPath();ctx.arc(x,y,rad,0,Math.PI*2);ctx.fillStyle=i%2?'#ad6958':'#dda070';ctx.fill();
        ctx.strokeStyle='#47323b';ctx.lineWidth=5;ctx.stroke();
        ctx.beginPath();ctx.arc(x-2,y-2,rad*.83,3.6,5.64);ctx.lineWidth=5;ctx.strokeStyle='#f3bf87';ctx.stroke();
        for(let j=0;j<16;j++){
          const dx=(rand()-.5)*1.5,dy=rand()*.83;
          if(dx*dx+dy*dy>.75)continue;
          ctx.beginPath();ctx.arc(x+dx*rad,y+dy*rad,1.7,0,Math.PI*2);ctx.fillStyle='#82504c';ctx.fill();
        }
      }
    }
  });
}
const names=['BOOM!','BAM!','KRAK!'];
let atlas;
function sprite(parent,map,order,depthTest=true){
  const material=new T.SpriteMaterial({map,transparent:true,depthWrite:false,depthTest,toneMapped:false});
  const obj=new T.Sprite(material);obj.renderOrder=order;parent.add(obj);return obj;
}
export function comicImpact(parent,titles){
  atlas??={words:names.map(wordMap),star:impactMap(false),cloud:impactMap(true)};
  const flash=sprite(parent,atlas.star,4),smoke=sprite(parent,atlas.cloud,3),word=sprite(titles,atlas.words[0],8,false);
  const local=V(0,0,0);
  return {hide(){flash.visible=smoke.visible=word.visible=false;},draw(age,hit,anchor,camera){
    const id=hit.target,fin=hit.terminal;
    local.copy(anchor).project(camera);
    if(local.z>1||local.z< -1||Math.abs(local.x)>1.3||Math.abs(local.y)>1.35)return;
    const depth=-camera.worldToLocal(anchor.clone()).z,span=2*depth*Math.tan(camera.fov*Math.PI/360);
    const f=clamp(age/(fin?.37:.21),0,1);
    if(f<1){
      flash.visible=true;flash.position.copy(anchor);
      const size=Math.min(span*(fin?.40:.19),fin?9.0:4.4)*(.32+1.02*ease(0,.23,f)-.39*ease(.46,1,f));
      flash.scale.setScalar(size);flash.material.rotation=(id%3-1)*.4;
      flash.material.opacity=1-ease(.63,1,f);flash.material.color.set(fin?'#ffffff':'#b4fff1');
    }
    if(!fin)return;
    if(age>.09&&age<.81){
      smoke.visible=true;smoke.position.copy(anchor);smoke.position.y+=1.5*age;
      smoke.scale.setScalar(Math.min(span*.38,9)*(.32+1.02*ease(.08,.64,age)));
      smoke.material.rotation=(id%3-1)*.55;smoke.material.opacity=ease(.09,.19,age)*(1-ease(.37,.81,age))*.92;
    }
    if(age<.052||age>.83)return;
    // Lettering follows the projected detonation with a slight outward rise.
    // Typeset in frame units to keep its silhouette legible throughout the dive.
    const side=id%2?-1:1,pop=.54+.58*ease(.052,.143,age)-.12*ease(.15,.25,age);
    const fade=1-ease(.60,.83,age),scale=.37*pop*(.86+.14*fade);
    const halfWidth=scale/camera.aspect;
    local.x=clamp(local.x+side*.123/camera.aspect,-.98+halfWidth,.98-halfWidth);
    local.y=clamp(local.y+.14+.24*age,-.70,.76);
    word.position.copy(local.unproject(camera));
    word.visible=true;word.material.map=atlas.words[id===9?0:id%3];
    word.material.opacity=fade;word.scale.set(span*scale,span*scale*.5,1);
    word.material.rotation=side*.066+.12*(1-ease(.052,.23,age));
  }};
}
