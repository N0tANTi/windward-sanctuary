#version 330
in vec2 uv;
out vec4 pixel;
uniform sampler2D src,stock;
uniform float soft,idx,cover,zoom;
void main(){
    vec2 p=uv-.5;
    vec3 g=texture(stock,uv+mod(floor(idx/2.),13.)*vec2(.37,.57)).rgb-.5;
    vec3 h=texture(stock,p*1.65/zoom).rgb-.5;
    vec2 q=uv+(.00065+.0005*zoom)*h.xy;
    float blur=soft+max(0.,length(p)-.27)*.0011*zoom;
    vec3 c=texture(src,q).rgb*.20;
    for(int i=0;i<8;i++){
        float a=float(i)*2.39996;
        c+=.10*texture(src,q+sqrt(float(i)+1.)*.43*blur*vec2(cos(a),sin(a))).rgb;
    }
    float thread=sin(uv.x*3597.+h.g)*.025+sin(uv.y*3011.+h.r)*.023;
    float grain=.14*g.r+.065*h.r+.026*h.g+.034*h.b;
    c+=grain*(.75+.7*(1.-c))+thread*cover;
    c*=1.-.077*dot(p,p);
    pixel=vec4(c,1.);
}
