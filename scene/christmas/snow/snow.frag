#version 300 es
precision highp float;
precision highp int;
uniform int pass;
uniform sampler2D photo;
in vec2 uv;
in vec2 localCell;
in vec3 silver;
in float printed;
in float coverage;
in float emission;
in vec3 original;
out vec4 outColor;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  if(coverage<.001)discard;
  if(pass==3){
    outColor=vec4(silver,1.);
  }else if(pass==0){
    if(hash(floor(original.xy*610.)+floor(original.z*370.))>coverage)discard;
    float groove=max(0.,cos(original.x*302.+original.y*179.+.6*sin(original.y*38.)));
    vec3 color=silver*(.87+.13*groove)+vec3(.06,.082,.11)*pow(groove,16.);
    outColor=vec4(color,1.);
  }else if(pass==2){
    float edge=1.-smoothstep(.79,1.,length(localCell));
    if(edge*coverage<.015)discard;
    outColor=vec4(.12,.125,.22,edge*coverage);
  }else{
    float facet=1.-.26*step(localCell.x+.60*localCell.y,-.16);
    vec3 color=mix(silver*facet+emission,texture(photo,uv).rgb,printed);
    outColor=vec4(color,coverage);
  }
}
