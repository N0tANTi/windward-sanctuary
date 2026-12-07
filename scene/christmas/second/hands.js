// Profile of a pinching hand. Both pads use the same local origin as the needle tip.
function pinchHand(o){
  local(o.x,o.y,o.roll??0,o.size,o.size,()=>{
    const gap=o.open;
    const index=-gap*.54,thumb=gap*.46;
    const P=new Path2D('M390 164 C322 137 254 100 216 65 C190 40 172 5 143 -21 '+
      'C116 -49 78 '+(-68+index*.45)+' 54 '+(-60+index*.65)+' C28 '+(-54+index*.70)+' 11 '+(-27+index)+' -1 '+(-13+index)+
      ' C-11 '+(-2+index)+' -3 '+(3+index)+' 6 '+(-1+index)+' C16 '+(-5+index)+' 32 '+(-26+index*.80)+' 49 '+(-34+index*.70)+
      ' C69 '+(-47+index*.46)+' 83 -34 100 -14 Q119 8 130 33 C126 44 106 48 86 36 '+
      'C56 '+(24+thumb*.45)+' 29 '+(2+thumb)+' 9 '+(1+thumb)+' C-2 '+(-1+thumb)+' -8 '+(5+thumb)+' -3 '+(11+thumb)+
      ' C3 '+(17+thumb)+' 24 '+(20+thumb)+' 39 '+(32+thumb*.85)+' C62 '+(51+thumb*.7)+' 78 68 102 85 '+
      'C132 106 175 116 210 140 C259 169 306 227 361 277 L450 246Z');
    ctx.save();ctx.clip(P);
    rect('#aa2832',-100,-190,650,600);
    wash(169,64,181,153,'#fff1a2','#fec45e','#ec6938','#ab2b36','#7f294800');
    wash(76,-25+index*.5,100,42,'#ffde87','#faab51','#df594100');
    wash(33,17+thumb*.75,69,39,'#ffefb0','#ffcb66','#fd8f3c00');
    local(240,140,33,1,1,()=>wash(0,0,190,45,'#ffda76','#ffac4b','#ee642e00'));
    local(113,49,22,1,1,()=>wash(0,0,77,23,'#e87d39','#dd573c','#b5353700'));
    // Tendons, whorls and parallel pressure lines stay attached to the skin.
    ctx.lineWidth=.64;
    for(let i=0;i<27;i++){
      ctx.strokeStyle='rgba(111,36,53,'+(.13+.055*Math.cos(i))+')';
      ctx.beginPath();ctx.moveTo(71+i*1.9,47+i*.87);
      ctx.bezierCurveTo(103+i*1.1,84+i,128+i*1.3,78+i*1.1,175+i*.95,106+i*1.05);ctx.stroke();
    }
    for(const [x,y,ang] of [[2,index-7,-34],[8,thumb+8,24],[86,-31,-30]]){
      local(x,y,ang,1,1,()=>{
        for(let j=0;j<13;j++){
          ctx.strokeStyle=j%3?'rgba(137,49,44,.27)':'rgba(254,225,150,.69)';
          ctx.lineWidth=.57;ctx.beginPath();ctx.ellipse(0,0,2+j*1.9,1+j*1.05,.02,-2.7,2.6);ctx.stroke();
        }
      });
    }
    ctx.restore();
    // Flexed middle, ring and little fingers emerge behind the index knuckle.
    for(const [x,y,s] of [[141,4,.73],[158,23,.63],[174,41,.51]]){
      local(x,y,21,s,s,()=>{
        const crease=new Path2D('M-8 -6C-2 -13 9 -13 15 -7Q22 0 23 7');
        path('rgba(147,60,47,.45)',crease,1.6);
        path('rgba(255,220,130,.46)','M-6 -7Q5 -16 13 -9',1.1);
      });
    }
  });
}
