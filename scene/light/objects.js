// Small grids are authored here at sprite resolution. No bitmap assets are loaded.
function makeIcons(){
 const sprites={},ink='#211828',milk='#fff3cc',blue='#25448b',ruby='#d92d28'
 let g
 function grid(name,w,h,paint){
   const s=sprites[name]=document.createElement('canvas')
   s.width=w;s.height=h;g=s.getContext('2d');paint()
 }
 const box=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 function poly(c,...pts){
  for(let y=.5;y<g.canvas.height;y++){
   let hit=[]
   for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){
    const [a,b]=[pts[i+1],pts[j+1]]
    if((a>y)!=(b>y))hit.push(Math.round(pts[i]+(y-a)*(pts[j]-pts[i])/(b-a)))
   }
   hit.sort((a,b)=>a-b)
   for(let i=0;i<hit.length;i+=2)box(c,hit[i],y-.5,hit[i+1]-hit[i],1)
  }
 }
 function oval(c,x,y,rx,ry=rx){
  for(let j=Math.floor(y-ry);j<y+ry;j++){
   let span=rx*Math.sqrt(Math.max(0,1-((j+.5-y)/ry)**2))
   box(c,Math.round(x-span),j,Math.round(x+span)-Math.round(x-span),1)
  }
 }
 for(let frame=0;frame<5;frame++)grid('pane'+frame,40,39,()=>{
   box(ink,2,1,36,36);box('#704437',3,2,34,33)
   box('#ffbf63',4,3,32,31);box('#663432',5,4,30,29)
   box('#ffdb57',6,5,28,27)
   oval('#ffe987',21,19,12,13);oval('#fff4ae',21,22,11,10)
   poly('#fff5c7',17,32,25,19,26,19,18,32)
   box('#874632',19,5,2,27);box('#fbb84f',21,5,1,27)
   box('#874632',6,13,28,2);box('#ef9d39',6,12,28,1)
   box('#bc6c32',6,5,28,1)
   // Tied vermilion curtain. A four-pixel billow gives the room a pulse.
   for(let j=5;j<=30;j++){
     let x=j<22?Math.round(9+(6+frame*.55)*Math.cos((j-5)/17*1.57)):Math.round(9+(j-22)*(.38+frame*.066))
     box('#b33423',6,j,x-5,1);box('#f35327',7,j,x-7,1)
     box('#cc3120',Math.round((x+7)*.5),j,1,1)
     box('#ff8a40',x-1,j,1,1)
   }
   box('#702937',6,21,5,2);box('#ffc857',6,21,4,1)
   // A blue and white pot, three leaves and a five-petal blossom.
   box('#375c35',28,23,1,6)
   poly('#226043',28,28,24,27,23,24,26,24,29,28,30,24,34,23,33,26)
   box('#79a947',24,24,3,1);box('#639738',31,24,2,1)
   box(ruby,27,21,3,4);box('#ed3725',26,22,5,2);box('#ffbc24',28,22,1,1)
   box(blue,25,28,7,2);box('#374674',26,30,5,3)
   box('#fff9e2',26,28,5,1);box('#d8eaf3',27,30,3,2)
   box(ink,0,34,40,4);box('#fec371',1,34,38,1);box('#9e573d',1,35,38,2)
   box(milk,2,34,25,1);box(ink,2,38,36,1)
 })
 grid('bowl',53,36,()=>{
  box(ink,15,29,23,7);box(blue,16,29,21,6);box(milk,18,29,15,4)
  oval(ink,26,15,26,18);oval('#7693bd',26,15,24,17)
  oval('#f4f3db',24,14,22,17)
  oval(blue,26,10,26,11);oval(milk,26,10,24,9);oval('#cb652d',26,11,22,7)
  for(let i=0;i<6;i++)oval('#ffbf58',17+5*i,12+Math.round(Math.sin(i)*2),6,1)
  poly('#52853f',30,11,32,2,37,5,37,8,41,4,46,7,41,12,32,14)
  poly('#bada64',32,11,34,4,36,7,34,11,44,7,41,11)
  oval('#fffae6',18,11,10,5);oval('#ff9918',18,10,5,4);box('#ffe46c',15,8,3,1)
  for(let i of [7,25,27,36,39])box('#50722f',i,i%2?14:12,2,1)
  // Cobalt fish and two bow waves on the porcelain.
  poly(blue,15,22,21,25,24,23,29,23,33,25,28,28,23,28,20,26,16,29,17,25)
  box(milk,29,25,1,1);box(blue,11,23,3,1);box(blue,35,25,4,1)
 })
 grid('door',39,54,()=>{
  box(ink,1,1,37,53);box('#ac6541',2,2,35,51)
  box('#ffdf60',5,5,28,46);box(milk,29,15,4,36)
  poly(ink,4,3,28,6,28,49,4,53)
  poly('#27605d',5,4,26,7,26,48,5,52)
  box('#467e66',6,7,18,40);box('#194047',8,9,14,19)
  box('#315f54',9,10,13,18);box('#244d47',8,35,14,10);box('#376750',9,36,12,9)
  poly('#e63a21',15,11,23,19,15,27,7,19)
  box('#ffd154',13,17,5,4);box(ruby,14,18,3,2)
  box(ink,20,29,5,4);box('#ffc355',21,29,3,3);box(milk,21,29,2,1)
  box('#ffd774',32,5,1,45);box('#9c5030',1,52,37,1)
 })
 grid('clock',32,33,()=>{
  for(let x of [7,25]){
    box(ink,x-2,27,4,6);oval(ink,x,7,7,6);oval('#f34b33',x,6,6,4)
    box('#ff9546',x-3,3,3,1)
  }
  box(ink,14,1,4,5)
  oval(ink,16,17,15);oval('#c3332c',16,17,14)
  oval('#f96732',15,16,13);oval(ink,16,17,12);oval(milk,16,17,11)
  for(let i=0;i<12;i++)box(ink,16+Math.floor(9*Math.cos(i*Math.PI/6)),17+Math.floor(9*Math.sin(i*Math.PI/6)),1,1)
  box(ink,15,9,2,9);poly(ink,15,18,11,13,12,12,18,17);oval(ruby,16,17,2)
 })
 grid('key',42,19,()=>{
  oval(ink,9,9,9);box(ink,12,6,29,7)
  for(let x of [27,36])box(ink,x,10,5,6)
  oval('#e8a622',9,9,8);box('#e8a622',12,7,28,5)
  for(let x of [28,37])box('#ffd54f',x,11,3,4)
  oval('#ffd54f',8,8,7);oval(ink,7,8,3);g.clearRect(5,7,4,2)
  box(milk,17,7,22,1);box('#9f5b27',16,10,22,1);box(milk,6,2,5,1)
 })
 grid('flask',24,45,()=>{
  box(ink,13,9,11,20);g.clearRect(16,12,5,14)
  box(ink,0,6,19,38);box('#972133',1,7,17,36)
  box(ruby,3,8,11,33);box('#ff8070',4,10,2,28)
  box(ink,3,0,13,8);box('#d1d5cb',4,1,11,6);box(milk,6,1,3,6)
  box(ink,1,41,17,4);box('#d1d5cb',2,41,15,2)
  poly('#62b783',6,28,11,33,16,25,13,26,11,31,8,27)
  oval(milk,10,23,4);oval('#ffca35',10,23,2)
 })
 grid('umbrella',43,39,()=>{
  oval(ink,17,33,6);oval(milk,17,33,3);g.clearRect(10,25,13,8)
  box(ink,20,0,3,34);box('#a47c61',21,4,1,29)
  for(let x=0;x<43;x++){
   let y=20-Math.round(17*Math.sqrt(1-((x-21)/21.5)**2))
   let h=20-y-Math.round(Math.abs(Math.sin(x*Math.PI/14))*2)
   box(ink,x,y,1,h);box(x<14?'#ee7c20':x<29?'#ffbf26':'#f6a129',x,y+1,1,h-2)
  }
  poly(milk,14,16,16,7,20,4,18,9,16,16)
 })
 grid('bag',34,34,()=>{
  oval(ink,17,10,10);oval('#a26746',17,10,8);g.clearRect(11,4,12,10)
  box(ink,1,10,32,23);box('#743324',2,10,30,22)
  box('#be6144',3,11,25,20);box('#863c28',3,12,26,11);box('#c97b4e',3,11,25,10)
  box('#e4a66b',3,11,25,2)
  box(ink,13,19,6,6);box('#f9c146',14,20,4,4)
 })
 grid('shoes',37,33,()=>{
  for(let [x,y] of [[9,12],[28,17]]){
   oval(ink,x,y+2,9,14);oval('#eac18d',x,y+2,8,13)
   oval('#9f633f',x,y+2,6,11);oval('#ffdb9c',x,y+4,6,9)
   oval(blue,x,y-4,8,7);box(blue,x-7,y-4,14,7)
   box(milk,x-7,y-2,14,2);box('#98caea',x-7,y+1,14,1)
  }
 })
 grid('phone',25,43,()=>{
  box(ink,0,2,25,39);box(ink,2,0,21,43)
  box('#8595b7',1,2,23,38);box('#11152b',2,1,21,41)
  box('#3345a1',3,5,19,32);poly('#6058c7',3,25,22,8,22,25,3,34)
  box('#b2c3cd',9,2,7,1);box(milk,9,39,7,1)
  box(milk,5,15,15,10);poly(milk,8,25,11,25,8,28)
  for(let x of [8,12,16])box(blue,x,19,2,2)
  oval(ruby,20,15,3)
 })
 return sprites
}
