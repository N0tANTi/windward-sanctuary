#version 330
in vec2 point,centre,drift,spin;
in vec3 barycentric;
in float seed;
out vec2 sourceUV;
out vec3 bary;
out float light,back,opening;
uniform float elapsed;
void main(){
    vec2 aspect=vec2(1.7777778,1.);
    vec2 fromHit=(centre-vec2(.46,.48))*aspect;
    float age=max(0.,elapsed-.18*length(fromHit)-.13*seed);
    float kick=1.-exp(-age*2.45);
    vec2 local=(point-centre)*aspect;
    float ax=age*spin.x,az=age*spin.y;
    float tilt=cos(ax);
    vec2 rotated=vec2(local.x*tilt,local.y)*max(.25,1.-.072*age);
    rotated=mat2(cos(az),sin(az),-sin(az),cos(az))*rotated;
    float z=1.-.18*kick*seed+.65*local.x*sin(ax);
    vec2 travel=drift*(.40*kick+.31*age)+vec2(0.,.047*age*age);
    vec2 pos=(centre*2.-1.)+2.*(rotated+travel)/aspect;
    gl_Position=vec4(pos/z,0.,1.);
    sourceUV=point;bary=barycentric;opening=kick;
    light=clamp(.64+.36*cos(ax)+.34*sin(ax+az)*kick,.24,1.30);
    back=smoothstep(-.18,.18,-tilt);
}
