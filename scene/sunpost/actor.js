// Orthographic Ink surfaces are fixed in profile. Cache each lit plate once and
// articulate the plates at their actual joint pivots in the shared scene plane.
function makeCourier(parts) {
  const scale=310, ink="#493e48", plate={};
  for (const [name,part] of Object.entries(parts)) {
    const raw=Uint8Array.from(atob(part.bytes),c=>c.charCodeAt(0)), data=new DataView(raw.buffer);
    const v=[], range=[Infinity,Infinity,-Infinity,-Infinity];
    for(let i=0;i<raw.length;i+=9){
      const x=data.getInt16(i,true)/16000, y=data.getInt16(i+2,true)/16000;
      const z=data.getInt16(i+4,true)/16000;
      v.push([x,y,z,(-.41*data.getInt8(i+6)+.67*data.getInt8(i+7)+.62*data.getInt8(i+8))/127]);
      range[0]=Math.min(range[0],x);range[1]=Math.min(range[1],y);
      range[2]=Math.max(range[2],x);range[3]=Math.max(range[3],y);
    }
    const ox=Math.ceil(-range[0]*scale)+7,oy=Math.ceil(range[3]*scale)+7;
    const surf=document.createElement("canvas");
    surf.width=Math.ceil((range[2]-range[0])*scale)+16;surf.height=Math.ceil((range[3]-range[1])*scale)+16;
    const c=surf.getContext("2d"), r=part.res*scale*.91;
    const rgb=part.color.slice(1).match(/../g).map(n=>parseInt(n,16));
    const palette=[.73,.88,1].map(k=>"rgb("+rgb.map((a,i)=>Math.round(a*k+[44,33,52][i]*(1-k))).join(",")+")");
    for(const [x,y,z,l] of v.sort((a,b)=>a[2]-b[2])){
      c.fillStyle=palette[l<-.09?0:l<.38?1:2];c.fillRect(ox+x*scale-r,oy-y*scale-r,2*r,2*r);
    }
    c.save();c.setTransform(scale,0,0,-scale,ox,oy);c.globalCompositeOperation="source-atop";
    c.lineCap="round";c.lineJoin="round";
    const path=(pts,fill,stroke,w=.006)=>{
      c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
      if(fill){c.closePath();c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
    };
    const dot=(x,y,a,b,col)=>{c.beginPath();c.ellipse(x,y,a,b,0,0,7);c.fillStyle=col;c.fill()};
    if(name==="ear"){
      c.fillStyle="#514954";c.fillRect(-.15,.53,.3,.18);
      path([[-.076,.415],[-.028,.557],[.006,.597],[.039,.514],[.040,.373],[.015,.147],[-.014,.071],[-.050,.162]],"#d68d82");
      path([[-.040,.176],[-.064,.378],[-.032,.495]],null,"#aa6a70",.008);
      path([[-.105,.496],[.079,.520],[.081,.545],[-.103,.524]],"#e3c485");
    }else if(name==="mask"){
      path([[-.235,-.034],[-.139,.008],[-.088,-.034],[-.007,-.102],[.126,-.128],[.200,-.081],[.168,-.15],[-.144,-.17]],"#e5c8b3");
      path([[.022,.090],[.047,.118],[.077,.132],[.106,.128],[.137,.110],[.141,.097],[.124,.077],[.091,.065],[.062,.068]],ink);
      path([[.040,.090],[.064,.111],[.090,.119],[.118,.111],[.129,.099],[.115,.082],[.085,.075],[.058,.077]],"#ffeed5");
      dot(.093,.097,.028,.027,"#71534c");dot(.100,.098,.016,.022,"#463944");
      dot(.092,.107,.009,.008,"#fff5dc");dot(.106,.086,.004,.004,"#eabd89");
      path([[.044,.149],[.075,.161],[.114,.154]],null,"#a48372",.008);
      path([[.249,.018],[.292,.021],[.304,-.013],[.270,-.025],[.248,-.009]],"#665057");
      path([[.269,-.026],[.247,-.048],[.218,-.049]],null,"#896a66",.006);
      path([[-.153,-.005],[-.095,-.034],[-.128,-.032]],null,"#aa8076",.006);
      path([[-.020,-.044],[.038,-.052]],null,"#ce9383",.009);
      dot(.190,-.014,.005,.004,"#927969");dot(.209,-.024,.004,.004,"#927969");
    }else if(name==="jacket"){
      path([[-.22,.045],[.15,.066],[.173,-.009],[-.22,-.029]],"#774f4e");
      path([[-.15,.29],[-.073,.246],[-.004,.27]],null,"#ab6555",.009);
      path([[.095,.435],[.090,.269],[.110,.168]],null,"#a76253",.008);
      dot(.082,.337,.012,.012,"#edd09a");
    }else if(name==="flap"){
      path([[-.05,.012],[0,.055],[.050,.012],[0,-.032]],"#f7dc98");
      dot(0,.012,.013,.013,"#737a73");
    }else if(name==="satchel"){
      c.save();c.scale(1,-1);c.font="bold .059px 'Microsoft YaHei',sans-serif";c.textAlign="center";
      c.fillStyle="#fff0c9";c.fillText("阿提",0,.091);c.restore();
    }else if(name==="shin"||name==="cuff"){
      for(const y of [-.06,-.10])path([[-.09,y],[.09,y+.027]],null,"#bbad8e",.011);
    }else if(name==="thigh"){
      path([[-.076,-.05],[-.070,-.18],[-.04,-.22]],null,"#b18b76",.007);
    }else if(name==="foot"){
      path([[.12,-.035],[.11,.028],[.144,.04]],null,"#c09577",.009);
    }
    c.restore();
    const sprite=document.createElement("canvas");sprite.width=surf.width;sprite.height=surf.height;
    const p=sprite.getContext("2d");
    for(let n=0;n<8;n++){const a=n*Math.PI/4;p.drawImage(surf,2.1*Math.cos(a),2.1*Math.sin(a))}
    p.globalCompositeOperation="source-in";p.fillStyle=ink;p.fillRect(0,0,sprite.width,sprite.height);
    p.globalCompositeOperation="source-over";p.drawImage(surf,0,0);
    plate[name]={sprite,ox,oy};
    if(["ear","thigh","foot","shin","hock","sleeve","cuff","paw"].includes(name)){
      const far=document.createElement("canvas");far.width=sprite.width;far.height=sprite.height;
      const f=far.getContext("2d");f.drawImage(sprite,0,0);f.globalCompositeOperation="source-atop";
      f.fillStyle="#76627640";f.fillRect(0,0,far.width,far.height);
      if(name==="ear"){
        f.setTransform(scale,0,0,-scale,ox,oy);f.fillStyle="#70928b";f.fillRect(-.12,.43,.25,.052);
        f.fillStyle="#b7ccaf";f.fillRect(-.12,.44,.25,.009);
      }
      plate[name+"Far"]={sprite:far,ox,oy};
    }
  }
  const mix=(a,b,k)=>a+(b-a)*k;
  return function courier(c,px,py,s,facing,phase,speed,t,air,interact){
    c.save();c.translate(px,py);c.scale(s*facing,-s);
    const tau=2*Math.PI, stroll=Math.min(1,Math.abs(speed)/2.8),jump=Math.min(1,air);
    const wave=Math.sin(phase),rise=(1-Math.cos(phase*2))*.025*stroll;
    const pelvis=[0,.974+rise+.012*Math.sin(t*2)*(1-stroll)-.065*jump];
    function stamp(id,x,y,angle=0,size=1){
      const p=plate[id];c.save();c.translate(x,y);c.rotate(angle);c.scale(size/scale,-size/scale);
      c.drawImage(p.sprite,-p.ox,-p.oy);c.restore();
    }
    const end=(x,y,a,len)=>[x+Math.sin(a)*len,y-Math.cos(a)*len];
    function leg(side){
      const q=((phase/tau+(side?0:.5))%1+1)%1, swing=Math.max(0,(q-.55)/.45);
      const footX=q<.55?mix(.33,-.33,q/.55):mix(-.33,.33,swing*swing*(3-2*swing));
      const toeX=mix(side?.10:-.13,footX,stroll)+(side?.18:-.23)*jump;
      const toeY=.058+Math.sin(Math.PI*swing)*.155*stroll+(side?.14:.29)*jump;
      const heelX=toeX-.122,heelY=toeY+.168,dx=heelX-pelvis[0],dy=heelY-pelvis[1];
      const d=Math.min(.812,Math.hypot(dx,dy)),a=Math.atan2(dx,-dy);
      const thigh=a+Math.acos(Math.max(-1,Math.min(1,(.44**2+d*d-.385**2)/(2*.44*d))));
      const knee=end(...pelvis,thigh,.44);
      const shin=Math.atan2(heelX-knee[0],knee[1]-heelY);
      const layer=side?"":"Far";
      stamp("thigh"+layer,...pelvis,thigh);stamp("shin"+layer,...knee,shin);
      stamp("hock"+layer,heelX,heelY,.62);stamp("foot"+layer,toeX,toeY,-.12*Math.sin(swing*tau)*stroll-.18*jump);
    }
    const tilt=-.11*stroll-.07*jump,bodyX=.025+.032*stroll,bodyY=pelvis[1]+.04;
    const shoulder=[bodyX+.031+.04*stroll,bodyY+.438];
    function arm(near){
      const sign=near?1:-1;
      const up=-.18-sign*.53*stroll*Math.cos(phase)-.18*jump+(near?.58*interact:0);
      const fore=up+.27+.19*stroll+.40*jump+(near?.67*interact:0);
      const e=end(...shoulder,up,.271),w=end(...e,fore,.208);
      const layer=near?"":"Far";
      stamp("sleeve"+layer,...shoulder,up);stamp("cuff"+layer,...e,fore);stamp("paw"+layer,...w,fore-.08);
    }
    leg(false);arm(false);stamp("tail",bodyX-.210,bodyY+.025,.28+.10*Math.sin(phase)*stroll);
    leg(true);stamp("jacket",bodyX,bodyY,tilt);
    stamp("scarf",bodyX-.10,bodyY+.50,.42+.08*Math.sin(t*3)-.48*stroll-.16*jump);
    stamp("strap",bodyX-.012,bodyY+.261,-.44);stamp("satchel",bodyX-.14,bodyY+.04,.07+.08*wave*stroll);
    stamp("flap",bodyX-.14,bodyY+.086,.07+.08*wave*stroll);
    stamp("neck",bodyX+.036,bodyY+.552,tilt);
    const hx=bodyX+.052+.043*stroll,hy=bodyY+.707+.013*wave*stroll;
    const flick=Math.pow(Math.max(0,Math.cos(t*1.7+.4)),18)*(1-stroll);
    stamp("earFar",hx-.098,hy+.158,.49+.14*stroll+.065*Math.sin(phase-.7)*stroll+.12*jump,.94);
    stamp("ear",hx+.004,hy+.178,.015+.19*stroll+.075*Math.sin(phase-.25)*stroll+.16*jump+.12*flick);
    stamp("mask",hx,hy,.035*Math.sin(t*1.4)*(1-stroll)-.05*stroll,1.08);
    stamp("collar",bodyX+.014,bodyY+.498,tilt);arm(true);
    c.restore();
  };
}
