#version 330
in vec2 uv;
out vec4 frag;
uniform sampler2D artwork;
uniform float seed, phase, frameIndex, split, tear;
uniform int feedback;
float hash(float n){return fract(sin(n*91.317+17.27)*4375.813);}
float paper(vec2 p){
    vec3 v=fract(vec3(p.xyx)*.1031);
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
}
void main(){
    vec2 p=uv;
    float band=floor(p.y*(17.+floor(12.*hash(seed+4.))));
    float r=hash(band+seed);
    float base=hash(seed+43.);
    float slice=step(.76,r)*(.11*(r-.79)+.024*(base-.48))*tear;
    // At the head of a cut the shutter sees a much longer lateral exposure.
    // The two scan regions slide at different speeds and register in the middle.
    float dir=hash(seed+15.)>.5?1.:-1.;
    float speed=dir*(.11+.27*hash(seed+39.))*
                (exp(-phase*5.7)-.77*smoothstep(.46,1.,phase));
    float region=.36+.72*smoothstep(.18,.68,p.y+.32*(base-.5));
    if(hash(seed+23.)>.75)region=1.-region;
    slice+=speed*region;
    float fine=hash(floor(p.y*432.)+seed+floor(phase*4.));
    slice+=(fine-.90)*step(.90,fine)*.12*tear;
    if(feedback!=0){
        float amp=feedback==1?.92:.29;
        slice+=amp*(.019*sin(p.y*362.+frameIndex*1.7)+.037*sin(p.y*26.+phase*8.));
        slice+=step(.75,r)*.106*sin(band);
    }
    p.x+=slice;
    vec2 ab=vec2((.0021+.006*step(.91,r))*split,.00035*split);
    vec3 col=texture(artwork,p).rgb;
    float shutter=abs(speed)*(.36+.50*hash(seed+31.));
    if(shutter>.013){
        vec3 trail=vec3(0.);
        for(int i=0;i<10;i++){
            float t=float(i)/9.;
            trail+=texture(artwork,p+vec2(dir*shutter*region*t,.015*speed*t)).rgb;
        }
        col=mix(col,trail*.10,min(.94,shutter*7.));
    }
    if(split>.0){
        col.r+=texture(artwork,p+ab).r-texture(artwork,p).r;
        col.b+=texture(artwork,p-ab).b-texture(artwork,p).b;
    }
    float gr=paper(gl_FragCoord.xy+vec2(frameIndex*17.,0.))-.5;
    col+=vec3(gr*(feedback==0?.014:.105));
    if(feedback!=0)col*=.92+.08*sin(p.y*1750.+frameIndex);
    frag=vec4(col,1.);
}
