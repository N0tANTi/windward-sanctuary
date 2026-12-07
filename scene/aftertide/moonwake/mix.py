"""Assemble the music and field-only mixes from the same sample-accurate effects."""
from pathlib import Path
import subprocess
import wave
import numpy as np

RATE=48000
LENGTH=24
FRAMES=720
BEAT=60/140
START=46.267


def decode(ff,file,start=0,duration=None,filters=None):
    args=[ff,'-v','error','-ss',str(start),'-i',str(file)]
    if duration is not None:args+=['-t',str(duration)]
    if filters:args+=['-af',filters]
    data=subprocess.check_output([*args,'-ac','2','-ar',str(RATE),'-f','f32le','-'])
    return np.frombuffer(data,'<f4').reshape(-1,2).astype('f8')


def mix(ff,source: Path,music: Path,out: Path):
    count=RATE*LENGTH
    time=np.arange(count)/RATE
    fx=np.zeros((count,2))
    coast=decode(ff,source/'1195.wav',1.4,LENGTH,'highpass=f=50,lowpass=f=5700')
    fx+=coast*(.56+.19*np.cos(.80*time))[:,None]
    waves=decode(ff,source/'1204.wav',filters='highpass=f=58,lowpass=f=4400')
    air=decode(ff,source/'1489.wav',filters='highpass=f=87,lowpass=f=3500')
    splash=decode(ff,source/'1198.wav',filters='highpass=f=66,lowpass=f=4900')
    def lay(clip,beat,rate,gain,pan,reverse=False):
        # Match the body of the recording to the pose; preserve its audible lead-in.
        step=np.arange(0,len(clip)-1,rate)
        if reverse:step=(len(clip)-1)-step
        audio=np.stack([np.interp(step,np.arange(len(clip)),ch) for ch in clip.T],axis=1)
        n=len(audio);u=np.linspace(0,1,n)
        audio*=np.minimum(1,u*23)[:,None]*np.minimum(1,(1-u)*17)[:,None]
        meters=np.array([np.mean(s*s) for s in np.array_split(audio,max(1,n//1200))])
        peak=round((meters.argmax()+.5)*n/len(meters))
        at=round(beat*BEAT*RATE)-peak
        left=max(0,at);right=min(count,at+n)
        position=np.clip(pan+.56*(u-.5),-.93,.93)
        gains=np.stack([np.sqrt(1-position),np.sqrt(1+position)],axis=1)
        fx[left:right]+=gain*(audio*gains)[left-at:right-at]
    lay(waves,5.8,.89,.57,-.45)
    lay(air,12.,.73,.31,.17)
    lay(waves,17.,1.14,.25,.4,True)
    lay(air,24.,1.36,.14,.60)
    lay(air,28.,.55,.33,-.25,True)
    lay(waves,35.8,.81,.52,-.18)
    for beat,rate,gain,pan in [(44.,.85,.92,.38),(46.,1.03,.48,.47),(48.,1.18,.30,.56)]:
        lay(splash,beat,rate,gain,pan)
    lay(waves,53,.75,.54,-.12)
    tail=np.minimum(1,(LENGTH-time)/1.22)
    fx*=np.minimum(1,time/.16)[:,None]*tail[:,None]
    track=decode(ff,music,START,LENGTH,'highpass=f=30,highshelf=f=5300:g=-1.6')
    if len(track)!=count:raise ValueError('The source excerpt is shorter than 24 seconds')
    # Keep Koloto's small transients while easing the jump in level at the drop.
    bars=np.array_split(track,48)
    envelope=np.array([np.sqrt(np.mean(chunk*chunk)) for chunk in bars])
    env=np.interp(time,np.arange(48)*.5+.25,envelope)
    ride=np.clip((.15/np.maximum(.045,env))**.46,.69,1.31)
    track*=ride[:,None]*np.minimum(1,time/.23)[:,None]*np.clip((LENGTH-time)/2.32,0,1)[:,None]
    final=track*.79+fx*.82
    def export(name,data):
        wav=out/name
        with wave.open(str(wav),'wb') as handle:
            handle.setparams((2,2,RATE,count,'NONE','PCM'))
            ceiling=max(1.,np.max(np.abs(data))/.88)
            handle.writeframes((np.clip(data/ceiling,-1,1)*32767).astype('<i2').tobytes())
    export('music.wav',final)
    export('field.wav',fx*1.57)
    # Short attacks and bass are animation controls, sampled at video frame centres.
    mono=track.mean(axis=1)
    energy=[];flux=[];previous=np.zeros(1025)
    for i in range(FRAMES):
        at=int((i+.5)*RATE/30)
        segment=np.pad(mono[max(0,at-1024):at+1024],(max(0,1024-at),max(0,at+1024-len(mono))))
        spectrum=np.abs(np.fft.rfft(segment*np.hanning(2048)))
        energy.append(np.sqrt(np.mean(spectrum[2:10]**2)))
        flux.append(np.mean(np.maximum(0,spectrum[15:290]-previous[15:290])))
        previous=spectrum
    cues=np.stack([np.clip(np.array(v)/max(.001,np.percentile(v,97)),0,1) for v in (energy,flux)],axis=1)
    return cues.round(4).tolist()
