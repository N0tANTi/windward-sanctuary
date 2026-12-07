#version 300 es
precision highp float;
in vec3 P,N;in vec2 dialUV;
flat in int M;
uniform sampler2D surfaceMap;
uniform float lightTime;
out vec4 color;
float lob(vec3 r,vec3 l,float k){return pow(max(0.,dot(r,normalize(l))),k);}
vec3 studio(vec3 r){
    vec3 c=vec3(.13,.15,.17)+vec3(.20,.20,.19)*smoothstep(-.5,.8,r.y);
    c+=vec3(1.2,1.15,1.01)*exp(-pow((r.x+.12+sin(lightTime*.65)*.14)*5.5,2.))*(.28+.72*smoothstep(-.5,.5,r.z));
    c+=vec3(.7,.79,.76)*exp(-pow((r.y-.50)*12.,2.));
    c+=vec3(1.12,.64,.29)*lob(r,vec3(-.72,.29,.38),14.);
    c+=vec3(.29,.43,.84)*lob(r,vec3(.52,-.71,.47),7.);
    c+=vec3(.55,.13,.10)*lob(r,vec3(-.8,-.4,-.3),9.);
    return c;
}
void main(){
    vec3 n=normalize(N),v=normalize(vec3(0,0,4.2)-P);
    if(dot(n,v)<0.)n=-n;
    vec3 r=reflect(-v,n),e=studio(r),c;
    float rim=pow(1.-max(0.,dot(n,v)),2.4);
    if(M==1){
        vec2 t=dialUV-.5;float a=atan(t.y,t.x),len=length(t);
        vec3 ink=texture(surfaceMap,dialUV).rgb;
        float machined=.5+.5*sin(len*3900.);
        float sweep=.5+.5*cos(a*2.+lightTime*.9);
        c=ink*(.77+.49*sweep)+vec3(.083,.092,.081)*pow(sweep,6.)+vec3(.018)*machined;
        c+=e*(.055+.12*rim);
    }else if(M==6){
        c=vec3(.55,.009,.045)+e*vec3(.43,.105,.08)+rim*.17;
    }else if(M==2){
        c=vec3(.025,.034,.043)+e*.13;
    }else if(M==4){
        c=vec3(.81,.72,.51)*(.69+.45*max(n.z,0.))+e*.19;
    }else if(M==5){
        c=vec3(.51,.50,.42)*.55+e*.77;
    }else{
        c=vec3(.09,.082,.072)+e*(M==3?vec3(.89,.87,.78):vec3(.95,.95,.91));
        c+=rim*.17;
    }
    color=vec4(clamp(c,0.,1.),1.);
}
