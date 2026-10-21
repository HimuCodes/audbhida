// PCSS and the separated grade/composite pipeline follow Fara Yan's Garden.
// Leaf masks and scene parameters are credited in the verification note.
const preamble=`#version 300 es
precision highp float;
precision highp sampler2D;
`;
export const canopyVertex=preamble+`
layout(location=0) in vec3 position;
layout(location=1) in vec4 bend;
layout(location=2) in vec2 leafUV;
layout(location=3) in float mask;
uniform float time,wind,heightScale,canopyTop,shadowExtent;
uniform vec2 sunDirection;
out vec2 silhouetteUV;
flat out float silhouette;
void main(){
 vec3 p=position;
 float gust=sin(time*.65+p.z*.9+bend.y)+.3*sin(time*1.17+p.x*1.5+bend.y);
 p.x+=gust*.035*bend.x*wind;
 p.z+=cos(time*.57+p.x+bend.y)*.026*bend.x*wind;
 p.y+=sin(time*.82+bend.w)*bend.z*.009*wind;
 p.y*=heightScale;
 silhouetteUV=leafUV;silhouette=mask;
 gl_Position=vec4((p.xz-sunDirection*p.y)/shadowExtent,1.-2.*p.y/canopyTop,1.);
}`;
export const depthFragment=preamble+`void main(){}`;
export const canopyFragment=preamble+`
uniform sampler2D leafMask,compoundMask;
in vec2 silhouetteUV;
flat in float silhouette;
void main(){
 if(silhouette>.5){
  vec4 leaf=silhouette<1.5?texture(leafMask,silhouetteUV):texture(compoundMask,silhouetteUV);
  if(leaf.a*leaf.g<.035)discard;
 }
}`;
export const birdVertex=preamble+`
layout(location=0) in vec3 position;
layout(location=1) in float flex;
uniform vec3 origin;
uniform float heading,wingAngle,canopyTop,shadowExtent;
uniform vec2 sunDirection;
void main(){
 vec3 p=position;float flap=wingAngle*flex;
 p.y+=abs(p.z)*sin(flap);p.z*=cos(flap);
 float c=cos(heading),s=sin(heading);
 p.xz=vec2(p.x*c-p.z*s,p.x*s+p.z*c);p+=origin;
 gl_Position=vec4((p.xz-sunDirection*p.y)/shadowExtent,1.-2.*p.y/canopyTop,1.);
}`;
const camera=`
uniform vec3 cameraEye,cameraForward,cameraRight,cameraUp;
uniform float cameraTan;
uniform vec2 fieldSize;
vec3 receiverAt(vec2 screenUV){
 vec2 ndc=screenUV*2.-1.;
 vec3 ray=cameraForward+cameraRight*ndc.x*cameraTan*(fieldSize.x/fieldSize.y)+cameraUp*ndc.y*cameraTan;
 return cameraEye-ray*(cameraEye.y/ray.y);
}
vec2 project(vec3 p){
 vec3 relative=p-cameraEye;float distance=dot(relative,cameraForward);
 return vec2(dot(relative,cameraRight)/(distance*cameraTan*(fieldSize.x/fieldSize.y)),dot(relative,cameraUp)/(distance*cameraTan))*.5+.5;
}
`;
export const groundVertex=preamble+`
out vec2 uv;
void main(){
 vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 uv=p;gl_Position=vec4(p*2.-1.,0.,1.);
}`;
export const screenVertex=preamble+`
out vec2 uv;
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}
`;
export const grassVertex=preamble+camera+`
layout(location=0) in vec2 point;
layout(location=1) in vec4 blade;
layout(location=2) in vec4 style;
uniform float time,wind;
out vec3 world;
out vec2 uv;
out float ink;
void main(){
 float tip=point.y,sway=sin(time*.7+blade.x*2.+blade.y*1.7+blade.w)*.003*wind;
 world=receiverAt(vec2(blade.x,blade.y)/fieldSize+.5);
 world+=vec3(point.x*style.x+(style.y+sway)*tip,blade.z*tip,(style.z+sway*.6)*tip);
 uv=project(world);ink=style.w;gl_Position=vec4(uv*2.-1.,0.,1.);
}`;
function lighting(samples:number,blockers:number,ground=false){return `
uniform sampler2D shadowDepth;
uniform float shadowExtent,canopyTop,sunRadius,shadowSize;
uniform vec2 sunDirection;
in vec2 uv;
${ground?camera+'\n#define world receiverAt(uv)\n':'in vec3 world;'}
out vec4 color;
const vec3 LUMA=vec3(.2126,.7152,.0722);
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 disk(int i,int n,float angle){float a=float(i)*2.3999632297+angle;return vec2(cos(a),sin(a))*sqrt((float(i)+.5)/float(n));}
float depthAt(vec2 p){if(any(lessThan(p,vec2(0.)))||any(greaterThan(p,vec2(1.))))return 1.;return texture(shadowDepth,p).r;}
float sunlight(){
 vec2 shadowUV=(world.xz-sunDirection*world.y)/(2.*shadowExtent)+.5;
 float receiver=1.-world.y/canopyTop-.00006;
 if(sunRadius<.00001)return step(receiver,depthAt(shadowUV));
 float angle=hash(floor(uv*shadowSize))*6.28318530718;
 float search=sunRadius*(canopyTop-world.y)/(2.*shadowExtent),sum=0.,count=0.;
 for(int i=0;i<${blockers};i++){
  float depth=depthAt(shadowUV+disk(i,${blockers},angle)*search);
  if(depth<receiver){sum+=depth;count+=1.;}
 }
 if(count<.5)return 1.;
 float blockerY=(1.-sum/count)*canopyTop;
 float radius=max(.65/shadowSize,sunRadius*max(0.,blockerY-world.y)/(2.*shadowExtent));
 float visible=0.;
 for(int i=0;i<${samples};i++)visible+=step(receiver,depthAt(shadowUV+disk(i,${samples},angle)*radius));
 return visible/float(${samples});
}
// Linear receiver radiance; colour grading and paper are subsequent passes.
vec3 litGrass(float visibility){
 float diffuse=inversesqrt(1.+dot(sunDirection,sunDirection));
 return vec3(.011,.19,.002)+vec3(.47,.79,.22)*visibility*diffuse;
}
`;}
export const groundFragment=(samples:number,blockers:number)=>preamble+lighting(samples,blockers,true)+`
uniform float inspectLight;
void main(){float visible=sunlight();color=vec4(inspectLight>.5?vec3(visible):litGrass(visible),1.);}
`;
export const grassFragment=(samples:number,blockers:number)=>preamble+lighting(samples,blockers)+`
in float ink;
void main(){color=vec4(litGrass(sunlight())*.78,ink);}
`;
export const blurFragment=preamble+`
uniform sampler2D source;
uniform vec2 stepUV;
in vec2 uv;
out vec4 color;
void main(){
 vec3 c=texture(source,uv).rgb*.227027;
 c+=(texture(source,uv+stepUV*1.384615).rgb+texture(source,uv-stepUV*1.384615).rgb)*.316216;
 c+=(texture(source,uv+stepUV*3.230769).rgb+texture(source,uv-stepUV*3.230769).rgb)*.070270;
 color=vec4(c,1.);
}`;
export const compositeFragment=preamble+`
uniform sampler2D lightField,blurredLight,pencil;
uniform float inspectMaterial;
in vec2 uv;
out vec4 color;
const vec3 LUMA=vec3(.2126,.7152,.0722);
vec3 toLab(vec3 c){
 vec3 lms=pow(max(mat3(.4122214708,.2119034982,.0883024619,.5363325363,.6806995451,.2817188376,.0514459929,.1073969566,.6299787005)*c,vec3(0.)),vec3(1./3.));
 return mat3(.2104542553,1.9779984951,.0259040371,.793617785,-2.428592205,.7827717662,-.0040720468,.4505937099,-.808675766)*lms;
}
vec3 fromLab(vec3 c){
 vec3 lms=mat3(1.,1.,1.,.3963377774,-.1055613458,-.0894841775,.2158037573,-.0638541728,-1.291485548)*c;lms=lms*lms*lms;
 return mat3(4.0767416621,-1.2684380046,-.0041960863,-3.3077115913,2.6097574011,-.7034186147,.2309699292,-.3413193965,1.707614701)*lms;
}
vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
float strength(float t){
 float segment=t*2.,f=segment-floor(min(segment,1.));
 vec4 p=segment<1.?vec4(.4,.4,.3,3.):vec4(.4,.3,3.,3.);
 return clamp(.5*(2.*p.y+(-p.x+p.z)*f+(2.*p.x-5.*p.y+4.*p.z-p.w)*f*f+(-p.x+3.*p.y-3.*p.z+p.w)*f*f*f),0.,1.);
}
vec3 grade(vec3 c){
 float lum=dot(c,LUMA),b=dot(texture(blurredLight,uv).rgb,LUMA);
 float t=smoothstep(0.,1.,b<.6?clamp(b/1.2,0.,.5):clamp(.5+(b-.6)/.8,.5,1.));
 // Garden's shadow/midtone/highlight tint stops, matched in OKLab.
 vec3 blue=vec3(.0202886,.0202886,.0953075),red=vec3(1.,.021219,.021219);
 blue*=lum/max(dot(blue,LUMA),.01);red*=lum/max(dot(red,LUMA),.01);
 vec3 tint=fromLab(mix(toLab(blue),toLab(red),min(t*2.,1.)));
 tint*=lum/max(dot(tint,LUMA),.001);
 return mix(c,tint,.2*(1.-abs(lum-b))*strength(t));
}
void main(){
 vec3 raw=texture(lightField,uv).rgb;
 vec3 lit=srgb(max(grade(raw),vec3(0.)));
 if(inspectMaterial>.5){color=vec4(inspectMaterial>1.5?lit:srgb(raw),1.);return;}
 vec3 drawing=texture(pencil,vec2(uv.x,1.-uv.y)).rgb;
 vec3 paper=vec3(.97255,.96863,.96078);
 vec3 result=min(1.-(1.-lit)*(1.-drawing),paper);
 float luminance=dot(result,LUMA);
 result=mix(vec3(luminance),result,.8);
 color=vec4(min(result,paper),1.);
}`;
