function banner(x,y,h,t,scale=1){
  local(x,y,scale,()=>{
    line([[-11,-6],[37,-6]],ink,2);ellipse(38,-6,2.5,2.5,gold,ink);
    const wind=windAt(x,t);
    const flow=d=>-(3+11*wind)*(d/h)**2+Math.sin(t*3.3-d*.074+x)*3.8*d/h;
    const f=(u,v)=>[u+flow(v),v-(u/30)*Math.sin(t*3.3-v*.074+x)*2.5*v/h];
    const points=[[0,-5],[30,-5]];
    for(let i=0;i<=8;i++) points.push(f(30,i*h/8));
    points.push(f(17,h-6),f(0,h+3));
    for(let i=7;i>=0;i--) points.push(f(0,i*h/8));
    path(points,'#bf503e',ink,.85);
    for(const u of [3,27]) line(Array.from({length:11},(_,i)=>f(u,h*i/10)), '#ef9973',.8);
    local(15+flow(h*.38),h*.38,.7,()=>{
      ellipse(0,0,8,8,null,'#ffe2ae',1.7);
      path([[0,-13],[2,-3],[0,0],[-2,-3]],'#ffe2ae');
      line([[-10,8],[0,12],[10,8]],'#ffe2ae',1);
    });
  });
}
function canopy(s,l) {
  const u=smooth(s.lift),cx=(gate.left+gate.right)/2,cy=494-164*u,r=172;
  // An alabaster fan with an engraved map of the local sky.
  local(cx,cy,1,()=>{
    // A rear casting and two trunnions carry the fan into its guide towers.
    for(const side of [-1,1]){
      const end=side*r;
      rect(side<0?end-18:end-2,-4,21,7,'#856b61');
      line([[end,-3],[end+side*15,-3]],'#e5bd87',1.7);
    }
    g.beginPath();g.arc(7,-5,r,Math.PI,TAU);g.lineTo(r+7,1);g.lineTo(-r+7,1);
    g.closePath();paint('#b78c7b',ink,1.1);
    g.beginPath();g.moveTo(-r,0);g.arc(0,0,r,Math.PI,TAU);g.closePath();
    paint('#eed1ad',ink,1.35);
    g.save();g.clip();
    const rand=seed(397);
    for(let i=0;i<12;i++){
      const a=Math.PI+i*Math.PI/12,b=a+Math.PI/12;
      hatchArc(0,0,19,r-9,a,b,i%3===0?'#f4dfc0':i%3===1?'#efd3b4':'#f9e2c4','#b9998c');
    }
    for(const rad of [34,72,114,146]) {
      g.beginPath();g.arc(0,0,rad,Math.PI,TAU);paint(null,'#9d7e77',.94);
    }
    for(let i=1;i<12;i++){
      const a=Math.PI+i*Math.PI/12;
      for(const rad of [72,114,146]) {
        const x=Math.cos(a)*rad,y=Math.sin(a)*rad;
        ellipse(x,y,1.9,1.9,'#fff1d1','#a98775',.6);
      }
    }
    for(let i=0;i<72;i++){
      const a=Math.PI+i*Math.PI/72;
      line([[Math.cos(a)*(r-13),Math.sin(a)*(r-13)],[Math.cos(a)*(r-(i%6===0?21:16)),Math.sin(a)*(r-(i%6===0?21:16))]],'#987e77',.65);
    }
    rngLines(-r,-r,2*r,r,730,rand,'#cfb39e');
    const sunlit=g.createLinearGradient(-r,-r,75,4);
    sunlit.addColorStop(0,'#fff0ae96');sunlit.addColorStop(.56,'#ffe2a420');
    sunlit.addColorStop(1,'#685c8616');
    g.globalAlpha=.30+.62*l.sun;rect(-r,-r,r*2,r,sunlit);
    g.restore();
    hatchArc(0,0,r-6,r,Math.PI,TAU,'#d39673',ink);
    path([[-r-3,0],[r+3,0],[r+1,5],[-r,5]],teal,ink);
    medallion(0,-r+1,8,'#f8d6a0',ink,12);
  });
  for(const x of [gate.left-6,gate.right-1]){
    for(let k=0;k<3;k++){
      const xx=x+k*4;
      line([[xx,257],[xx,483]],'#a87f63',1.15);
      line([[xx+1,257],[xx+1,482]],'#ffe1a6',.8);
    }
    for(let j=0;j<4;j++) rect(x-2,309+j*41,14,3,'#b59368');
    path([[x-4,310+u*134],[x+14,310+u*134],[x+14,335+u*134],[x+4,340+u*134],[x-4,335+u*134]],'#ba8e65',ink);
  }
  const len=(gate.right-gate.left)*u;
  if(len>1){
    path([[gate.left,500],[gate.left+len,500],[gate.left+len+13,492],[gate.left+12,492]],'#9cabad',ink);
    path([[gate.left,500],[gate.left+len,500],[gate.left+len-1,508],[gate.left,508]],'#3b525d',ink);
    for(let x=gate.left+10;x<gate.left+len-12;x+=18)
      line([[x,500],[x+11,493]],'#e4cfad',.72);
    line([[gate.left,501],[gate.left+len,501]],'#eac88c',.94);
  }
}
function wheel(x,y,s,turn,hint=0,t=0) {
  local(x,y,s,()=>{
    path([[-16,0],[-11,-5],[-6,-39],[3,-39],[8,-6],[14,-2],[14,0]],'#c18e66',ink);
    path([[-11,-4],[3,-4],[3,0],[-15,0]],'#f2c18f',ink,.65);
    local(0,-38,1,()=>{
      if(hint>0){
        const pulse=.55+.45*Math.sin(t*4.2);
        const aura=g.createRadialGradient(0,0,8,0,0,28+pulse*5);
        aura.addColorStop(0,'#fff0b575');aura.addColorStop(.55,'#ffe09130');aura.addColorStop(1,'#ffe09100');
        g.save();g.globalAlpha=hint;ellipse(0,0,33,33,aura);g.restore();
      }
      g.rotate(turn);ellipse(0,0,14,14,null,ink,4.8);ellipse(0,0,14,14,null,hint>0?'#f0c06c':'#d9a756',2.8);
      for(let i=0;i<6;i++){
        const a=i*TAU/6;
        line([[0,0],[Math.cos(a)*13,Math.sin(a)*13]],'#9a714e',2);
      }
      ellipse(0,0,3.5,3.5,'#efcb88',ink);
      ellipse(12.8,0,2,2,cream,ink);
    });
  });
}
function plinth(x,y,k){
  local(x,y,k,()=>{
    const stoneLight=g.createLinearGradient(-21,-24,22,-15);
    stoneLight.addColorStop(0,'#f5d9b4');stoneLight.addColorStop(.54,'#e4be9d');stoneLight.addColorStop(1,'#b48d8a');
    path([[-28,0],[-26,-5],[-17,-9],[-14,-42],[14,-42],[17,-9],[24,-7],[29,0]],stoneLight,ink);
    path([[5,-42],[14,-42],[17,-9],[24,-7],[29,0],[12,0],[9,-9]],'#bc958e',lightInk);
    path([[-18,-40],[-17,-46],[15,-46],[19,-40]],'#fae1b9',ink);
    for(let i=0;i<3;i++) line([[-18,-7+i*2],[15,-7+i*2]],lightInk,.65);
  });
}
const mirrorCenter=[1709,348], receiver=[2192,271];
function optical(s) {
  const [cx,cy]=mirrorCenter,[rx,ry]=receiver;
  const aim=Math.atan2(ry-cy,rx-cx), angle=aim-.53*(2-s.angle);
  plinth(cx,480,1.15);
  path([[cx-9,431],[cx-4,355],[cx+3,355],[cx+6,431]],'#bea578',ink);
  for(let i=-1;i<=1;i++) line([[cx+i*6,431],[cx+i*3,367]],'#866f65',1);
  g.save();g.beginPath();g.rect(lens.wheel-510,15,1350,482);g.clip();
  const caught=s.aligned && Math.abs(s.angle-2)<.035;
  const endX=caught?rx:cx+Math.cos(angle)*1000,endY=caught?ry:cy+Math.sin(angle)*1000;
  if(caught){
    const alignAge=Math.max(0,s.time-s.alignedAt);
    const surge=Math.exp(-alignAge*3.4);
    line([[cx-530,cy-365],[cx,cy],[endX,endY]],'#ffebaa38',22+surge*14);
  }
  line([[cx-530,cy-365],[cx,cy],[endX,endY]],'#ffedbc65',10);
  line([[cx-530,cy-365],[cx,cy],[endX,endY]],'#fff1cbbd',3.7);
  line([[cx-530,cy-365],[cx,cy],[endX,endY]],'#fffbe3',1.1);
  // Hot highlights & sunlit dust motes travel along the optical path to the receptor.
  for(let i=0;i<4;i++){
    const u=(s.time*.38+i*.25)%1,tail=Math.max(0,u-.07);
    const pt=v=>[mixValue(cx,endX,v),mixValue(cy,endY,v)];
    line([pt(tail),pt(u)],'#fff8dca6',4.6);
  }
  if(caught){
    for(let i=0;i<14;i++){
      const u=(s.time*(.14+(i%3)*.04)+i*.071)%1;
      const mx=mixValue(cx,endX,u)+Math.sin(s.time*2.2+i*2.1)*7;
      const my=mixValue(cy,endY,u)+Math.cos(s.time*1.8+i*1.7)*5;
      const a=(.35+.55*Math.sin(s.time*3+i*1.9))*Math.sin(Math.PI*u);
      g.save();g.globalAlpha=a;ellipse(mx,my,1.4+(i%2)*.7,1.4+(i%2)*.7,'#fff8d5');g.restore();
    }
  }
  g.restore();
  local(cx,cy,1,()=>{
    ellipse(4,-3,54,54,null,'#997866',4);
    ellipse(0,0,54,54,null,ink,4.2);ellipse(0,0,54,54,null,'#e1b477',2.5);
    g.beginPath();g.arc(0,0,54,-2.84,-1.16);paint(null,'#fff0b6',2.2);
    g.beginPath();g.arc(0,0,54,.26,1.22);paint(null,'#ac7c59',2.1);
    g.save();g.rotate(-.48);
    ellipse(0,0,32,54,null,ink,3.7);ellipse(0,0,32,54,null,'#edc482',2);
    g.restore();g.rotate(angle*.67+.35);
    ellipse(0,0,11,53,'#fff0beaa','#866b59',2);
    line([[0,-59],[0,59]],'#edbd71',1.7);
    ellipse(0,0,8,8,'#fff5ce','#af8462',1);
  });
  tower(rx-5,420,29,123,35);
  medallion(rx,ry,16,s.aligned?'#fff1ab':'#d5b48d',ink,16);
  if(caught) {
    const alignAge=Math.max(0,s.time-s.alignedAt);
    const burst=Math.exp(-alignAge*3.2);
    const radius=34+6*Math.sin(s.time*2.4)+burst*44;
    const light=g.createRadialGradient(rx,ry,1,rx,ry,radius);
    light.addColorStop(0,'#fffbe0f5');light.addColorStop(.32,'#fff3bd9e');light.addColorStop(1,'#ffe8a200');
    ellipse(rx,ry,radius,radius,light);ellipse(rx,ry,6.5+burst*4,6.5+burst*4,'#fffce8');
    // Expanding golden lens-lock shockwave ring on alignment.
    if(alignAge<.95){
      const u=alignAge/.95,ringR=16+92*(1-(1-u)**2);
      g.save();g.globalAlpha=(1-u)**1.5*.85;
      ellipse(rx,ry,ringR,ringR,null,'#fff3c4',2.2*(1-u*.6));
      ellipse(rx,ry,ringR*.64,ringR*.64,null,'#ffe39b',1.1);
      g.restore();
    }
  }
  for (const [i,[a,b,y]] of steps.entries()) {
    const rise=smooth(s.stairs*1.6-i*.3);
    // Tactile spring depression when the courier lands on this stepping stone.
    let dip=0;
    if(s.impactStep===i && s.impactAt>=0){
      const age=s.time-s.impactAt;
      if(age>=0 && age<.65) dip=3.4*Math.exp(-age*8.5)*Math.sin(age*23);
    }
    const h=y+132*(1-rise)+dip,w=b-a;
    // The plunger retracts inside the fixed salt-stained sleeve at high tide.
    const mid=(a+b)/2, collar=waterLevel-12-i*2,base=waterLevel+15;
    if(h+18<base){
      const top=h+16,bottom=Math.max(top,collar+4);
      path([[mid-8,top],[mid+7,top],[mid+7,bottom],[mid-8,bottom]],'#ba9170',ink);
      rect(mid+2,top,4,bottom-top,'#866e69');rect(mid-5,top,2,bottom-top,'#f5cf91');
    }
    path([[mid-14,collar+1],[mid+14,collar+1],[mid+17,base],[mid-18,base]],'#a58979',ink);
    path([[mid+7,collar+1],[mid+14,collar+1],[mid+17,base],[mid+8,base]],'#756f70');
    rect(mid-15,collar,30,4,'#d1ab81');
    line([[mid-15,collar],[mid+15,collar]],'#f9dcaa',1.3);
    // Brine water runoff streaks dripping off rising slabs.
    if(rise>.05 && rise<.97){
      const dripAlpha=Math.sin(Math.PI*rise)*.78;
      g.save();g.globalAlpha=dripAlpha;
      for(let d=0;d<6;d++){
        const dx=a+12+d*(w-24)/5,span=Math.max(0,waterLevel-h-13);
        const phase=((s.time-s.alignedAt)*(2.15+d*.11)+d*.37)%1;
        const tip=h+12+span*phase*phase;
        const run=Math.min(span,3+(1-phase)*7*(1-rise));
        line([[dx,h+11],[dx-.6,h+11+run]],'#eaf3dc',1);
        ellipse(dx-phase*1.7,tip,.8,1+phase*1.2,'#fff5d6');
      }
      g.restore();
    }
    path([[a,h],[b,h],[b+14,h-9],[a+14,h-9]],'#f6dcaf',ink);
    path([[a,h],[b,h],[b-3,h+12],[a+6,h+12]],'#526d76',ink);
    line([[a+2,h+.5],[b-1,h+.5]],'#fff4d5',1.35);
    path([[a+w*.21,h+12],[a+w*.79,h+12],[a+w*.54,h+29],[a+w*.45,h+29]],'#c39e80',ink);
    for(let xx=a+9;xx<b-5;xx+=13)line([[xx,h+2],[xx+3,h+8]],'#d9d0b9',.8);
  }
}
function lantern(x,y,s) {
  plinth(x,y,1);
  line([[x,y-44],[x,y-96]],ink,3);line([[x+1,y-44],[x+1,y-96]],gold,1.5);
  const lit=s.finish>=0, pulse=lit?(1+Math.sin(s.time*2.2))*.5:0;
  if(lit){
    const age=Math.max(0,s.time-s.finish);
    const signal=smooth(age/1.05), bloom=smooth(age/1.45);
    const burst=Math.exp(-age*2.2);
    // Sweeping golden sun-rays radiating across the sky on beacon ignition.
    g.save();g.translate(x,y-98);g.globalAlpha=bloom*(.42+.10*pulse);
    for(const [ang,spread,len] of [[-2.42,.15,520],[-1.95,.18,560],[-1.57,.21,620],[-1.18,.18,560],[-.72,.15,520],[-.28,.11,440],[-2.84,.11,440]]){
      const ray=g.createLinearGradient(0,0,Math.cos(ang)*len,Math.sin(ang)*len);
      ray.addColorStop(0,'#fff8d5aa');ray.addColorStop(.45,'#ffe6a348');ray.addColorStop(1,'#ffdf9600');
      g.beginPath();g.moveTo(0,0);
      g.lineTo(Math.cos(ang-spread)*len,Math.sin(ang-spread)*len);
      g.lineTo(Math.cos(ang+spread)*len,Math.sin(ang+spread)*len);
      g.closePath();paint(ray);
    }
    g.restore();
    // Wide atmospheric halo & hot core bloom.
    const wideHalo=g.createRadialGradient(x,y-98,4,x,y-98,175+pulse*18+burst*55);
    wideHalo.addColorStop(0,'#fffbe0e8');wideHalo.addColorStop(.26,'#ffefb58c');
    wideHalo.addColorStop(.62,'#ffdf982c');wideHalo.addColorStop(1,'#ffdf9800');
    g.save();g.globalAlpha=signal;ellipse(x,y-98,235,235,wideHalo);g.restore();
    // Expanding golden ignition shockwaves.
    for(const lag of [0,.24]){
      const rAge=age-lag;
      if(rAge>0 && rAge<1.35){
        const u=rAge/1.35,rad=18+165*(1-(1-u)**2);
        g.save();g.globalAlpha=(1-u)**1.6*.78;
        ellipse(x,y-98,rad,rad,null,'#fff5c8',2.4*(1-u*.65));
        g.restore();
      }
    }
    g.save();g.globalAlpha=signal*.85;
    const column=g.createLinearGradient(0,0,0,y-98);
    column.addColorStop(0,'#fff5d100');column.addColorStop(.55,'#fff6c888');column.addColorStop(1,'#fffbe0e0');
    path([[x-5,y-98],[x-19,0],[x+19,0],[x+5,y-98]],column);
    path([[x-2,y-98],[x-6,0],[x+6,0],[x+2,y-98]],'#fffbe888');
    for(let i=0;i<18;i++){
      const height=(age*(58+(i%4)*14)+i*23)%330;
      const offset=Math.sin(i*1.54+height*.052)*(7+(i%3)*5);
      const a=Math.sin(Math.PI*Math.min(1,height/330));
      g.globalAlpha=signal*a*.9;
      ellipse(x+offset,y-98-height,1.3+(i%3)*.45,1.3+(i%3)*.45,'#fff6c9');
    }
    g.restore();
  }
  ellipse(x,y-98,16,16,null,ink,2);
  ellipse(x,y-98,13,13,null,'#e6b773',1.4);
  path([[x,y-117],[x+7,y-98],[x,y-80],[x-7,y-98]],lit?'#fff8c4':'#78a19c',ink);
}
