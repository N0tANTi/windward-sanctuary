#version 330
in vec2 uv;
out vec4 pixel;
uniform sampler2D src,stock;
uniform float zoom,idx,soft,cover;
uniform int style,plateId;
uniform vec2 origin;
uniform float roll;
void main(){
    // Displacement, colour misregistration and fibre peaks in the page coordinates.
    vec2 p=uv-.5;
    vec2 world=origin*.001+mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*p/zoom;
    vec3 fine=texture(stock,world*1.43+.22).rgb-.5;
    vec3 broad=texture(stock,world*.93+float(plateId)*.139).rgb-.5;
    vec3 film=texture(stock,uv+.159*mod(floor(idx*.5),17.)).rgb-.5;
    bool type=idx>=384. && idx<486.;
    bool light=(style==0||style==1||style==5||style==7||style==8||style==16);
    float drag=type?.4:1.;
    vec2 q=uv+drag*min(3.,zoom)*(.00135*fine.gr+.0019*broad.bg);
    float radius=soft+.00048*min(zoom,3.)+.00054*dot(p,p);
    vec3 c=texture(src,q).rgb*.2;
    for(int i=0;i<10;i++){
        float a=float(i)*2.4;
        c+=texture(src,q+vec2(cos(a),sin(a))*sqrt(float(i)+.7)*radius*.42).rgb*.08;
    }
    c.r=mix(c.r,texture(src,q+vec2(.00042,-.00031)*min(zoom,2.)).r,.14);
    float k=dot(c,vec3(.27,.61,.12));
    if(light){
        vec3 ivory=vec3(.903,.845,.76)+vec3(.020,.028,.042)*sin(float(plateId)*2.81);
        if(idx<36.||idx>=486.)ivory=vec3(.918,.847,.751);
        if(plateId==84)ivory=vec3(.847,.751,.577);
        if(plateId==330)ivory=vec3(.931,.878,.818);
        vec3 soot=vec3(.085,.078,.061);
        c=mix(soot,ivory,mix(vec3(k),c,.86)/vec3(.945,.898,.817));
        c+=vec3(.022,.032,.043)*broad.b;
    }
    // Two cyanotype exposures and a single-colour engraving.
    if(style==20)c=mix(vec3(.87,.917,.896),vec3(.075,.269,.46),smoothstep(.16,.89,k));
    if(style==21)c=mix(vec3(.198,.114,.051),vec3(.912,.855,.743),k/.89);
    if(style==22)c=mix(vec3(.84,.61,.32),vec3(.09,.078,.079),smoothstep(.23,.86,k));
    float linen=.011*(sin(world.x*2750.+fine.r)+cos(world.y*3267.+broad.r));
    float specks=max(0.,fine.r+broad.g-.56);
    float grain=.052*fine.r+.036*broad.g+.026*broad.b+.049*film.r;
    c+=drag*(grain+specks*1.3)+cover*(linen+.032*broad.b);
    c*=1.-.047*dot(p,p);
    pixel=vec4(c,1.);
}
