// Custom strokes on a 100 unit grid. The SDF is made once on startup.
function letterMap(){
 const c=document.createElement('canvas')
 const W=2400,H=1200
 c.width=W;c.height=H
 const d=c.getContext('2d',{willReadFrequently:true})
 const letters={
   T:'M0 0H22V15H14.5V100H7.5V15H0Z',
   H:'M0 0H7V42H15V0H22V100H15V57H7V100H0Z',
   R:'M0 0H14Q22 0 22 20V39Q22 54 17.8 57L23 100H15.3L10.9 60H7V100H0Z M7 15V45H12Q15 45 15 39V21Q15 15 12 15Z',
   E:'M0 0H22L20 15H7V41H19V56H7V85H22V100H0Z',
   S:'M22 33H15V21Q15 14 12 14H10Q7 14 7 22V29Q7 35 10 38L17.5 47Q22 52 22 66V81Q22 101 13 101H9Q0 101 0 81V67H7V80Q7 86 10 86H12Q15 86 15 79V71Q15 65 12 62L5 54Q0 48 0 34V19Q0 -1 9 -1H13Q22 -1 22 20Z',
   O:'M9 -1H13Q22 -1 22 20V80Q22 101 13 101H9Q0 101 0 80V20Q0 -1 9 -1Z M10 14Q7 14 7 21V79Q7 86 10 86H12Q15 86 15 79V21Q15 14 12 14Z',
   L:'M0 0H7V85H22L20 100H0Z',
   D:'M0 0H13Q22 0 22 21V79Q22 100 13 100H0Z M7 15V85H11Q15 85 15 77V23Q15 15 11 15Z'
 }
 // 218 units wide. The slit after S follows the same shear as the stems.
 d.setTransform(10,0,-1.08,7.2,164,240)
 for(const ch of 'THRESHOLD'){
    d.fill(new Path2D(letters[ch]),'evenodd')
    d.translate(24.5,0)
 }
 const bytes=d.getImageData(0,0,W,H).data
 const dist=new Float32Array(W*H),out=new Uint8Array(W*H)
 for(let i=0;i<dist.length;i++){
   let a=bytes[i*4+3]
   dist[i]=(a>0&&a<255)?Math.abs(a/255-.5):
      (a!==bytes[i*4-1]||a!==bytes[i*4+7]||
       a!==bytes[(i-W)*4+3]||a!==bytes[(i+W)*4+3])?.5:60
 }
 // Symmetric chamfer distance, encoded within 32 source pixels of an edge.
 for(let s of [1,-1]){
   let start=s===1?W+1:dist.length-W-2
   for(let i=start;i>W&&i<dist.length-W-1;i+=s){
    dist[i]=Math.min(dist[i],dist[i-s]+1,dist[i-s*W]+1,
                     dist[i-s*W+1]+1.414,dist[i-s*W-1]+1.414)
   }
 }
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   let i=x+y*W
   out[(H-1-y)*W+x]=Math.round(127.5+(bytes[4*i+3]>127?1:-1)*Math.min(31.875,dist[i])*4)
 }
 return {W,H,out}
}
