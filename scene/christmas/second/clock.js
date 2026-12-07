// A lathed dial, raised indices and three hands share a real perspective camera.
let chronograph;
function makeChronograph(){
  const plate=document.createElement('canvas');
  const gpu=plate.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:true});
  if(!gpu)throw Error('The chronograph needs WebGL 2');
  const program=gpu.createProgram();
  function compile(kind,id){
    const shader=gpu.createShader(kind);gpu.shaderSource(shader,document.getElementById(id).textContent);gpu.compileShader(shader);
    if(!gpu.getShaderParameter(shader,gpu.COMPILE_STATUS))throw Error(gpu.getShaderInfoLog(shader));
    gpu.attachShader(program,shader);
  }
  compile(gpu.VERTEX_SHADER,'chrono-vert');compile(gpu.FRAGMENT_SHADER,'chrono-frag');
  gpu.linkProgram(program);if(!gpu.getProgramParameter(program,gpu.LINK_STATUS))throw Error(gpu.getProgramInfoLog(program));
  gpu.useProgram(program);
  const vertices=[];
  const trig=(r,a,z)=>[r*Math.sin(a),r*Math.cos(a),z];
  function face(a,b,c,mat,id,normals){
    const v=b.map((n,i)=>n-a[i]),w=c.map((n,i)=>n-a[i]);
    let n=[v[1]*w[2]-v[2]*w[1],v[2]*w[0]-v[0]*w[2],v[0]*w[1]-v[1]*w[0]];
    const l=Math.hypot(...n)||1;n=n.map(x=>x/l);
    for(const [j,p] of [a,b,c].entries())vertices.push(...p,...(normals?.[j]??n),mat,id);
  }
  function lathe(profile,mat){
    for(let j=0;j+1<profile.length;j++){
      const [r,z]=profile[j],[s,k]=profile[j+1],dr=s-r,dz=k-z,dist=Math.hypot(dr,dz);
      for(let i=0;i<192;i++){
        const a=i*TAU/192,b=(i+1)*TAU/192;
        const A=trig(r,a,z),B=trig(r,b,z),C=trig(s,b,k),D=trig(s,a,k);
        const normal=t=>[-dz/dist*Math.sin(t),-dz/dist*Math.cos(t),dr/dist];
        face(A,B,C,mat,-1,[normal(a),normal(b),normal(b)]);face(A,C,D,mat,-1,[normal(a),normal(b),normal(a)]);
      }
    }
  }
  lathe([[.001,.016],[.83,.016],[.89,.026]],1);
  lathe([[.884,.026],[.891,.068],[.907,.075],[.915,.040],[.924,.035]],0);
  lathe([[.924,.035],[.944,.089],[.96,.096],[.989,.06],[1,.022],[1,-.09],[.982,-.132],[.94,-.155],[.02,-.155]],0);
  lathe([[.29,.02],[.30,.023],[.303,.020]],0);
  lathe([[.997,-.014],[1.004,-.020],[1.004,-.041],[.997,-.047]],2);
  lathe([[.001,.138],[.026,.138],[.048,.124],[.054,.100],[.052,.081]],0);
  for(let i=0;i<60;i++){
    const a=i*TAU/60, major=i%5===0;
    const radial=(x,y,z)=>[Math.cos(a)*x+Math.sin(a)*y,-Math.sin(a)*x+Math.cos(a)*y,z];
    const w=major?.019:.0067,r1=major?.696:.777,r2=.845;
    const p=[[-w,r1,.039],[w,r1,.039],[w,r2,.039],[-w,r2,.039]].map(v=>radial(...v));
    const top=[[-w*.67,r1+.009,.060],[w*.67,r1+.009,.060],[w*.67,r2-.009,.060],[-w*.67,r2-.009,.060]].map(v=>radial(...v));
    for(let j=0;j<4;j++){let k=(j+1)%4;face(p[j],p[k],top[k],3,i);face(p[j],top[k],top[j],3,i)}
    face(top[0],top[1],top[2],major?4:3,i);face(top[0],top[2],top[3],major?4:3,i);
  }
  function pointer(length,w,mat,id,z,tail) {
    const p=[[0,length,z],[w,.27*length,z],[w*.42,-tail,z],[-w*.42,-tail,z],[-w,.27*length,z]],ridge=[0,.18,z+.021];
    for(let i=0;i<p.length;i++)face(p[i],p[(i+1)%p.length],ridge,mat,id);
  }
  pointer(.45,.043,5,60,.063,.085);pointer(.64,.031,5,61,.082,.095);
  pointer(.848,.012,6,62,.111,.22);
  const buf=gpu.createBuffer();gpu.bindBuffer(gpu.ARRAY_BUFFER,buf);gpu.bufferData(gpu.ARRAY_BUFFER,new Float32Array(vertices),gpu.STATIC_DRAW);
  for(const [i,len,offset] of [[0,3,0],[1,3,3],[2,2,6]]){
    gpu.enableVertexAttribArray(i);gpu.vertexAttribPointer(i,len,gpu.FLOAT,false,32,offset*4);
  }
  const dial=document.createElement('canvas');dial.width=dial.height=1024;
  const d=dial.getContext('2d');d.fillStyle='#1c2223';d.fillRect(0,0,1024,1024);d.translate(512,512);
  d.textAlign='center';d.textBaseline='middle';
  for(let i=0;i<60;i++){
    const a=i*TAU/60;d.save();d.rotate(a);
    d.strokeStyle=i%5?'#8d8f85':'#e4d7b5';d.lineWidth=i%5?1:2.2;d.beginPath();d.moveTo(0,-441);d.lineTo(0,i%5?-433:-425);d.stroke();d.restore();
  }
  for(let j=1;j<=12;j++){
    const a=j*TAU/12,x=318*Math.sin(a),y=-318*Math.cos(a);
    d.fillStyle=j%3===0?'#e7ddc4':'#b5baa8';d.font=(j%3===0?'italic 64px Georgia':'23px Consolas');d.fillText(String(j),x,y);
  }
  d.fillStyle='#c9c4aa';d.font='bold 13px Consolas';d.fillText('M I D N I G H T',0,-118);
  d.font='italic 22px Georgia';d.fillText('December',0,160);
  d.font='10px Consolas';d.fillText('24     /     25',0,188);
  const tex=gpu.createTexture();gpu.bindTexture(gpu.TEXTURE_2D,tex);
  gpu.texParameteri(gpu.TEXTURE_2D,gpu.TEXTURE_MIN_FILTER,gpu.LINEAR_MIPMAP_LINEAR);
  gpu.texParameteri(gpu.TEXTURE_2D,gpu.TEXTURE_MAG_FILTER,gpu.LINEAR);
  gpu.texImage2D(gpu.TEXTURE_2D,0,gpu.RGBA,gpu.RGBA,gpu.UNSIGNED_BYTE,dial);gpu.generateMipmap(gpu.TEXTURE_2D);
  const uniform=Object.fromEntries(['rotation','place','action','angles','lightTime'].map(k=>[k,gpu.getUniformLocation(program,k)]));
  return function render(o){
    const w=art.width,h=art.height;
    if(plate.width!==w||plate.height!==h){plate.width=w;plate.height=h}
    gpu.viewport(0,0,w,h);gpu.clearColor(0,0,0,0);gpu.clear(gpu.COLOR_BUFFER_BIT|gpu.DEPTH_BUFFER_BIT);gpu.enable(gpu.DEPTH_TEST);
    gpu.uniform3fv(uniform.rotation,[o.rx,o.ry,o.rz]);gpu.uniform3fv(uniform.place,[o.x/320-1,1-o.y/240,o.r/240]);
    gpu.uniform4fv(uniform.action,[o.burst,o.phase,o.sink??0,o.launch??0]);
    gpu.uniform3fv(uniform.angles,[o.hour??-.18,o.minute??-.055,o.needle]);gpu.uniform1f(uniform.lightTime,o.phase);
    gpu.drawArrays(gpu.TRIANGLES,0,vertices.length/8);
    ctx.drawImage(plate,0,0,W,H);
  };
}
function clockwork(o){(chronograph??=makeChronograph())(o)}
