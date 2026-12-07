// Two sides of the same printed sheet. Every articulated facet retains its piece of this print.
const stock='#efe9d8', blackInk='#1b1d21', vermilion='#d73c30', ultramarine='#223a91';
const sheets={};
function canvasArt(w,h,draw){
  const el=document.createElement('canvas');el.width=w;el.height=h;
  draw(el.getContext('2d'),w,h);return el;
}
function spaced(d,s,x,y,size,gap,color){
  d.fillStyle=color;d.font='bold '+size+'px Consolas, monospace';d.textAlign='left';
  for(const ch of s){d.fillText(ch,x,y);x+=d.measureText(ch).width+gap}
}
function postCircle(d,x,y,r,color,words,angle=-.25){
  d.save();d.translate(x,y);d.rotate(angle);d.strokeStyle=color;d.fillStyle=color;
  for(const k of [1,.89,.51]){d.lineWidth=k===1?r*.029:r*.014;d.beginPath();d.arc(0,0,r*k,0,Math.PI*2);d.stroke()}
  d.font='bold '+r*.17+'px Consolas';d.textAlign='center';
  [...words].forEach((ch,i)=>{
    const a=-Math.PI/2+(i-(words.length-1)/2)*.168;
    d.save();d.translate(Math.cos(a)*r*.7,Math.sin(a)*r*.7);d.rotate(a+Math.PI/2);d.fillText(ch,0,0);d.restore()
  });
  d.font='bold '+r*.36+'px Georgia';d.fillText('25',0,r*.12);
  d.font='bold '+r*.11+'px Consolas';d.fillText('DECEMBER',0,r*.73);d.restore();
}
function postalStock(back){
  return canvasArt(960,660,(d,w,h)=>{
    d.fillStyle=back?'#dc4537':'#f1ebdb';d.fillRect(0,0,w,h);
    d.save();d.beginPath();d.rect(13,13,w-26,h-26);d.clip();
    for(let i=-80;i<w+100;i+=74){
      for(const y of [12,h-29]){
        d.fillStyle=back?'#9c292b':i%148===-6?'#16458a':'#be3635';
        d.beginPath();d.moveTo(i,y);d.lineTo(i+24,y);d.lineTo(i+43,y+17);d.lineTo(i+19,y+17);d.fill();
      }
    }
    d.restore();
    if(back){
      d.font='italic bold 336px Georgia';d.fillStyle='#c63330';d.fillText('25',290,449);
      d.strokeStyle='#e96d55';d.lineWidth=2;for(let i=0;i<12;i++){
        d.beginPath();d.moveTo(35+i*10,185);d.lineTo(188+i*10,68);d.stroke()}
      postCircle(d,805,439,109,'#af322e','WINTER POST');
      spaced(d,'BY AIR MAIL',55,546,16,4,'#f39879');
      for(let i=0;i<7;i++) {d.lineWidth=2;d.strokeStyle='#a9312e';d.beginPath();d.moveTo(37,580+i*4);d.lineTo(225+i*11,580+i*4);d.stroke()}
    }else{
      spaced(d,'NORTH POLE POST',55,85,17,3.4,blackInk);
      postCircle(d,827,119,69,'#b83734','AIR MAIL');
      d.fillStyle=blackInk;d.textAlign='left';d.font='900 152px Arial Black, Arial';
      d.fillText('DO NOT',47,284);
      d.font='900 223px Arial Black, Arial';d.fillText('FOLD',40,492);
      d.fillStyle=vermilion;d.beginPath();d.arc(655,474,19,0,Math.PI*2);d.fill();
      d.strokeStyle='#72726b';d.lineWidth=1;d.beginPath();d.moveTo(54,535);d.lineTo(900,535);d.stroke();
      spaced(d,'HANDLE WITH CARE',56,576,17,2,blackInk);
      spaced(d,'25 / XII',753,576,17,2,blackInk);
    }
    let seed=back?325:251;
    function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
    for(let i=0;i<42000;i++){
      const x=random()*w,y=random()*h;
      d.fillStyle=i%4===0?'rgba(255,248,218,.14)':'rgba(65,44,38,.075)';
      d.fillRect(x,y,random()*2.4+.4,random()*.9+.45);
    }
  })
}
function sheet(side){return sheets[side]??=(postalStock(side==='back'))}
function sceneText(s,x,y,font,c,align='left'){
  ctx.font=font;ctx.textAlign=align;ctx.fillStyle=c;ctx.fillText(s,x,y);
}
function softShadow(x,y,rx,ry,a=.22){
  ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
  const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(33,20,21,'+a+')');g.addColorStop(.6,'rgba(33,20,21,'+a*.42+')');g.addColorStop(1,'rgba(33,20,21,0)');
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
}
function segments(color,pts,width=1){
  ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.moveTo(...pts[0]);for(const p of pts.slice(1))ctx.lineTo(...p);ctx.stroke();
}
function flatPoly(c,a){
  ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(...a[0]);for(const p of a.slice(1))ctx.lineTo(...p);ctx.closePath();ctx.fill();
}
function dashed(color,a,b,width=1){
  ctx.save();ctx.setLineDash([5,4]);segments(color,[a,b],width);ctx.restore();
}
