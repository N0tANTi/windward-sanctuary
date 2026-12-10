import {seeded,ease} from './ink.js';
import {duration,wingPhase} from './course.js';
import {volleys,launched} from './encounters.js';
import {rainAt,strikeTime} from './weather.js';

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
  const beat=1/3,progression=[[50,57,62,65],[46,53,58,65],[48,55,60,64],[53,60,65,69],[50,57,62,69]];
  const form=[0,1,2,3,4,1,3,2,0,3,1,4];
  function percussion(t,voice,amp,pan){
    const sec=voice==='snare'?.16:.058,start=Math.round(t*rate);
    let low=0;
    for(let j=0;j<sec*rate&&start+j<n;j++){
      const age=j/rate,sample=r()*2-1;low+=.26*(sample-low);
      const hit=voice==='snare'?low*.9+.41*Math.sin(2*Math.PI*174*age)*Math.exp(-34*age):sample-low;
      const v=hit*Math.exp(-age*(voice==='snare'?23:77))*Math.min(1,age*1100)*amp;
      left[start+j]+=v*(.7-pan);right[start+j]+=v*(.7+pan);
    }
  }
  for(let i=0;i<120;i++){
    const chord=progression[form[Math.floor(i/8)%form.length]],t=.07+i*beat,accent=i%8;
    const panorama=t>=8.5&&t<14.5||t>=23.75&&t<29.5||t>=35.5;
    note(t,.64,chord[[0,2,1,3,1,2,0,3][accent]],accent%4===0?.131:.082,i%2?.30:-.35,'pluck');
    if(!panorama){
      if(accent%2===0||accent===7)note(t,.42,0,.235,0,'drum');
      if(accent%4===2)percussion(t,'snare',.265,-.09);
      if(accent===7)percussion(t+beat*.75,'hat',.064,-.24);
      percussion(t+beat*.50,'hat',accent%2?.089:.13,.31);
      note(t+beat*(accent%2?.50:0),.26,chord[0]-12,.112,.02,'pluck');
    }else if(accent===0||accent===4){
      note(t,.86,chord[0]-12,.13,.02,'pluck');
      note(t+.09,1.52,chord[3]+12,.053,.54,'pluck');
    }
    if(i%8===0)note(t,1.8,chord[0]-12,.065,-.13,'reed');
  }
  for(const [t,secs,midi] of [[.9,1.05,69],[2.25,.55,67],[2.94,1.2,65],[4.76,.71,64],[5.63,1.21,62],
    [7.38,.78,65],[8.48,1.23,67],[10.05,.63,69],[10.92,.73,72],[11.82,1.04,74],[13.10,1.60,69]]){
    note(t,secs,midi,.123,-.10,'reed');
  }
  for(const t of [6.63,7.02,11.96,12.24])note(t,1.9,t<10?81:86,.067,.6,'pluck');
  // The wheel's clatter moves from the right wing toward the left on the pass.
  for(let i=0;i<15;i++){
    const t=19.2+i*.39,volume=.076*Math.sin(Math.PI*(i+1)/16);
    const pan=.41-i*.052;
    percussion(t,'hat',volume,pan);note(t,.28,42+(i%2)*7,volume,pan,'pluck');
  }
  for(const [t,secs,pitch] of [[15.4,1.4,65],[17.2,.76,67],[18.4,1.8,72],[20.7,.92,69],[22.0,1.6,67],
    [24.3,1.05,65],[25.7,.63,69],[26.8,1.8,72],[29.0,1.15,74],[30.6,.74,72],[31.7,1.5,69],
    [33.5,.84,67],[34.55,.65,65],[35.6,1.37,64],[37.4,2.16,62]])note(t,secs,pitch,.117,-.10,'reed');
  // The distant channel is left of the wheel. Let the low roll reach the
  // listener after the visible stroke, with a softer echo off the canyon.
  const thunderRng=seeded(42517),thunderStart=Math.round(rate*(strikeTime+1.36));
  let thunderLow=0,thunderBody=0;
  for(let i=0;i<rate*2.65;i++){
    const age=i/rate,noise=thunderRng()*2-1;
    thunderLow+=.011*(noise-thunderLow);thunderBody+=.007*(thunderLow-thunderBody);
    const roll=.64+.36*Math.sin(10.7*age+.8*Math.sin(age*5.3));
    const amp=ease(0,.09,age)*Math.exp(-1.45*age)*ease(0,.45,2.65-age);
    const v=amp*roll*(2.30*thunderBody+.105*Math.sin(2*Math.PI*(49*age+3.5*(1-Math.exp(-3*age)))));
    const j=thunderStart+i;
    left[j]+=.91*v;right[j+750]+=.66*v;
    right[j+10440]+=.30*v;left[j+15700]+=.16*v;
  }
  let lo=0,mid=0,loR=0,midR=0,tickL=0,tickR=0;
  for(let i=0;i<n;i++){
    const t=i/rate,swish=Math.max(0,-Math.cos(wingPhase(t)))**4;
    const air=.25+.23*swish+.18*Math.cos(t*.65)**2+.38*Math.exp(-((t-5.03)**2)/.24);
    const a=r()*2-1,b=r()*2-1;
    lo+=.012*(a-lo);mid+=.12*(a-mid);loR+=.012*(b-loR);midR+=.12*(b-midR);
    const shower=rainAt(t);
    tickL=.947*tickL+(a>.9984?.26:0);tickR=.947*tickR+(b>.9984?.26:0);
    const showerL=shower*((a-mid)*.045+(mid-lo)*.15+tickL*Math.sin(i*.73));
    const showerR=shower*((b-midR)*.045+(midR-loR)*.15+tickR*Math.sin(i*.69));
    const env=ease(0,.16,t)*ease(0,.58,duration-t);
    const delay=i>10656?i-10656:0;
    left[i]=env*(left[i]+(mid-lo)*air+showerL+.12*right[delay]);
    right[i]=env*(right[i]+(midR-loR)*air+showerR+.12*left[delay]);
  }
  return master=[left,right];
}
const cues=new Map();
function cue(kind){
  if(cues.has(kind))return cues.get(kind);
  const secs=kind==='pulse'?.19:kind==='shield'?.27:kind==='flyby'?.78:.82;
  const wave=new Float32Array(Math.ceil(secs*rate)),r=seeded(735),tau=2*Math.PI;
  let phase=0,noise=0,body=0;
  for(let i=0;i<wave.length;i++){
    const t=i/rate,f=t/secs;
    if(kind==='flyby'){
      phase+=tau*(320+590*(1-ease(.45,.69,t)))/rate;
      const sample=r()*2-1;noise+=.15*(sample-noise);
      wave[i]=(.19*noise+.075*Math.sin(phase+.9*Math.sin(phase*1.52)))*ease(0,.46,t)*(1-ease(.58,.78,t));continue;
    }
    const hz=kind==='pulse'?148+1450*Math.exp(-29*t):kind==='shield'?690+1840*f:43+183*Math.exp(-22*t);
    const grain=r()*2-1;phase+=tau*hz/rate;noise+=.21*(grain-noise);body+=.036*(grain-body);
    const tone=Math.sin(phase+.57*Math.sin(phase*1.49))+(kind==='shield'?.47*Math.sin(phase*2.62):0);
    const front=kind==='break'?(.48*noise+.14*grain)*Math.exp(-19*t):.12*grain*Math.exp(-112*t);
    const tail=kind==='break'?.68*body+.14*Math.sin(phase*.54)+.09*noise*Math.sin(45*t)**6:0;
    wave[i]=((kind==='break'?.41:.25)*tone+front+tail)*ease(0,.003,t)*(1-f)**2;
  }
  cues.set(kind,wave);return wave;
}
function events(shots){
  const notes=[];
  for(const v of volleys)if(launched(v,shots))notes.push({t:v.t,kind:'flyby',pan:v.pan});
  for(const s of shots){
    notes.push({t:s.t,kind:'pulse',pan:s.side*.36});
    if(s.target>=0)notes.push({t:s.arrival,kind:s.terminal?'break':'shield',pan:-s.side*.19});
  }
  return notes;
}
export function filmMix(shots){
  const channels=soundtrack().map(c=>c.slice());
  for(const {t,kind,pan} of events(shots)){
    const offset=Math.round(t*rate),wave=cue(kind);
    for(let ch=0;ch<2;ch++){
      const vol=Math.sqrt((1+(ch===0?-pan:pan))*.5);
      for(let i=0;i<wave.length&&offset+i<channels[ch].length;i++)channels[ch][offset+i]+=vol*wave[i];
    }
  }
  return channels;
}
export function makeAudio(prepare){
  let context,buffer,source,gain,active=false,clockStart=0,ready;
  const voices=new Set(),sounds=new Map();
  function hush(){
    for(const v of voices){v.stop();v.disconnect();}
    voices.clear();
  }
  function plan(time,shots){
    hush();
    if(!active||!source)return;
    for(const {t,kind,pan} of events(shots)){
      const clip=sounds.get(kind),skip=Math.max(0,time-t);
      if(skip>=clip.duration)continue;
      const v=context.createBufferSource(),balance=context.createStereoPanner();
      v.buffer=clip;balance.pan.value=pan;v.connect(balance).connect(gain);voices.add(v);
      v.onended=()=>{voices.delete(v);v.disconnect();balance.disconnect();};
      v.start(Math.max(context.currentTime,clockStart+t),skip);
    }
  }
  function sync(t,playing,shots){
    if(source){source.stop();source.disconnect();source=null;}hush();
    if(!active||!playing||t>=duration)return;
    clockStart=context.currentTime-t;
    source=context.createBufferSource();source.buffer=buffer;source.connect(gain);source.start(0,t);plan(t,shots);
  }
  return {get enabled(){return active;},sync,plan,async toggle(){
    if(!context){
      context=new AudioContext();gain=context.createGain();gain.gain.value=.84;gain.connect(context.destination);
      ready=prepare().then(channels=>{
        buffer=context.createBuffer(2,duration*rate,rate);channels.forEach((v,i)=>buffer.copyToChannel(v,i));
        for(const kind of ['pulse','shield','break','flyby']){
          const v=cue(kind),b=context.createBuffer(1,v.length,rate);b.copyToChannel(v,0);sounds.set(kind,b);
        }
      });
    }
    await Promise.all([context.resume(),ready]);active=!active;
  }};
}
