// Key-down spans in simulation ticks. The second run-up starts closer to the
// edge after the first jump comes up short. Collision and recovery stay live.
const playthroughHolds=[
  ['right',23,172], ['use',186,199],
  ['right',323,670], ['left',681,696], ['use',711,723], ['use',782,792],
  ['right',865,961], ['space',924,935],
  ['right',1027,1325], ['space',1102,1114], ['space',1149,1159]
];
const playthroughSeconds=24;
function showcaseInput(s){
  const held={};
  for(const [key,down,up] of playthroughHolds){
    if(s.tick>=down && s.tick<up)held[key]=true;
  }
  return {axis:Number(!!held.right)-Number(!!held.left),
    space:!!held.space,jump:!!held.space && !s.controls.space,
    useHeld:!!held.use,use:!!held.use && !s.controls.use};
}

// The positions follow the physical keyboard, with E above D and a long
// spacebar below. The control state is the one consumed on this game tick.
const inputCaps=[
  ['up','W',34,0,29], ['use','E',68,0,29],
  ['left','A',0,26,29], ['down','S',34,26,29], ['right','D',68,26,29],
  ['space','Space',0,52,97]
];
function drawKeyboard(controls){
  g.save();
  g.beginPath();g.rect(26,621,99,77);g.clip();
  g.translate(27,622);g.textAlign='center';g.textBaseline='middle';
  for(const [key,label,x,y,w] of inputCaps){
    const down=controls[key],top=y+(down?1.5:0);
    // Warm architectural keycaps with subtle depth bevel and golden press glow.
    if(!down){
      g.beginPath();g.roundRect(x,top+1.6,w,21,4.5);
      paint('#28222e66');
    } else {
      g.beginPath();g.roundRect(x-1.5,top-1.5,w+3,24,6);
      paint('#ffe69c66');
    }
    g.beginPath();g.roundRect(x,top,w,21,4.5);
    paint(down?'#fff0b8':'#3d3545c4',down?'#8f6f46':'#f6e5c6b0',1.05);
    g.font=key==='space'?'600 12px "Segoe UI",sans-serif':'600 14px "Segoe UI",sans-serif';
    g.fillStyle=down?'#3a2f3a':'#fff3da';g.fillText(label,x+w/2,top+10.5);
  }
  g.restore();
}
