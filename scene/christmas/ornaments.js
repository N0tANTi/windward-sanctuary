// Small printed sprites share CHANGE's hard pixel edges.
const holidaySprites = [
  ['bell',[
    '.......oo.......','......oggo......','......oggo......','.....obbbbo.....',
    '....oghhhbbo....','....ohhgggbo....','...oghhgggbbo...','...ohhggggbbo...',
    '..oghhgggggbbo..','..ohhggggggbbo..','.oggggggggggbbo.','obhhhhggggggbbbo',
    'obbbbbbbbbbbbbbo','......oggo......','.......oo.......']],
  ['mitten',[
    '......ooooo.....','....oorrrrroo...','...orrrpprrroo..','...orrpprrrrro..',
    '...orrrrrrrrrroo','...orwrrwrrrworr','...orrrwrwrrrorp','...orwrrwrrrorrp',
    '...orrrrrrrrorro','....orrrrrrrrro.','....orrrrrrrro..','.....ooooooor...',
    '....owwwwwwwwo..','....owxwxwxwwo..','.....oooooooo...']],
  ['holly',[
    '..o.......o.....','..ovo....ovo....','..ovvo.oovvo....','ooovvvoovvvvvo..',
    '.ovvfvvovvfvo...','..ovfvovvvfvo...','..ovvfvoovfo....','...ovvooovoo....',
    '....orpoorro....','...orprrorrro...','....orroorrro...','.....oorrpo.....','......orro......']],
  ['bauble',[
    '......ooo.......','......o.o.......','.....oggggo.....','.....oooooo.....',
    '....orrpprro....','...orppprrrro...','..orprrrwrrrro..','..orrrrwwwrrro..',
    '..orrrwwgwwrro..','..orrrrwwwrrro..','...orrrrwrrro...','...orrrrrrrro...',
    '....orrbbrro....','.....oooooo.....']]
];
const spriteInk={o:'#302729',r:'#cf3044',p:'#ff8c81',b:'#a06435',g:'#e5a74d',h:'#ffe3a0',w:'#fff0ce',x:'#c7b49e',v:'#32906a',f:'#8cbb78'};
const ornaments=holidaySprites.map(([,rows])=>{
  const el=document.createElement('canvas');el.width=Math.max(...rows.map(r=>r.length));el.height=rows.length;
  const d=el.getContext('2d');
  rows.forEach((row,y)=>[...row].forEach((pixel,x)=>{if(spriteInk[pixel]){d.fillStyle=spriteInk[pixel];d.fillRect(x,y,1,1)}}));
  return el;
});
function carousel(b,front){
  if(b<15.25 || b>=24)return;
  const appear=ease(clamp((b-15.25)/1.6)), exit=ease(clamp((b-21.8)/2.2));
  for(let j=0;j<4;j++){
    const phase=b*.91+j*TAU/4,depth=Math.sin(phase);
    if((depth>=0)!==front)continue;
    const x=320+Math.cos(phase)*(133+6*j)*(1-exit);
    const y=252+22*depth-12*j+(230-(252+22*depth-12*j))*exit;
    const size=(25+9*(1+depth))*appear*(1-exit);
    if(size<1)continue;
    const im=ornaments[j];
    local(x,y,Math.cos(phase)*13,1,1,()=>{
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(im,-size/2,-size/2,size,size*im.height/im.width);
    });
  }
}
