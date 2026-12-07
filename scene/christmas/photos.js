const photoDataNode=document.getElementById('photo-data');
const photoData=JSON.parse(photoDataNode.textContent);
function readPhoto(url){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>resolve(img);
    img.onerror=()=>reject(new Error('无法读取照片，请选择 JPG、PNG 或 WebP'));
    img.src=url;
  });
}
window.readyPhotos=Promise.all(photoData.map(async (url,i)=>{images[i]=await readPhoto(url)})).then(()=>paint(f||0));
const picker=document.getElementById('choose'), statusText=document.getElementById('photo-status');
let slot=0;
for(const button of document.querySelectorAll('button[data-slot]')){
  button.onclick=()=>{slot=Number(button.dataset.slot);picker.value='';picker.click()};
}
picker.onchange=async()=>{
  const file=picker.files[0],index=slot;
  if(!file)return;
  const url=URL.createObjectURL(file);
  try{
    const source=await readPhoto(url);
    const ratio=Math.min(1,1600/Math.max(source.naturalWidth,source.naturalHeight));
    const c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(source.naturalWidth*ratio));c.height=Math.max(1,Math.round(source.naturalHeight*ratio));
    const d=c.getContext('2d');d.fillStyle='#f5ecdb';d.fillRect(0,0,c.width,c.height);d.drawImage(source,0,0,c.width,c.height);
    const data=c.toDataURL('image/jpeg',.93);
    const image=await readPhoto(data);images[index]=image;photoData[index]=data;
    photoDataNode.textContent=JSON.stringify(photoData);
    const aud=document.getElementById('audio');
    if(!aud.paused)document.getElementById('play').click();
    const seek=document.getElementById('seek');seek.value=String(window.story.photoFrames?.[index]??(29+8*index)*12);seek.dispatchEvent(new Event('input'));
    statusText.textContent='照片 '+(index+1)+' 已换好';
  }catch(error){statusText.textContent=error.message}
  finally{URL.revokeObjectURL(url)}
};
document.getElementById('save-card').onclick=()=>{
  const clone=document.documentElement.cloneNode(true);
  clone.querySelector('#photo-data').textContent=JSON.stringify(photoData);
  clone.querySelector('#photo-status').textContent='';
  clone.querySelector('#play').textContent='播放';
  clone.querySelector('#mute').textContent='静音';
  const blob=new Blob(['<!doctype html>\n',clone.outerHTML],{type:'text/html;charset=utf-8'});
  const url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url;a.download=window.story.saveName??'Christmas-with-love.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
};
