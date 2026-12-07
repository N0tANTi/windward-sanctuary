#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 part;
uniform vec3 rotation,place,angles;
uniform vec4 action;
out vec3 N;
out vec3 P;
out vec2 dialUV;
flat out int M;
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
    vec3 p=pos,n=normal; M=int(part.x+.5);float id=part.y;
    dialUV=vec2(.5+p.x*.5,.5-p.y*.5);
    if(id>=0.&&id<60.){
        float a=id*.104719755;
        vec3 hub=vec3(sin(a)*.81,cos(a)*.81,.045);
        float launch=smoothstep(.0,.92,action.x*(1.19+.22*sin(id*1.78)));
        p-=hub;
        float accent=mod(id,5.)<.1?1.:0.;
        p*=vec3(1.+(2.5+2.4*accent)*launch,1.+(1.35+1.8*accent)*launch,1.+3.*launch);
        p.xz=turn(launch*(a*1.15+action.y*1.75))*p.xz;
        n.xz=turn(launch*(a*1.15+action.y*1.75))*n.xz;
        p.xy=turn(launch*(sin(id)*1.9+action.y*.85))*p.xy;
        n.xy=turn(launch*(sin(id)*1.9+action.y*.85))*n.xy;
        hub.xy*=1.+launch*(.56+.35*pow(.5+.5*cos(id*.63),2.));
        hub.xy=turn(launch*(.12+action.y*.40+.35*sin(a*3.)))*hub.xy;
        hub.z+=launch*(1.40*sin(a*2.+action.y*.75)+.22*sin(id));
        p+=hub;
    }else if(id>=60.){
        float a=id>61.5?angles.z:id>60.5?angles.y:angles.x;
        p.xy=turn(-a)*p.xy;n.xy=turn(-a)*n.xy;
        if(id>61.5){p.z+=.42*action.x+action.w*1.02;p.x+=action.w*.40;}
        else{p.z-=action.z*1.4;p.xy*=1.-.52*action.z;}
    }else{
        p.z-=action.z*1.40;
        p.xy*=1.-action.z*.52;
    }
    p.xy=turn(rotation.z)*p.xy;n.xy=turn(rotation.z)*n.xy;
    p.yz=turn(rotation.x)*p.yz;n.yz=turn(rotation.x)*n.yz;
    p.xz=turn(rotation.y)*p.xz;n.xz=turn(rotation.y)*n.xz;
    P=p;N=n;float depth=max(.48,4.2-p.z);
    gl_Position=vec4(p.xy*vec2(.75,1.)*place.z*4.2+place.xy*depth,depth*.65-.95,depth);
}
