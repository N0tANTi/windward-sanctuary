// The bridge opens into clear blue air. Beyond the lens the horizon turns
// apricot. Camera distance keeps both transitions continuous on a return walk.
function daylight(s) {
  const cam=s.camera,t=s.time;
  const open=smooth((cam+15)/750), late=smooth((cam-820)/1080);
  const x=291-cam*.062, y=154-12*open+61*late;
  const bankX=((342-cam*.093-t*8.8+380)%1850+1850)%1850-380;
  const gap=Math.hypot((x-bankX)/143,(y-154)/12);
  const sun=(.25+.75*smooth((gap-.18)/1.27))*(.95+.05*Math.sin(t*.63));
  return {open,late,x,y,bankX,sun};
}
function tint(a,b,t) {
  const value=shift=>{
    const lo=(a>>shift)&255,hi=(b>>shift)&255;
    return Math.round(lo+(hi-lo)*t);
  };
  return (value(16)<<16)|(value(8)<<8)|value(0);
}
function skyColor(cool,clear,amber,l) {
  return '#'+tint(tint(cool,clear,l.open),amber,l.late).toString(16).padStart(6,'0');
}
function windCloud(x,y,k,l) {
  local(x,y,k,()=>{
    const base=skyColor(0xc4bed6,0xcad2dd,0xe5b7bc,l);
    const lip=skyColor(0xf1e2e1,0xffeed7,0xffe3b5,l);
    g.beginPath();g.moveTo(-171,2);g.bezierCurveTo(-142,2,-139,-2,-123,-3);
    g.bezierCurveTo(-100,-3,-93,-10,-78,-7);g.bezierCurveTo(-59,-5,-52,-18,-31,-18);
    g.bezierCurveTo(-10,-17,-1,-10,27,-11);g.bezierCurveTo(56,-14,62,-6,81,-6);
    g.bezierCurveTo(111,-8,129,-2,158,-4);g.bezierCurveTo(131,2,104,0,75,3);
    g.bezierCurveTo(40,7,14,3,-12,6);g.bezierCurveTo(-68,10,-82,3,-119,5);
    g.quadraticCurveTo(-148,4,-171,2);paint(base);
    g.beginPath();g.moveTo(-159,2);g.bezierCurveTo(-125,0,-111,-12,-80,-8);
    g.bezierCurveTo(-54,-8,-48,-22,-25,-19);g.quadraticCurveTo(-7,-18,5,-14);
    g.quadraticCurveTo(-18,-17,-32,-13);g.quadraticCurveTo(-56,-4,-82,-4);
    g.quadraticCurveTo(-115,-5,-130,1);g.closePath();paint(lip);
    line([[-104,9],[-78,9],[-57,10],[-26,8]],base,.85);
    line([[60,-8],[84,-9],[97,-8],[119,-9]],lip,1);
  });
}
function drawSky(s,l,moonPlate) {
  const grad=g.createLinearGradient(0,0,0,505);
  grad.addColorStop(0,skyColor(0x546fc4,0x528fbd,0x937eaf,l));
  grad.addColorStop(.38,skyColor(0x999ed7,0x9fc9dc,0xddadb9,l));
  grad.addColorStop(.72,skyColor(0xd5c3da,0xf6d9c1,0xffcd9e,l));
  grad.addColorStop(1,skyColor(0xf3d4c8,0xffe8c1,0xffdfb4,l));
  rect(0,0,1280,720,grad);
  g.save();g.globalAlpha=.79-.15*l.late;showPlate(moonPlate,918-s.camera*.078,53);g.restore();
  const halo=g.createRadialGradient(l.x,l.y,12,l.x,l.y,283);
  halo.addColorStop(0,'#fff1cfc7');halo.addColorStop(.18,'#ffe6ba79');
  halo.addColorStop(.6,'#ffdaa52a');halo.addColorStop(1,'#ffd8aa00');
  g.save();g.globalAlpha=.43+.49*l.sun;rect(l.x-284,l.y-284,568,568,halo);g.restore();
  ellipse(l.x,l.y,15.8,15.8,'#fff2c9');
  ellipse(l.x,l.y,18.5,18.5,null,'#fff1c564',.85);
  for(const x of [l.bankX,l.bankX+1850]){
    if(x<1465) windCloud(x,157,1,l);
  }
  const distantBank=((979-s.camera*.105-s.time*3.3+180)%1730+1730)%1730-180;
  windCloud(distantBank,245,.66,l);
}
function ridgeHaze(l) {
  const haze=g.createLinearGradient(0,253,0,520);
  haze.addColorStop(0,'#ffdfb800');
  haze.addColorStop(.65,skyColor(0xd1cbdf,0xffe6bd,0xffce9f,l)+'94');
  haze.addColorStop(1,'#f6ccad00');
  g.save();g.globalAlpha=.38+.38*l.late;rect(0,253,1280,267,haze);g.restore();
}
// A handful of softly feathered shafts fan out behind the playable plane.
function sunColumns(l) {
  g.save();g.translate(l.x,l.y);g.globalAlpha=(.35+.35*l.late)*l.sun;
  for(const [slope,width] of [[.48,48],[.87,20],[-.37,60]]){
    g.save();g.transform(1,0,slope,1,0,0);
    g.beginPath();g.moveTo(-2,14);g.lineTo(width,440);g.lineTo(-width,440);g.closePath();g.clip();
    const light=g.createLinearGradient(-width,0,width,0);
    light.addColorStop(0,'#fff3c800');light.addColorStop(.42,'#fff3c83c');
    light.addColorStop(.63,'#fff3c837');light.addColorStop(1,'#fff3c800');
    rect(-width,14,width*2,426,light);g.restore();
  }
  g.restore();
}
