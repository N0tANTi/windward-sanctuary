#version 300 es
precision highp float;
uniform sampler2D tex;
uniform float frame, focus, edge, rough;
out vec4 outColor;
float grain(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
    a+=dot(a,a.yzx+19.19);
    return fract((a.x+a.y)*a.z);
}
void main(){
    vec2 dim=vec2(textureSize(tex,0)), uv=gl_FragCoord.xy/dim;
    uv.y=1.-uv.y;
    vec2 px=1./dim;
    vec3 c=texture(tex,uv).rgb;
    vec2 off=vec2(.40,-.16)/vec2(640.,480.);
    c.r=mix(c.r,texture(tex,uv+off).r,.28);
    c.b=mix(c.b,texture(tex,uv-off).b,.27);
    c+=max(textureLod(tex,uv,2.6).rgb-c,0.)*vec3(.067,.045,.032);
    float stock=grain(floor(uv*vec2(1019.,759.)))-.5;
    float moving=grain(gl_FragCoord.xy+mod(frame,37.)*vec2(17.,31.))-.5;
    c+=(stock*.025+moving*.020)*(1.+.23*c);
    c*=1.-.052*smoothstep(.26,.79,length(uv-vec2(.51,.46)));
    outColor=vec4(c,1.);
}
