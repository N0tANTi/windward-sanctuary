#version 330
uniform int kind,passNo;
uniform float exposure,releaseFraction;
out vec3 ink;
out float energy;
const float TAU=6.2831853;
uint mixBits(uint v){v^=v>>16u;v*=0x7feb352du;v^=v>>15u;v*=0x846ca68bu;return v^(v>>16u);}
float dice(uint n){return float(mixBits(n)>>8u)/16777216.;}
mat2 roll(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
    uint id=uint(gl_VertexID);
    float a=dice(id),b=dice(id+3917u),c=dice(id+131u);
    float t=exposure,k=float(passNo);
    vec2 xy;
    float spot;
    if(kind==2){
        // The same projected sheet has dense caustics at folds and open weave
        // elsewhere. All points move with their own place on the material.
        int row=gl_VertexID/768, col=gl_VertexID%768;
        float u=(float(col)+a*.73)/768.*2.-1.;
        float v=(float(row)+b*.55)/176.*2.-1.;
        float s=2.65*u+1.8*v+.43*t;
        float x=1.34*u+.26*sin(2.1*v+.74*t+u*1.8)+.11*cos(4.3*v-u);
        float y=.37*sin(s)+.26*v*cos(2.8*u+.25*t)+.20*u-.07*cos(5.3*u+v);
        float z=.61*cos(s)+.47*v;
        xy=roll(-.27+.12*k)*vec2(x,y+z*.15)/(1.+.13*z);
        xy+=vec2(-.015,.06);
        float border=pow(abs(v),12.);
        float rib=mod(float(row),8.)<1.?1.:.14;
        ink=mix(vec3(.025,.095,.57),vec3(.10,.69,.96),smoothstep(-.7,.8,v+.36*sin(s)));
        ink+=vec3(.45,.43,.32)*border;
        energy=(.079+.18*rib+.29*border)*(.52+.86*b);
        if(mod(float(col),37.)<1. && rib>.5)energy*=2.6;
        spot=1.32+.9*a+.48*max(z,0.);
        if(releaseFraction<1.){
            // An exposure starts pinned to the cells of the earlier matrix.
            // Each contact opens at a slightly different phase along the sheet.
            vec2 lattice=vec2(18.,13.);
            vec2 id2=floor((vec2(u,v)*.5+.5)*lattice);
            float unlock=smoothstep(.12*id2.x/18.,.76+.22*id2.y/13.,releaseFraction);
            float theta=TAU*a,r=.036*sqrt(b);
            vec2 source=(id2+.5)/lattice*2.-1.;
            source.y*=.75;
            source+=r*vec2(cos(theta),sin(theta));
            vec2 drift=vec2(.12*cos(v*3.+a*.4),.16*sin(u*4.+b*.3));
            xy=mix(source,xy,unlock)+drift*4.*unlock*(1.-unlock);
            float hot=step(.59,sin(id2.x*.83+sin(id2.y*.7)*2.2));
            ink=mix(mix(vec3(.53,.022,.13),vec3(.93,.79,.63),hot),ink,unlock);
            energy=mix(.11+.12*hot,energy,unlock);
        }
    }else if(kind==4){
        // Long-exposure harmonic traces. Each winding records a slightly
        // different oscillator phase and a different part of the flyback.
        int winding=gl_VertexID/1536;
        float u=float(gl_VertexID%1536)/1536.;
        float v=float(winding)/65.;
        float ang=u*TAU+.19*t;
        float x=.72*cos(ang)+.21*cos(3.*ang+1.4*v+.29*t);
        float y=.39*sin(2.*ang+1.95*v+.32*t)+.20*sin(ang-.23*t);
        xy=roll(-.18+.21*k)*vec2(x,y);
        xy.x*=.87+.12*cos(v*3.6);
        xy.y+=.18*(v-.5);
        float sweep=exp(-fract(1.-u+.21*t+.09*v)*5.3);
        float strand=(winding%9==0)?1.:.20;
        ink=mix(vec3(.29,.42,.095),vec3(.95,.71,.24),smoothstep(.08,.85,v));
        energy=(.12+.95*sweep)*(.24+.8*strand)*(.68+.3*a);
        spot=1.45+.75*sweep;
    }else{
        // A sand-like negative made by advecting irregular point populations.
        float u=(a*2.-1.)*1.60, v=b*2.-1.;
        float tail=pow(abs(v),2.35)*sign(v);
        float twist=2.35*u+.47*t+tail*1.9;
        float x=u+.18*sin(twist*1.3)+.09*cos(v*6.-t*.25);
        float y=.21*sin(twist)+(.16+.32*pow(abs(u),1.4))*tail;
        y+=.063*sin(v*17.+u*3.)*sin(u*3.1-t*.6)+.014*(c-.5);
        xy=roll(.42-.16*k)*vec2(x,y);
        float dust=pow(c,9.);
        ink=mix(vec3(.22,.27,.29),vec3(.99,.81,.58),a*.68+dust*.26);
        energy=(.038+.60*dust)*(.25+.85*pow(abs(sin(twist*2.)),.8));
        spot=1.04+1.68*pow(c,13.);
    }
    gl_Position=vec4(xy.x,xy.y*1.33333,0.,1.);
    gl_PointSize=spot;
}
