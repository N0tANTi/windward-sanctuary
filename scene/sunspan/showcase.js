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
  g.save();g.translate(27,622);g.textAlign='center';g.textBaseline='middle';
  for(const [key,label,x,y,w] of inputCaps){
    const down=controls[key],top=y+(down?1.5:0);
    g.beginPath();g.roundRect(x,top,w,21,4);
    paint(down?'#fff0bb':'#343948c9',down?'#715c45':'#f9eed2b8',1);
    g.font=key==='space'?'600 12px "Segoe UI",sans-serif':'600 14px "Segoe UI",sans-serif';
    g.fillStyle=down?'#3b3340':'#fff4dc';g.fillText(label,x+w/2,top+10.5);
  }
  g.restore();
}
