const images=[null,null,null];
window.story={count:576,photoFrames:[137,290,430],saveName:'SNOWPRINT.html',cuts:[[0,()=>snowprintFrame()]]};
document.getElementById('audio').loop=true;
let snowRenderer;
function makeSnowRenderer(){
  const canvas=document.createElement('canvas');
  const g=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
  if(!g)throw Error('SNOWPRINT 需要 WebGL 2。');
  const pipeline=g.createProgram();
  for(const [kind,id] of [[g.VERTEX_SHADER,'snow-vert'],[g.FRAGMENT_SHADER,'snow-frag']]){
    const s=g.createShader(kind);g.shaderSource(s,document.getElementById(id).textContent.trim());g.compileShader(s);
    if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
    g.attachShader(pipeline,s);
  }
  g.linkProgram(pipeline);
  if(!g.getProgramParameter(pipeline,g.LINK_STATUS))throw Error(g.getProgramInfoLog(pipeline));
  g.useProgram(pipeline);
  const loc=Object.fromEntries(['beat','pass','grid','aspectImage','photo'].map(k=>[k,g.getUniformLocation(pipeline,k)]));
  const cols=192,rows=132,{metal,dust}=cutSnowCrystal(cols,rows);
  function geometry(data,instanced){
    const vao=g.createVertexArray();g.bindVertexArray(vao);
    const buffer=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buffer);g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW);
    for(const [attrib,size,offset] of [[0,3,0],[1,3,12],...(instanced?[[2,2,24]]:[])]){
      g.enableVertexAttribArray(attrib);
      g.vertexAttribPointer(attrib,size,g.FLOAT,false,(instanced?8:6)*4,offset);
      if(instanced)g.vertexAttribDivisor(attrib,1);
    }
    return vao;
  }
  const flake=geometry(metal,false),grains=geometry(dust,true);
  const loaded=[null,null,null],textures=loaded.map(()=>{
    const tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex);
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([200,202,195,255]));
    for(const side of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,side,g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.generateMipmap(g.TEXTURE_2D);
    return tex;
  });
  function select(i){
    const im=images[i];g.bindTexture(g.TEXTURE_2D,textures[i]);
    if(im&&loaded[i]!==im){
      g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,im);g.generateMipmap(g.TEXTURE_2D);loaded[i]=im;
    }
    const ratio=im?im.naturalWidth/im.naturalHeight:1.33;
    const width=Math.min(2.48,1.59*ratio);g.uniform2f(loc.aspectImage,width,width/ratio);
  }
  function sheet(pass){
    g.uniform1i(loc.pass,pass);g.bindVertexArray(grains);
    g.drawArraysInstanced(g.TRIANGLES,0,6,cols*rows);
  }
  return function draw(beat,width){
    if(canvas.width!==width){canvas.width=width;canvas.height=width*3/4;}
    g.viewport(0,0,canvas.width,canvas.height);g.clearColor(0,0,0,0);
    g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.uniform1f(loc.beat,beat);g.uniform2f(loc.grid,cols,rows);
    g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ONE_MINUS_SRC_ALPHA);
    if(beat>23&&beat<42){
      g.disable(g.DEPTH_TEST);select(1);sheet(2);
    }
    g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);
    if(beat<10||beat>53){
      g.uniform1i(loc.pass,0);g.bindVertexArray(flake);g.drawArrays(g.TRIANGLES,0,metal.length/6);
    }
    select(beat<23?0:beat<41?1:2);
    if(beat>3&&beat<62)sheet(1);
    g.bindVertexArray(null);g.uniform1i(loc.pass,3);g.drawArrays(g.TRIANGLE_STRIP,0,642);
    if(g.getError()!==g.NO_ERROR)throw Error('Snow crystal render failed');
    return canvas;
  };
}
function snowprintFrame(){
  const b=f/9,phase=b*Math.PI/32;
  const smooth=(a,c)=>ease(clamp((b-a)/(c-a)));
  const gate=(a,c,d,e)=>smooth(a,c)*(1-smooth(d,e));
  const shadow=gate(22.2,28.4,35.6,41.2),rush=gate(18,22.5,24,28)+gate(36,40,42,46);
  const color=(a,c,t)=>'rgb('+a.map((v,i)=>Math.round(lerp(v,c[i],t))).join(',')+')';
  const center=ctx.createRadialGradient(279+108*Math.sin(phase),192+55*Math.sin(phase*2),26,345,239,498);
  center.addColorStop(0,color([37,47,86],[251,237,206],shadow));
  center.addColorStop(.57,color([20,25,53],[232,210,183],shadow));
  center.addColorStop(1,color([7,11,27],[204,182,165],shadow));
  rect(center);
  // A sparse star map leaves open space around the refracting silhouette.
  ctx.save();ctx.globalAlpha=(1-shadow)*.68;
  for(let i=0;i<90;i++){
    const z=rand(i+52);
    const x=640*rand(i+371)+4*z*Math.sin(phase+z*6),y=480*rand(i+632)+4*z*Math.cos(phase+z*4);
    ctx.fillStyle=i%9?'#8e9bba':'#efc4a1';ctx.globalAlpha=(1-shadow)*(.21+.36*z);
    ctx.fillRect(x,y,.45+z,.45+z);
  }ctx.restore();
  if(!snowRenderer)snowRenderer=makeSnowRenderer();
  ctx.drawImage(snowRenderer(b,art.width),0,0,W,H);
  const letter=(str,x,y,font,ink,align='left')=>{
    ctx.font=font;ctx.fillStyle=ink;ctx.textAlign=align;ctx.fillText(str,x,y);
  };
  const ink=color([228,224,219],[58,48,62],shadow);
  // The running strip is tied to musical phase, like the perforations along a piece of film.
  ctx.save();ctx.globalAlpha=.52;
  for(let i=0;i<64;i++){
    const x=32+i*2.47,h=(i%8===0?5:i%2===0?3:1.8);
    ctx.fillStyle=Math.floor(b)===i?'#ff754a':ink;
    ctx.fillRect(x,455-h,Math.floor(b)===i?1.8:.65,h);
  }ctx.restore();
  const title=1-smooth(2.9,5.1)+smooth(61.5,64);
  if(title>.001)alpha(title,()=>{
    letter('Snowprint',27,415,'italic 62px Georgia',ink);
    letter('DECEMBER   /   25',33,436,'9px Consolas, monospace',ink);
  });
  const ending=gate(54.4,57.3,60.4,62.4);
  if(ending>.001)alpha(ending,()=>letter('Merry Christmas.',28,416,'italic 46px Georgia',ink));
  const captions=[[9.7,12.2,17.9,20.3,'I','In the snow.'],[25.8,29.5,35.3,37.7,'II','In its shadow.'],[41.8,45.1,50.8,53.4,'III','In the light.']];
  for(const [a,c,d,e,no,phrase] of captions){
    const level=gate(a,c,d,e);
    if(level>.001)alpha(level,()=>{
      letter(no,32,425,'11px Consolas, monospace',ink);
      letter(phrase,53,427,'italic 19px Georgia',ink);
    });
  }
  ctx.save();ctx.globalAlpha=.75*(1-.6*rush);letter('25  /  XII',609,455,'10px Consolas, monospace',ink,'right');ctx.restore();
}
