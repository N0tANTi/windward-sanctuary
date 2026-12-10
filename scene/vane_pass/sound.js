import {seeded,ease} from './ink.js';
import {duration} from './course.js';

export const rate=48000;
let master;
export function soundtrack(){
  if(master)return master;
  const n=duration*rate, left=new Float32Array(n),right=new Float32Array(n);
  const r=seeded(42887);
  const hz=m=>440*2**((m-69)/12),tau=Math.PI*2;
  function note(start,secs,midi,amp,pan,voice) {
    const f=hz(midi),offset=Math.round(start*rate),count=Math.min(Math.round(secs*rate),n-offset);
    const l=Math.sqrt((1-pan)/2),rr=Math.sqrt((1+pan)/2);
    for(let j=0;j<count;j++){
      const t=j/rate,ph=tau*f*t,fade=ease(0,.025,t)*ease(0,.16,secs-t);
      let v;
      if(voice==='reed'){
        const vibrato=.11*Math.sin(tau*4.6*t)*ease(.08,.35,t);
        v=(Math.sin(ph+vibrato)+.18*Math.sin(ph*2+vibrato)+.09*Math.sin(ph*3))*
          ease(0,.16,t)*ease(0,.23,secs-t)*(.91+.09*Math.sin(3.1*t));
      }else if(voice==='drum'){
        v=Math.sin(tau*50*t+10*(1-Math.exp(-t*24)))*Math.exp(-t*8);
      }else{
        v=Math.sin(ph)*Math.exp(-t*2.7)+.43*Math.sin(ph*2.01)*Math.exp(-t*4.8)+
          .22*Math.sin(ph*3.97)*Math.exp(-t*6.8);
      }
      v*=fade*amp;left[offset+j]+=v*l;right[offset+j]+=v*rr;
    }
  }
  const beat=.417,progression=[[50,57,62,65],[46,53,58,65],[48,55,60,64],[53,60,65,69],[50,57,62,69]];
  for(let i=0;i<35;i++){
    const chord=progression[Math.floor(i/8)],t=.13+i*beat;
    note(t,1.45,chord[[0,2,1,3,1,2,0,3][i%8]],i%4===0?.135:.087,i%2?.3:-.35,'pluck');
    if(i%4===0||i%8===5)note(t,.66,0,.14,0,'drum');
  }
  for(const [t,secs,midi] of [[.9,1.05,69],[2.25,.55,67],[2.94,1.2,65],[4.76,.71,64],[5.63,1.21,62],
    [7.38,.78,65],[8.48,1.23,67],[10.05,.63,69],[10.92,.73,72],[11.82,1.04,74],[13.10,1.60,69]]){
    note(t,secs,midi,.123,-.10,'reed');
  }
  for(const t of [6.63,7.02,11.96,12.24])note(t,1.9,t<10?81:86,.067,.6,'pluck');
  let lo=0,mid=0,loR=0,midR=0;
  for(let i=0;i<n;i++){
    const t=i/rate,air=.24+.14*Math.sin(t*.81)**2+.44*Math.exp(-((t-6.8)**2)/.52);
    const a=r()*2-1,b=r()*2-1;
    lo+=.012*(a-lo);mid+=.12*(a-mid);loR+=.012*(b-loR);midR+=.12*(b-midR);
    const env=ease(0,.16,t)*ease(0,.58,duration-t);
    const delay=i>10656?i-10656:0;
    left[i]=env*(left[i]+(mid-lo)*air+.12*right[delay]);
    right[i]=env*(right[i]+(midR-loR)*air+.12*left[delay]);
  }
  return master=[left,right];
}
export function makeAudio(){
  let context,buffer,source,gain,active=false;
  function stop(){if(source){source.stop();source.disconnect();source=null;}}
  function sync(time,playing){
    stop();if(!active||!playing||time>=duration)return;
    source=context.createBufferSource();source.buffer=buffer;source.connect(gain);source.start(0,time);
  }
  return {get enabled(){return active;},sync,async toggle(){
    if(!context){
      context=new AudioContext();gain=context.createGain();gain.gain.value=.84;gain.connect(context.destination);
      buffer=context.createBuffer(2,duration*rate,rate);soundtrack().forEach((c,i)=>buffer.copyToChannel(c,i));
    }
    await context.resume();active=!active;return active;
  }};
}
