// PCSS: blocker search -> geometric penumbra estimate -> disk PCF.
// References: NVIDIA's PCSS whitepaper and Drei's SoftShadows implementation.
// These shaders operate on this renderer's floating-point light-space depth.
const preamble = `#version 300 es
precision highp float;
precision highp sampler2D;
`;

export const canopyVertex = preamble + `
layout(location=0) in vec3 position;
layout(location=1) in vec4 bend;
uniform float time, wind, heightScale, canopyTop, shadowExtent;
uniform vec2 sunDirection;
void main(){
 vec3 p=position;
 float gust=sin(time*.78+p.z*1.6+bend.y)+.32*sin(time*1.43+p.x*2.3+bend.y);
 p.x+=gust*.057*bend.x*wind;
 p.z+=cos(time*.61+p.x*1.3+bend.y)*.039*bend.x*wind;
 p.y+=sin(time*.87+bend.w)*bend.z*.025*wind;
 p.x+=cos(time*1.19+bend.w)*bend.z*.012*wind;
 p.y*=heightScale;
 vec2 projected=p.xz-sunDirection*p.y;
 gl_Position=vec4(projected/shadowExtent,1.-2.*p.y/canopyTop,1.);
}`;

export const depthFragment = preamble + `void main(){}`;

export const birdVertex = preamble + `
layout(location=0) in vec3 position;
layout(location=1) in float flex;
uniform vec3 origin;
uniform float heading,wingAngle,canopyTop,shadowExtent;
uniform vec2 sunDirection;
void main(){
 vec3 p=position;
 float flap=wingAngle*flex;
 p.y+=abs(p.z)*sin(flap);p.z*=cos(flap);
 float c=cos(heading),s=sin(heading);
 p.xz=vec2(p.x*c-p.z*s,p.x*s+p.z*c);p+=origin;
 gl_Position=vec4((p.xz-sunDirection*p.y)/shadowExtent,1.-2.*p.y/canopyTop,1.);
}`;

export const groundVertex = preamble + `
out vec3 world;
out vec2 uv;
uniform vec2 fieldSize;
void main(){
 vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 uv=p;world=vec3((p.x-.5)*fieldSize.x,0.,(p.y-.5)*fieldSize.y);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;

export const grassVertex = preamble + `
layout(location=0) in vec2 point;
layout(location=1) in vec4 blade;
layout(location=2) in vec4 style;
uniform float time,wind;
uniform vec2 fieldSize;
out vec3 world;
out vec2 uv;
out float ink;
void main(){
 float tip=point.y;
 float sway=sin(time*.8+blade.x*2.+blade.y*1.7+blade.w)*.004*wind;
 world=vec3(blade.x+point.x*style.x+(style.y+sway)*tip,blade.z*tip,
   blade.y+(style.z+sway*.6)*tip);
 uv=world.xz/fieldSize+.5;ink=style.w;
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`;

function lighting(samples: number, blockers: number) { return `
uniform sampler2D shadowDepth,pencil;
uniform float shadowExtent,canopyTop,sunRadius,shadowSize;
uniform vec2 sunDirection;
in vec3 world;
in vec2 uv;
out vec4 color;
const float TAU=6.28318530718;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 disk(int i,int n,float angle){
 float a=float(i)*2.3999632297+angle;
 return vec2(cos(a),sin(a))*sqrt((float(i)+.5)/float(n));
}
float depthAt(vec2 p){
 if(any(lessThan(p,vec2(0.)))||any(greaterThan(p,vec2(1.))))return 1.;
 return texture(shadowDepth,p).r;
}
float sunlight(){
 vec2 shadowUV=(world.xz-sunDirection*world.y)/(2.*shadowExtent)+.5;
 float receiver=1.-world.y/canopyTop-.00022;
 if(sunRadius<.00001)return step(receiver,depthAt(shadowUV));
 float angle=hash(floor(uv*shadowSize))*TAU;
 float search=sunRadius*(canopyTop-world.y)/(2.*shadowExtent);
 float sum=0.,count=0.;
 for(int i=0;i<${blockers};i++){
   float depth=depthAt(shadowUV+disk(i,${blockers},angle)*search);
   if(depth<receiver){sum+=depth;count+=1.;}
 }
 if(count<.5)return 1.;
 float blockerY=(1.-sum/count)*canopyTop;
 // Parallel sunlight: the projected disk grows with leaf/receiver separation.
 float radius=max(.65/shadowSize,sunRadius*max(0.,blockerY-world.y)/(2.*shadowExtent));
 float visible=0.;
 for(int i=0;i<${samples};i++){
   visible+=step(receiver,depthAt(shadowUV+disk(i,${samples},angle)*radius));
 }
 return visible/float(${samples});
}
vec3 litGrass(float visibility){
 float diffuse=inversesqrt(1.+dot(sunDirection,sunDirection));
 vec3 albedo=vec3(.42,.64,.21);
 // Cooler ambient shade, with a warmer, stronger direct sun through leaf gaps.
 vec3 irradiance=vec3(.045,.155,.085)+vec3(1.36,1.04,.93)*visibility*diffuse;
 return sqrt(albedo*irradiance*1.2);
}
vec3 printColor(vec3 material){
 vec3 drawing=texture(pencil,vec2(uv.x,1.-uv.y)).rgb;
 vec3 screened=1.-(1.-material)*(1.-drawing);
 return min(screened,vec3(.97255,.96863,.96078));
}
`; }

export const groundFragment = (samples: number, blockers: number) => preamble + lighting(samples,blockers) + `
uniform float inspectLight;
void main(){
 float visibility=sunlight();
 if(inspectLight>.5){color=vec4(vec3(visibility),1.);return;}
 vec3 result=printColor(litGrass(visibility));
 color=vec4(result,1.);
}`;

export const grassFragment = (samples: number, blockers: number) => preamble + lighting(samples,blockers) + `
in float ink;
void main(){
 vec3 paper=texture(pencil,vec2(uv.x,1.-uv.y)).rgb;
 if(min(paper.r,min(paper.g,paper.b))>.9)discard;
 vec3 result=printColor(litGrass(sunlight())*.73);
 color=vec4(result,ink);
}`;
