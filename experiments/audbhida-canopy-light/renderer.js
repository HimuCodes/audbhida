/* Shared attached motion and isolated optics on the authored canopy renderer. */
import { createPoseState, updatePose } from './motion.js';
import { createSolarShaders, createSolarTargetLayout, SOLAR_UV, SOLAR_RADIUS } from './solar.js';
const P = `#version 300 es
precision highp float;
precision highp sampler2D;
`;
const SKY_COLOR = `
vec3 canopySkyColor(vec2 uv,vec2 sunDirection){
 vec3 c=mix(vec3(.07,.30,.51),vec3(.095,.41,.68),smoothstep(0.,1.,uv.y));
 float sunLength=length(sunDirection);vec2 sunUnit=sunLength<.0001?normalize(vec2(.35,.45)):sunDirection/sunLength;
 vec2 lightUV=vec2(.5+.47*sunUnit.x,.56+.37*sunUnit.y);vec2 delta=(uv-lightUV)*vec2(1.,.82);
 float airlight=exp(-dot(delta,delta)*6.8);return mix(c,vec3(.31,.55,.70),airlight*.13);
}`;
const DEFORM = `
uniform float uTime,uWind;
uniform sampler2D motionPoses;uniform float motionOn;
layout(location=6)in float motionNode;
vec4 nodePose(){int id=int(motionNode+.5);return texelFetch(motionPoses,ivec2(id%256,id/256),0);}
vec3 posePosition(vec3 p){
 if(uWind<=0.||motionOn<.5)return p;
 vec4 q=nodePose();return vec3(q.x*p.x-q.y*p.y+q.z,q.y*p.x+q.x*p.y+q.w,p.z);
}
vec3 poseNormal(vec3 n){
 if(uWind<=0.||motionOn<.5)return n;
 vec4 q=nodePose();return vec3(q.x*n.x-q.y*n.y,q.y*n.x+q.x*n.y,n.z);
}`;
const SHADOW_VS=P+`
layout(location=0)in vec3 pos;layout(location=3)in vec4 bend;
uniform vec2 sunDirection,shadowExtent;uniform float canopyTop;
${DEFORM}
void main(){vec3 p=posePosition(pos);gl_Position=vec4((p.xy-sunDirection*p.z)/shadowExtent,1.-2.*p.z/canopyTop,1.);}`;
const DEPTH_FS=P+`void main(){}`;
const LEAF_THICKNESS=`
float leafThickness(vec2 uv,vec3 normal,vec3 lightDir){
 float halfWidth=.245*pow(max(sin(3.14159265*uv.x),0.),.8)+.01;
 float edgeRatio=abs(uv.y-.5)/halfWidth;
 float body=mix(.23,.57,1.-smoothstep(.55,1.,edgeRatio));
 float center=exp(-pow((uv.y-.5)/.020,2.))*smoothstep(.06,.27,uv.x);
 float sideV=exp(-pow((edgeRatio-(.28+.60*uv.x))/.075,2.))*smoothstep(.2,.5,uv.x)*(1.-smoothstep(.82,1.,uv.x));
 float base=1.2*(1.-smoothstep(.07,.3,uv.x));
 vec3 n=normalize(normal),l=normalize(lightDir);vec3 facing=dot(n,l)<0.?-n:n;
 vec3 insideRay=refract(-l,facing,1./1.4);
 float path=1./max(abs(dot(normalize(insideRay),facing)),.25);
 return (body+center*.78+sideV*.16+base)*path*thicknessScale;
}`;
const OPTICAL_FS=P+`
in vec3 world,normalV;in vec2 uvV;out vec4 outColor;
uniform vec2 sunDirection;uniform float thicknessScale,canopyTop;
${LEAF_THICKNESS}
void main(){float tau=leafThickness(uvV,normalV,vec3(sunDirection,1.));float band=-1.;
 if(world.z>=canopyTop*.21&&world.z<canopyTop*.33)band=0.;else if(world.z>=canopyTop*.33&&world.z<canopyTop*.50)band=1.;else if(world.z>=canopyTop*.50&&world.z<canopyTop*.68)band=2.;else if(world.z>=canopyTop*.68&&world.z<canopyTop)band=3.;
 outColor=vec4(0.);if(band<-.5)discard;if(band<.5)outColor.r=tau/8.;else if(band<1.5)outColor.g=tau/8.;else if(band<2.5)outColor.b=tau/8.;else outColor.a=tau/8.;}`;
const CANOPY_VS=P+`
layout(location=0)in vec3 pos;layout(location=1)in vec3 normal;layout(location=2)in vec2 uv;
layout(location=3)in vec4 bend;layout(location=4)in vec3 color;layout(location=5)in float kind;
uniform float cameraHalfHeight,canopyTop;
${DEFORM}
out vec3 world,normalV,colorV;out vec2 uvV;flat out float kindV;
void main(){vec3 p=posePosition(pos);world=p;normalV=normalize(poseNormal(normal));uvV=uv;colorV=color;kindV=kind;gl_Position=vec4(p.x,p.y/cameraHalfHeight,p.z/canopyTop*2.-1.,1.);}`;
const LEAF_VS=P+`
layout(location=0)in vec4 rootAngle;
layout(location=1)in vec4 sizeTiltFoldPhase;
layout(location=2)in vec4 colorWeight;
layout(location=3)in vec2 widthShape;
uniform float shadowPass,canopyTop,imageWidth,cameraHalfHeight;
uniform vec2 sunDirection,shadowExtent;
${DEFORM}
out vec3 world,normalV,colorV;out vec2 uvV;flat out float kindV;
vec2 bladePoint(int i,float variant){
 float u,side;
 if(i<=8){u=float(i)/8.;side=1.;}
 else{u=float(16-i)/8.;side=-1.;}
 float profile=pow(max(sin(3.14159265*u),0.),mix(.72,1.02,clamp(variant,0.,1.)));
 float asymmetry=(variant-.5)*.22;
 float halfWidth=side>0.? .27*(1.+asymmetry):.25*(1.-asymmetry);
 return vec2(u,side*halfWidth*profile);
}
void main(){
 int triangle=gl_VertexID/3,corner=gl_VertexID%3;
 vec2 leaf=corner==0?vec2(.48,0.):bladePoint((triangle+corner-1)%16,widthShape.y);
 float u=leaf.x,v=leaf.y;
 float angle=rootAngle.w,size=sizeTiltFoldPhase.x*2./imageWidth,tilt=sizeTiltFoldPhase.y,fold=sizeTiltFoldPhase.z,phase=sizeTiltFoldPhase.w;
 if(uWind>0.&&motionOn>.5)tilt+=sin(uTime*1.2+phase)*.16*uWind;
 float widthScale=max(.28,widthShape.x),cs=cos(angle),sn=sin(angle),ct=cos(tilt),st=sin(tilt);
 vec3 along=vec3(cs,-sn,0.),across=vec3(-sn,-cs,0.);
 float arch=.025*sin(3.14159265*u)*(1.-v*v)+fold*sin(3.14159265*u)*(1.-.24*v*v);
 float archU=3.14159265*cos(3.14159265*u)*( .025*(1.-v*v)+fold*(1.-.24*v*v));
 float archV=sin(3.14159265*u)*(-.05*v-.48*fold*v);
 if(uWind>0.&&motionOn>.5){float flutter=sin(uTime*1.7+phase)*uWind*.045*colorWeight.w;arch+=flutter*u*u;archU+=2.*flutter*u;}
 vec3 p=rootAngle.xyz+along*(u*size)+across*(v*size*widthScale*ct)+vec3(0.,0.,v*size*widthScale*st+size*arch);
 vec3 tangentU=along*size+vec3(0.,0.,size*archU);
 vec3 tangentV=across*(size*widthScale*ct)+vec3(0.,0.,size*widthScale*st+size*archV);
 vec3 n=normalize(cross(tangentU,tangentV));
 p=posePosition(p);world=p;normalV=normalize(poseNormal(n));
 uvV=vec2(u,v+.5);colorV=colorWeight.rgb;kindV=1.;
 if(shadowPass>.5)gl_Position=vec4((p.xy-sunDirection*p.z)/shadowExtent,1.-2.*p.z/canopyTop,1.);
 else gl_Position=vec4(p.x,p.y/cameraHalfHeight,p.z/canopyTop*2.-1.,1.);
}`;
const CANOPY_FS=P+`
uniform sampler2D shadowDepth,opaqueDepth,opticalDepth;uniform vec2 sunDirection,shadowExtent;
uniform float canopyTop,cameraHalfHeight,sunRadius,shadowSize,shadows,inspectLight,transmissionOn,thicknessScale,inspectTransmission,inspectCoverage,transportSize,lightingOn;
in vec3 world,normalV,colorV;in vec2 uvV;flat in float kindV;out vec4 outColor;
${SKY_COLOR}
${LEAF_THICKNESS}
vec2 disk(int i,int n,float a){float t=float(i)*2.39996323+a;return vec2(cos(t),sin(t))*sqrt((float(i)+.5)/float(n));}
float depthAt(vec2 uv){if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return 1.;return texture(shadowDepth,uv).r;}
float visibility(){
 vec2 uv=(world.xy-sunDirection*world.z)/(2.*shadowExtent)+.5;float receiver=1.-world.z/canopyTop-.00029;
 if(shadows<.5)return 1.;
 if(sunRadius<.00001)return step(receiver,depthAt(uv));
 float angle=0.;
 vec2 search=sunRadius*max(0.,canopyTop-world.z)/(2.*shadowExtent);
 float sum=0.,count=0.;
 for(int i=0;i<16;i++){float d=depthAt(uv+disk(i,16,angle)*search);if(d<receiver){sum+=d;count+=1.;}}
 if(count<.5)return 1.;
 float blockerZ=(1.-sum/count)*canopyTop;
 vec2 r=max(vec2(.65/shadowSize),sunRadius*max(0.,blockerZ-world.z)/(2.*shadowExtent));
 float v=0.;for(int j=0;j<24;j++)v+=step(receiver,depthAt(uv+disk(j,24,angle)*r));return v/24.;
}
float opaqueDepthAt(vec2 uv){if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return 1.;return texture(opaqueDepth,uv).r;}
float opaqueVisibility(){
 vec2 uv=(world.xy-sunDirection*world.z)/(2.*shadowExtent)+.5;float receiver=1.-world.z/canopyTop-.00035;
 if(shadows<.5)return 1.;vec2 search=max(vec2(.75/transportSize),sunRadius*max(0.,canopyTop-world.z)/(2.*shadowExtent));
 float blockers=0.,sumDepth=0.;for(int i=0;i<8;i++){float d=opaqueDepthAt(uv+disk(i,8,0.)*search);if(d<receiver){blockers+=1.;sumDepth+=d;}}
 if(blockers<.5)return 1.;float blockerZ=(1.-sumDepth/blockers)*canopyTop;
 vec2 radius=max(vec2(.75/transportSize),sunRadius*max(0.,blockerZ-world.z)/(2.*shadowExtent));
 float v=0.;for(int i=0;i<12;i++)v+=step(receiver,opaqueDepthAt(uv+disk(i,12,0.)*radius));return v/12.;
}
float aboveBand(float z,float lo,float hi){return clamp((hi-max(z,lo))/(hi-lo),0.,1.);}
float pigmentWarmth(vec3 pigment){return smoothstep(.12,.24,pigment.r-pigment.g*.90);}
vec3 transmission(){
 vec2 uv=(world.xy-sunDirection*world.z)/(2.*shadowExtent)+.5;vec4 rawBands=vec4(0.);if(all(greaterThanEqual(uv,vec2(0.)))&&all(lessThanEqual(uv,vec2(1.))))rawBands=texture(opticalDepth,uv)*8.;
 vec4 weights=vec4(aboveBand(world.z,canopyTop*.21,canopyTop*.33),aboveBand(world.z,canopyTop*.33,canopyTop*.50),aboveBand(world.z,canopyTop*.50,canopyTop*.68),aboveBand(world.z,canopyTop*.68,canopyTop));
 vec4 currentBand=vec4(0.);if(world.z>=canopyTop*.21&&world.z<canopyTop*.33)currentBand.r=1.;else if(world.z>=canopyTop*.33&&world.z<canopyTop*.50)currentBand.g=1.;else if(world.z>=canopyTop*.50&&world.z<canopyTop*.68)currentBand.b=1.;else if(world.z>=canopyTop*.68&&world.z<canopyTop)currentBand.a=1.;
 float own=leafThickness(uvV,normalV,vec3(sunDirection,1.));float tauAbove=max(0.,dot(rawBands,weights)-own*dot(currentBand,weights));
 vec3 coeff=vec3(1.2,.5,2.3);vec3 layers=exp(-tauAbove*coeff);
 float warmth=pigmentWarmth(colorV);
 float blush=warmth*smoothstep(.22,.26,colorV.b)*(1.-smoothstep(.29,.34,colorV.g));
 float gold=warmth*smoothstep(.28,.34,colorV.g)*(1.-blush);
 vec3 ownCoeff=mix(coeff,vec3(.45,1.1,1.9),warmth);
 ownCoeff=mix(ownCoeff,vec3(.45,.8,.95),blush);
 ownCoeff=mix(ownCoeff,vec3(.55,.65,1.9),gold);
 vec3 ownT=exp(-own*ownCoeff);
 vec3 n=normalize(normalV),l=normalize(vec3(sunDirection,1.)),facing=dot(n,l)<0.?-n:n;vec3 ray=normalize(refract(-l,facing,1./1.4));
 float lobe=mix(.65,1.1,pow(max(dot(ray,vec3(0.,0.,-1.)),0.),1.7));
 return layers*ownT*lobe*opaqueVisibility();
}
void main(){
 if(inspectCoverage>.5){outColor=vec4(0.,0.,0.,1.);return;}
 float vis=visibility();if(inspectLight>.5){outColor=vec4(vec3(vis),1.);return;}
 if(inspectTransmission>.5){if(kindV<.5){outColor=vec4(0.,0.,0.,1.);return;}vec3 tr=transmission();outColor=vec4(vec3(dot(tr,vec3(.2126,.7152,.0722))),1.);return;}
 vec3 n=normalize(normalV),lightDir=normalize(vec3(sunDirection,1.));
 float rawFace=dot(n,lightDir),face=kindV>.5?abs(rawFace):max(0.,rawFace);
 float woodRim=pow(1.-abs(rawFace),2.);
 float diffuse=kindV>.5?.055+face*.055:(kindV< -1.5?.23+face*.10+woodRim*.06:(kindV<-.5?.18+face*.10+woodRim*.07:.14+face*.10+woodRim*.08));
 float sunLength=length(sunDirection);vec2 sunUnit=sunLength<.0001?normalize(vec2(.35,.45)):sunDirection/sunLength;
 vec2 lightCenter=vec2(sunUnit.x*.94,cameraHalfHeight*(.12+.75*sunUnit.y));
 vec2 lightDelta=(world.xy-lightCenter)*vec2(1.12,1.25);
 float sunField=exp(-dot(lightDelta,lightDelta)*2.4);
 vec3 shade=vec3(.43,.53,.61),warm=vec3(1.12,1.13,.88);
 vec3 tint=mix(shade,warm,smoothstep(.25,.9,vis*(.35+.65*face+.14*sunField)));
 vec3 albedo=max(colorV,vec3(0.));
 vec3 transmitted=vec3(0.);if(kindV>.5&&transmissionOn>.5)transmitted=transmission();
 float direct=kindV>.5?(transmissionOn>.5?vis*(max(rawFace,0.)*.82+.12+sunField*.10):vis*(.42+.52*face+sunField*.10)):vis*(face*.72+.28);
 if(kindV>.5){
  float u=uvV.x, lateral=(uvV.y-.5)/.27;
  float depth=clamp((world.z-1.5)/4.4,0.,1.);
  float nearLayer=1.-smoothstep(.12,.30,depth),farLayer=smoothstep(.35,.82,depth);
  float facetBoundary=-.08+.12*sin(3.14159265*u);
  float shadowPlane=1.-smoothstep(facetBoundary-.045,facetBoundary+.045,lateral);
  float lightPlane=smoothstep(.34,.54,lateral);
  float bladeEnd=smoothstep(.035,.18,u)*(1.-smoothstep(.84,.99,u));
  float warmth=pigmentWarmth(albedo);
  vec3 celShadow=albedo*mix(vec3(.76,.86,.69),vec3(.82,.78,.72),warmth);
  vec3 celLight=albedo*mix(vec3(1.055,1.075,.91),vec3(1.12,.99,.78),warmth);
  float underside=smoothstep(.02,.55,-rawFace);
  albedo=mix(albedo,celShadow,shadowPlane*(.16+nearLayer*.10-farLayer*.045+underside*.035)*bladeEnd);
  albedo=mix(albedo,celLight,lightPlane*(.12+nearLayer*.10-farLayer*.04)*bladeEnd);
  float mid=1.-smoothstep(.008,.028,abs(lateral-facetBoundary));
  albedo*=1.-mid*(.025+nearLayer*.025)*bladeEnd*(1.-farLayer*.72);
  albedo*=1.-nearLayer*.075;
  float luminance=dot(albedo,vec3(.2126,.7152,.0722));
  vec3 farMaterial=vec3(luminance*.90,luminance*1.00,luminance*1.14)+vec3(.014,.022,.036);
  albedo=mix(albedo,farMaterial,farLayer*.25);
 }else{
  float sweep=sin(uvV.y*54.+sin(uvV.x*12.)*1.7+sin(uvV.x*49.+uvV.y*7.)*.24);
  float ridge=smoothstep(.53,.92,sweep*.5+.5);
  float longGrain=sin(uvV.x*22.+sin(uvV.y*8.)*1.2);
  float grainScale=kindV< -1.5?.012:(kindV<-.5?.026:.045);
  float barkTone=.98+grainScale*ridge+.008*longGrain;
  albedo*=barkTone;
  albedo*=mix(vec3(.96,.91,.78),vec3(1.01,1.00,.88),.5+.5*sin(uvV.x*5.+uvV.y*3.));
  if(kindV< -1.5) albedo=mix(albedo,vec3(.23,.25,.145),.40);
  else if(kindV<-.5) albedo=mix(albedo,vec3(.205,.225,.13),.23);
 }
 vec3 reflected=albedo*(lightingOn>.5?tint*(diffuse+direct):vec3(1.));
 if(kindV>.5)reflected+=albedo*vec3(1.12,1.08,.76)*transmitted*.90*smoothstep(.05,.45,-rawFace);
 if(kindV< -1.5)reflected+=albedo*vec3(.075,.09,.055);
 else if(kindV<-.5)reflected+=albedo*vec3(.018,.022,.012);
 if(kindV<-.5){
  float distant=smoothstep(2.35,3.45,world.z);
  float fineBlend=mix(.85,.95,smoothstep(3.2,5.9,world.z));
  float secondaryBlend=mix(.60,.80,smoothstep(3.2,5.9,world.z));
  float skyBlend=distant*(kindV< -1.5?fineBlend:secondaryBlend);
  vec2 screenUV=vec2(world.x*.5+.5,world.y/(2.*cameraHalfHeight)+.5);
  reflected=mix(reflected,canopySkyColor(screenUV,sunDirection),skyBlend);
 }
 outColor=vec4(clamp(reflected,0.,1.),kindV>.5?1.:0.);
}`;
const FULL_VS=P+`out vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const EXTRACT_FS=P+`
uniform sampler2D scene;uniform vec2 sourceTexel;in vec2 uv;out vec4 color;
const vec3 L=vec3(.2126,.7152,.0722);
vec3 extractAt(vec2 p){vec4 s=texture(scene,p);float y=dot(s.rgb,L);return s.rgb*smoothstep(.75,1.,s.a)*smoothstep(.30,.50,y);}
void main(){vec2 d=sourceTexel*2.;vec3 c=(extractAt(uv+vec2(-d.x,-d.y))+extractAt(uv+vec2(d.x,-d.y))+extractAt(uv+vec2(-d.x,d.y))+extractAt(uv+d))*.25;color=vec4(c,1.);}`;
const BLUR_FS=P+`
uniform sampler2D source;uniform vec2 stepUV;in vec2 uv;out vec4 color;
void main(){vec4 c=texture(source,uv)*.227027;
 c+=(texture(source,uv+stepUV*1.384615)+texture(source,uv-stepUV*1.384615))*.316216;
 c+=(texture(source,uv+stepUV*3.230769)+texture(source,uv-stepUV*3.230769))*.070270;color=c;}`;
// Scene alpha is material metadata: wood=0, sky=.5, leaves=1. The finish pass
// uses >0 to let canopy glow spread onto sky; extraction accepts leaves only.
const SKY_FS=P+`${SKY_COLOR}
in vec2 uv;uniform float inspectLight,inspectTransmission,inspectCoverage;uniform vec2 sunDirection;out vec4 color;void main(){if(inspectCoverage>.5){color=vec4(1.);return;}vec3 c=canopySkyColor(uv,sunDirection);if(inspectLight>.5)c=vec3(dot(c,vec3(.2126,.7152,.0722)));if(inspectTransmission>.5)c=vec3(0.);color=vec4(c,.5);}`;
const FINISH_FS=P+`
uniform sampler2D scene,bloomTexture,haloTexture,cameraMask,solarSource,solarRays,solarBloomTexture,solarHaloTexture,sourceVisibility;
uniform float inspectView,bloomOn,haloOn,bloomStrength,haloStrength,solarOn,raysOn,lensFlareOn,solarBloomOn,solarHaloOn,solarExposure;
uniform vec2 solarUV;uniform float imageAspect,sourceRadius,pixelWidth;
in vec2 uv;out vec4 color;
const vec3 L=vec3(.2126,.7152,.0722);
vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
${createSolarShaders(LEAF_THICKNESS).ghosts}
${createSolarShaders(LEAF_THICKNESS).disk}
void main(){
 vec4 sourcePixel=texture(scene,uv);vec3 source=sourcePixel.rgb;
 vec3 diskEnergy=solarDisk(uv,solarUV,sourceRadius,imageAspect,pixelWidth);
 if(inspectView>.5){float y=dot(source,L);color=vec4(vec3(y),1.);return;}
 float y=max(dot(source,L),0.);
 vec3 cool=vec3(.50,.60,.69),warm=vec3(1.08,1.04,.82);
 vec3 grade=mix(cool,warm,smoothstep(.12,.48,y));
 grade*=y/max(dot(grade,L),.001);
 vec3 linear=mix(source,grade,.08);
 float inputY=max(dot(linear,L),0.);
 float outputY=inputY/(1.+inputY*.22);
 linear*=outputY/max(inputY,.001);
 if(sourcePixel.a>0.){
  if(bloomOn>.5)linear+=texture(bloomTexture,uv).rgb*bloomStrength;
  if(haloOn>.5)linear+=texture(haloTexture,uv).rgb*vec3(1.08,1.04,.80)*haloStrength;
  if(solarOn>.5)linear+=diskEnergy*texture(cameraMask,uv).rgb*solarExposure;
  if(raysOn>.5){float aperture=dot(texture(cameraMask,uv).rgb,vec3(.2126,.7152,.0722));linear+=texture(solarRays,uv).rgb*aperture;}
  if(solarBloomOn>.5)linear+=texture(solarBloomTexture,uv).rgb*solarExposure*.80;
  if(solarHaloOn>.5){
   vec3 exposed=texture(sourceVisibility,vec2(.5)).rgb;
   float radius=length((uv-solarUV)*vec2(1.,imageAspect));
   // Broad source glare is visibility-gated separately from leaf extraction.
   // Its smooth envelope also avoids sparse blur lobes around a tiny disk.
   vec3 glare=exposed*(.15*exp(-radius*28.)+.025*exp(-radius*9.));
   linear+=(texture(solarHaloTexture,uv).rgb*.42+glare)*vec3(1.04,1.06,.96)*solarExposure;
  }
  if(lensFlareOn>.5){vec4 v=texture(sourceVisibility,vec2(.5));float amount=max(v.a,dot(v.rgb,L));linear+=solarLensGhosts(uv,solarUV,imageAspect,amount);}
 }
 float gray=dot(linear,L);
 linear=mix(vec3(gray),linear,.82);
 color=vec4(clamp(srgb(linear),0.,1.),1.);
}`;
export async function createRenderer(canvas, mesh, compact = false) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) throw new Error('WebGL2 unavailable; use the static canopy image.');
  if (!mesh || !(mesh.vertices instanceof Float32Array) || mesh.stride !== 16 || mesh.leafStride !== 14 ||
      !(mesh.leafInstances instanceof Float32Array) || mesh.leafInstances.length % 14 !== 0 ||
      !Array.isArray(mesh.reference) || mesh.reference.length !== 2) {
    throw new TypeError('Expected stride-16 canopy vertices, 14-float leaf instances, and [width,height] reference dimensions.');
  }
  const [imageWidth, imageHeight] = mesh.reference;
  if (!(imageWidth > 0 && imageHeight > 0)) throw new RangeError('Canopy reference dimensions must be positive.');
  const cameraHalfHeight = imageHeight / imageWidth;
  const vertexCount = mesh.vertices.length / 16, leafCount = mesh.leafInstances.length / 14;
  let canopyTop = .25;
  for (let i = 2; i < mesh.vertices.length; i += 16) canopyTop = Math.max(canopyTop, mesh.vertices[i]);
  for (let i = 0; i < mesh.leafInstances.length; i += 14) {
    const size = Math.max(0, mesh.leafInstances[i + 4]) * 2 / imageWidth;
    const tilt = mesh.leafInstances[i + 5], fold = mesh.leafInstances[i + 6];
    canopyTop = Math.max(canopyTop, mesh.leafInstances[i + 2] + size * (.25 + Math.abs(Math.sin(tilt)) * .3 + Math.abs(fold)));
  }
  canopyTop = Math.max(.25, canopyTop * 1.015);
  const programs = [], buffers = [], textures = [], arrays = [], frames = [], renderbuffers = [];
  const dispose = () => {
    programs.forEach(value => gl.deleteProgram(value)); buffers.forEach(value => gl.deleteBuffer(value));
    textures.forEach(value => gl.deleteTexture(value)); arrays.forEach(value => gl.deleteVertexArray(value));
    frames.forEach(value => gl.deleteFramebuffer(value)); renderbuffers.forEach(value => gl.deleteRenderbuffer(value));
  };
  try {
    function makeProgram(vs, fs) {
      const program = gl.createProgram(); programs.push(program); const shaders = [];
      try {
        for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
          const shader = gl.createShader(type); shaders.push(shader); gl.shaderSource(shader, source); gl.compileShader(shader);
          if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || 'Shader compile failed');
          gl.attachShader(program, shader);
        }
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'Shader link failed');
      } finally { shaders.forEach(shader => gl.deleteShader(shader)); }
      const locations = new Map(), location = name => {
        if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
        return locations.get(name);
      };
      return { use: () => gl.useProgram(program), f: (name, value) => gl.uniform1f(location(name), value),
        i: (name, value) => gl.uniform1i(location(name), value), v: (name, x, y) => gl.uniform2f(location(name), x, y) };
    }
    const vao = () => { const value = gl.createVertexArray(); arrays.push(value); gl.bindVertexArray(value); return value; };
    const texture = (filter = gl.LINEAR) => {
      const value = gl.createTexture(); textures.push(value); gl.bindTexture(gl.TEXTURE_2D, value);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return value;
    };
    const framebuffer = () => { const value = gl.createFramebuffer(); frames.push(value); return value; };
    function colorTarget(width = 1, height = 1) {
      const image = texture(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      const frame = framebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, image, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Canopy color framebuffer unavailable');
      return { image, frame, width, height };
    }
    const samples = Math.min(compact ? 2 : 4, Math.max(1, gl.getParameter(gl.MAX_SAMPLES) || 1));
    function multisampleTarget(width, height) {
      const frame = framebuffer(), color = gl.createRenderbuffer(), depth = gl.createRenderbuffer(); renderbuffers.push(color, depth);
      gl.bindRenderbuffer(gl.RENDERBUFFER, color); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, width, height);
      const actualSamples = gl.getRenderbufferParameter(gl.RENDERBUFFER, gl.RENDERBUFFER_SAMPLES);
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, actualSamples, gl.DEPTH_COMPONENT24, width, height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth); gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Canopy multisample framebuffer unavailable');
      return { frame, color, depth, width, height, samples: actualSamples };
    }
    function multisampleColorTarget(width, height, sampleCount) {
      const frame = framebuffer(), color = gl.createRenderbuffer(); renderbuffers.push(color);
      gl.bindRenderbuffer(gl.RENDERBUFFER, color); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, sampleCount, gl.RGBA8, width, height);
      const actualSamples = gl.getRenderbufferParameter(gl.RENDERBUFFER, gl.RENDERBUFFER_SAMPLES);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color); gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Solar mask multisample framebuffer unavailable');
      return { frame, color, width, height, samples: actualSamples };
    }
    const shadowProgram = makeProgram(SHADOW_VS, DEPTH_FS), canopyProgram = makeProgram(CANOPY_VS, CANOPY_FS);
    const leafShadowProgram = makeProgram(LEAF_VS, DEPTH_FS), leafCanopyProgram = makeProgram(LEAF_VS, CANOPY_FS);
    const opticalProgram = makeProgram(LEAF_VS, OPTICAL_FS), skyProgram = makeProgram(FULL_VS, SKY_FS);
    const solarShaders = createSolarShaders(LEAF_THICKNESS);
    const solarMaskWoodProgram = makeProgram(CANOPY_VS, solarShaders.maskWood);
    const solarMaskLeafProgram = makeProgram(LEAF_VS, solarShaders.maskLeaves);
    const solarVisibilityProgram = makeProgram(FULL_VS, solarShaders.visibility);
    const solarSourceProgram = makeProgram(FULL_VS, solarShaders.source);
    const solarRaysProgram = makeProgram(FULL_VS, solarShaders.rays);
    const finishProgram = makeProgram(FULL_VS, FINISH_FS), extractProgram = makeProgram(FULL_VS, EXTRACT_FS), blurProgram = makeProgram(FULL_VS, BLUR_FS);
    const woodVao = vao(), woodBuffer = gl.createBuffer(); buffers.push(woodBuffer);
    gl.bindBuffer(gl.ARRAY_BUFFER, woodBuffer); gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 4, 32], [4, 3, 48], [5, 1, 60]].forEach(([index, size, offset]) => {
      gl.enableVertexAttribArray(index); gl.vertexAttribPointer(index, size, gl.FLOAT, false, 64, offset);
    });
    const leafVao = vao(), leafBuffer = gl.createBuffer(); buffers.push(leafBuffer);
    gl.bindBuffer(gl.ARRAY_BUFFER, leafBuffer); gl.bufferData(gl.ARRAY_BUFFER, mesh.leafInstances, gl.STATIC_DRAW);
    [[0, 4, 0], [1, 4, 16], [2, 4, 32], [3, 2, 48]].forEach(([index, size, offset]) => {
      gl.enableVertexAttribArray(index); gl.vertexAttribPointer(index, size, gl.FLOAT, false, 56, offset); gl.vertexAttribDivisor(index, 1);
    });
    const motion = mesh.motion;
    if (motion && (motion.woodNodeIds.length !== vertexCount || motion.leafNodeIds.length !== leafCount)) throw new TypeError('Motion maps must match wood vertices and leaf instances.');
    const poseState = motion ? createPoseState(motion) : { width: 256, height: 1, data: new Float32Array(1024) };
    if (!motion) poseState.data[0] = 1;
    let motionMapBytes = 0;
    if (motion) {
      for (const [vertexArray, ids, divisor] of [[woodVao, motion.woodNodeIds, 0], [leafVao, motion.leafNodeIds, 1]]) {
        gl.bindVertexArray(vertexArray); const buffer = gl.createBuffer(); buffers.push(buffer);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, ids, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(6); gl.vertexAttribPointer(6, 1, gl.UNSIGNED_SHORT, false, 2, 0); gl.vertexAttribDivisor(6, divisor);
        motionMapBytes += ids.byteLength;
      }
    }
    const poseTexture = texture(gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, poseState.width, poseState.height, 0, gl.RGBA, gl.FLOAT, poseState.data);
    let poseTime = NaN, poseWind = NaN;
    const fullVao = vao();
    const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const shadowSize = Math.min(compact ? 1024 : 2048, maxTextureSize);
    const shadow = texture(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT32F, shadowSize, shadowSize, 0, gl.DEPTH_COMPONENT, gl.FLOAT, null);
    const shadowFrame = framebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFrame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadow, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Canopy shadow framebuffer unavailable');
    const transportSize = Math.min(compact ? 256 : 512, maxTextureSize);
    const opaqueDepth = texture(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT32F, transportSize, transportSize, 0, gl.DEPTH_COMPONENT, gl.FLOAT, null);
    const opaqueFrame = framebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, opaqueFrame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, opaqueDepth, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Canopy opaque depth framebuffer unavailable');
    const opticalDepth = texture(gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, transportSize, transportSize, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const opticalFrame = framebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, opticalFrame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, opticalDepth, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Canopy optical depth framebuffer unavailable');
    const scene = colorTarget(1, 1), msaa = multisampleTarget(1, 1);
    const extractTarget = colorTarget(1, 1), bloomHorizontal = colorTarget(1, 1), bloomVertical = colorTarget(1, 1);
    const haloHorizontal = colorTarget(1, 1), haloVertical = colorTarget(1, 1);
    const initialSolarLayout = createSolarTargetLayout(1, 1);
    const solarMaskMsaa = multisampleColorTarget(initialSolarLayout.mask.width, initialSolarLayout.mask.height, initialSolarLayout.mask.samples);
    const solarMask = colorTarget(initialSolarLayout.mask.width, initialSolarLayout.mask.height);
    const solarVisibility = colorTarget(1, 1);
    const solarSource = colorTarget(initialSolarLayout.quarter.width, initialSolarLayout.quarter.height);
    const solarRays = colorTarget(initialSolarLayout.quarter.width, initialSolarLayout.quarter.height);
    const solarBloomHorizontal = colorTarget(initialSolarLayout.quarter.width, initialSolarLayout.quarter.height);
    const solarBloomVertical = colorTarget(initialSolarLayout.quarter.width, initialSolarLayout.quarter.height);
    const solarHaloHorizontal = colorTarget(initialSolarLayout.quarter.width, initialSolarLayout.quarter.height);
    const solarHaloVertical = colorTarget(initialSolarLayout.quarter.width, initialSolarLayout.quarter.height);
    const resizeColor = (target, width, height) => {
      if (target.width === width && target.height === height) return;
      target.width = width; target.height = height; gl.bindTexture(gl.TEXTURE_2D, target.image);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Resized canopy framebuffer unavailable');
    };
    const resizeMsaa = (target, width, height) => {
      if (target.width === width && target.height === height) return;
      target.width = width; target.height = height; gl.bindRenderbuffer(gl.RENDERBUFFER, target.color);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, target.samples, gl.RGBA8, width, height);
      gl.bindRenderbuffer(gl.RENDERBUFFER, target.depth); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, target.samples, gl.DEPTH_COMPONENT24, width, height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Resized multisample framebuffer unavailable');
    };
    const resizeSolarMsaa = (target, width, height) => {
      if (target.width === width && target.height === height) return;
      target.width = width; target.height = height; gl.bindRenderbuffer(gl.RENDERBUFFER, target.color);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, target.samples, gl.RGBA8, width, height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Resized solar mask framebuffer unavailable');
    };
    const bind = (unit, value) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, value); };
    let activeHalo = false, activeBloom = false;
    const targetBytes = target => target.width * target.height * 4;
    let activeSun = false, activeRays = false, activeLensFlare = false;
    const solarBytes = () => solarMaskMsaa.width * solarMaskMsaa.height * solarMaskMsaa.samples * 4 + targetBytes(solarMask) + targetBytes(solarVisibility) +
      targetBytes(solarSource) + targetBytes(solarRays) + targetBytes(solarBloomHorizontal) + targetBytes(solarBloomVertical) + targetBytes(solarHaloHorizontal) + targetBytes(solarHaloVertical);
    const stats = {
      vertices: vertexCount + leafCount * 48, woodVertices: vertexCount, leafVertexInvocationsPerPass: leafCount * 48,
      meshBytes: mesh.vertices.byteLength + mesh.leafInstances.byteLength + motionMapBytes, leaves: leafCount, leafStride: 14,
      motionMapBytes, poseBytes: poseState.data.byteLength, motionNodes: motion?.nodes.length ?? 0,
      sourceLeaves: mesh.sourceLeaves ?? 0, stems: mesh.stems ?? 0, branchHash: mesh.branchHash ?? null,
      sourceStems: mesh.stats?.sourceStems ?? 0, tierCounts: mesh.stats?.tierCounts ?? null,
      scaffoldNodes: mesh.scaffold?.length ?? 0, maxLeaves: mesh.stats?.cap ?? null,
      reference: [...mesh.reference], imageWidth, cameraHalfHeight, canopyTop,
      shadowSize, transportSize, maxTextureSize, get samples() { return msaa.samples; },
      get halo() { return activeHalo; }, get bloom() { return activeBloom; },
      get haloBytes() { return targetBytes(haloHorizontal) + targetBytes(haloVertical); },
      get bloomBytes() { return targetBytes(bloomHorizontal) + targetBytes(bloomVertical); },
      get postBytes() { return targetBytes(extractTarget) + this.haloBytes + this.bloomBytes; },
      transportBytes: transportSize * transportSize * 8,
      get canvasWidth() { return canvas.width; }, get canvasHeight() { return canvas.height; },
      get framebufferBytes() { return scene.width * scene.height * 4 + msaa.width * msaa.height * msaa.samples * 8 + shadowSize * shadowSize * 4 + transportSize * transportSize * 8 + this.postBytes; },
      get solar() {
        const layout = createSolarTargetLayout(canvas.width || 1, canvas.height || 1);
        return { sourceUV: [...SOLAR_UV], radius: SOLAR_RADIUS,
          mask: { ...layout.mask, width: solarMask.width, height: solarMask.height, samples: solarMaskMsaa.samples,
            msaaColorBytes: solarMaskMsaa.width * solarMaskMsaa.height * solarMaskMsaa.samples * 4, resolveBytes: targetBytes(solarMask) },
          visibilityBytes: targetBytes(solarVisibility),
          quarter: { ...layout.quarter, width: solarSource.width, height: solarSource.height,
            bytesPerTarget: targetBytes(solarSource), bytes: targetBytes(solarSource) * 6 }, bytes: solarBytes(), withinBudget: solarBytes() <= layout.budgetBytes,
          get active() { return activeSun; }, get rays() { return activeRays; }, get lensFlare() { return activeLensFlare; } };
      },
      get gpuBytes() { return this.meshBytes + this.poseBytes + this.framebufferBytes + solarBytes(); },
      get glError() { return gl.getError(); },
    };
    const setMotion = (program, time, wind) => {
      // Texture allocation may change the active unit's binding. Reassert the
      // shared pose before every geometry pass, including a fresh first frame.
      bind(3, poseTexture);
      program.f('uTime', time); program.f('uWind', wind); program.f('motionOn', motion ? 1 : 0); program.i('motionPoses', 3);
    };
    const solarFrame = { time: 0, wind: 0, sun: [.35, .45], extent: [1.05 + Math.abs(.35) * canopyTop, cameraHalfHeight + .08 + Math.abs(.45) * canopyTop], thicknessScale: 1, width: 1, height: 1 };
    function drawSolarMask(config) {
      const halfWidth = Math.max(1, Math.ceil(config.width / 2)), halfHeight = Math.max(1, Math.ceil(config.height / 2));
      resizeSolarMsaa(solarMaskMsaa, halfWidth, halfHeight); resizeColor(solarMask, halfWidth, halfHeight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, solarMaskMsaa.frame); gl.viewport(0, 0, halfWidth, halfHeight);
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD);
      gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ZERO, gl.SRC_ALPHA);
      gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); bind(3, poseTexture);
      solarMaskWoodProgram.use(); setMotion(solarMaskWoodProgram, config.time, config.wind);
      solarMaskWoodProgram.f('canopyTop', canopyTop); solarMaskWoodProgram.f('cameraHalfHeight', cameraHalfHeight);
      solarMaskWoodProgram.v('sunDirection', ...config.sun);
      gl.bindVertexArray(woodVao); gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
      if (leafCount) {
        solarMaskLeafProgram.use(); setMotion(solarMaskLeafProgram, config.time, config.wind);
        solarMaskLeafProgram.f('shadowPass', 0); solarMaskLeafProgram.f('canopyTop', canopyTop);
        solarMaskLeafProgram.f('imageWidth', imageWidth); solarMaskLeafProgram.f('cameraHalfHeight', cameraHalfHeight);
        solarMaskLeafProgram.v('sunDirection', ...config.sun); solarMaskLeafProgram.f('thicknessScale', config.thicknessScale);
        gl.bindVertexArray(leafVao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 48, leafCount);
      }
      gl.disable(gl.BLEND); gl.depthMask(true);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, solarMaskMsaa.frame); gl.readBuffer(gl.COLOR_ATTACHMENT0);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, solarMask.frame);
      gl.blitFramebuffer(0, 0, halfWidth, halfHeight, 0, 0, halfWidth, halfHeight, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }
    function drawSolarVisibility(uv, width, height, radius = SOLAR_RADIUS) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, solarVisibility.frame); gl.viewport(0, 0, 1, 1);
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.BLEND);
      solarVisibilityProgram.use(); solarVisibilityProgram.i('cameraMask', 0);
      solarVisibilityProgram.v('solarUV', uv[0], uv[1]); solarVisibilityProgram.f('sourceRadius', radius);
      solarVisibilityProgram.f('imageAspect', height / Math.max(width, 1)); bind(0, solarMask.image);
      gl.bindVertexArray(fullVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function render(time = 0, options = {}) {
      const wind = options.wind == null ? 0 : Math.max(0, Math.min(1, options.wind));
      if (motion && wind > 0 && (poseTime !== time || poseWind !== wind)) {
        updatePose(poseState, motion, time, wind); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, poseTexture);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, poseState.width, poseState.height, gl.RGBA, gl.FLOAT, poseState.data);
        poseTime = time; poseWind = wind;
      }
      bind(3, poseTexture);
      const shadows = options.shadows !== false, transmission = options.transmission !== false;
      const inspect = options.view === 'lighting', inspectTransmission = options.view === 'transmission';
      const inspectCoverage = options.view === 'coverage';
      const fxAllowed = !inspect && !inspectTransmission && !inspectCoverage;
      const bloom = fxAllowed && options.bloom === true, halo = fxAllowed && options.halo === true;
      const sunOn = fxAllowed && options.sun === true;
      const raysOn = fxAllowed && options.rays === true, lensFlareOn = fxAllowed && options.lensFlare === true;
      const solarMaskOn = sunOn || raysOn || lensFlareOn;
      const solarBloomOn = sunOn && bloom, solarHaloOn = sunOn && halo;
      const bloomStrength = options.bloomStrength == null ? .28 : Math.max(0, Math.min(1, options.bloomStrength));
      const haloStrength = options.haloStrength == null ? .32 : Math.max(0, Math.min(1, options.haloStrength));
      activeBloom = bloom; activeHalo = halo; activeSun = sunOn; activeRays = raysOn; activeLensFlare = lensFlareOn;
      const thicknessScale = options.thicknessScale == null ? 1 : Math.max(0, options.thicknessScale);
      const lighting = options.lighting !== false;
      const sun = options.direction || [.35, .45], sunRadius = options.sunRadius == null ? .018 : Math.max(0, options.sunRadius);
      const extent = [1.05 + Math.abs(sun[0]) * canopyTop, cameraHalfHeight + .08 + Math.abs(sun[1]) * canopyTop];
      const width = Math.max(1, canvas.width), height = Math.max(1, canvas.height);
      Object.assign(solarFrame, { time, wind, sun: [...sun], extent: [...extent], thicknessScale, width, height });
      resizeColor(scene, width, height); resizeMsaa(msaa, width, height);
      const setWoodFrame = (program) => {
        setMotion(program, time, wind); program.f('canopyTop', canopyTop);
        program.f('cameraHalfHeight', cameraHalfHeight); program.v('sunDirection', ...sun); program.v('shadowExtent', ...extent);
      };
      if (shadows) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFrame); gl.viewport(0, 0, shadowSize, shadowSize);
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
        shadowProgram.use(); setWoodFrame(shadowProgram); gl.bindVertexArray(woodVao); gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
        if (leafCount) {
          leafShadowProgram.use(); setMotion(leafShadowProgram, time, wind); leafShadowProgram.f('shadowPass', 1);
          leafShadowProgram.f('canopyTop', canopyTop); leafShadowProgram.f('imageWidth', imageWidth); leafShadowProgram.f('cameraHalfHeight', cameraHalfHeight);
          leafShadowProgram.v('sunDirection', ...sun); leafShadowProgram.v('shadowExtent', ...extent);
          gl.bindVertexArray(leafVao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 48, leafCount);
        }
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, opaqueFrame); gl.viewport(0, 0, transportSize, transportSize);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
      shadowProgram.use(); setWoodFrame(shadowProgram); gl.bindVertexArray(woodVao); gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
      gl.bindFramebuffer(gl.FRAMEBUFFER, opticalFrame); gl.viewport(0, 0, transportSize, transportSize);
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (leafCount) {
        opticalProgram.use(); setMotion(opticalProgram, time, wind); opticalProgram.f('shadowPass', 1);
        opticalProgram.f('canopyTop', canopyTop); opticalProgram.f('imageWidth', imageWidth); opticalProgram.f('cameraHalfHeight', cameraHalfHeight);
        opticalProgram.f('thicknessScale', thicknessScale); opticalProgram.v('sunDirection', ...sun); opticalProgram.v('shadowExtent', ...extent);
        gl.bindVertexArray(leafVao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 48, leafCount);
      }
      gl.disable(gl.BLEND); gl.depthMask(true);
      gl.bindFramebuffer(gl.FRAMEBUFFER, msaa.frame); gl.viewport(0, 0, width, height);
      gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      skyProgram.use(); skyProgram.f('inspectLight', inspect ? 1 : 0); skyProgram.f('inspectTransmission', inspectTransmission ? 1 : 0);
      skyProgram.f('inspectCoverage', inspectCoverage ? 1 : 0); skyProgram.v('sunDirection', ...sun);
      gl.bindVertexArray(fullVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.BLEND);
      canopyProgram.use(); setWoodFrame(canopyProgram); canopyProgram.f('sunRadius', sunRadius); canopyProgram.f('shadowSize', shadowSize);
      canopyProgram.f('shadows', shadows ? 1 : 0); canopyProgram.f('inspectLight', inspect ? 1 : 0);
      canopyProgram.f('inspectCoverage', inspectCoverage ? 1 : 0);
      canopyProgram.i('shadowDepth', 0); canopyProgram.i('opaqueDepth', 1); canopyProgram.i('opticalDepth', 2);
      canopyProgram.f('transportSize', transportSize); canopyProgram.f('transmissionOn', transmission ? 1 : 0);
      canopyProgram.f('thicknessScale', thicknessScale); canopyProgram.f('inspectTransmission', inspectTransmission ? 1 : 0);
      canopyProgram.f('lightingOn', lighting ? 1 : 0); bind(0, shadow); bind(1, opaqueDepth); bind(2, opticalDepth);
      gl.bindVertexArray(woodVao); gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
      if (leafCount) {
        leafCanopyProgram.use(); setMotion(leafCanopyProgram, time, wind); leafCanopyProgram.f('shadowPass', 0);
        leafCanopyProgram.f('canopyTop', canopyTop); leafCanopyProgram.f('imageWidth', imageWidth); leafCanopyProgram.f('cameraHalfHeight', cameraHalfHeight);
        leafCanopyProgram.f('sunRadius', sunRadius); leafCanopyProgram.f('shadowSize', shadowSize); leafCanopyProgram.f('shadows', shadows ? 1 : 0);
        leafCanopyProgram.f('inspectLight', inspect ? 1 : 0); leafCanopyProgram.v('sunDirection', ...sun); leafCanopyProgram.v('shadowExtent', ...extent);
        leafCanopyProgram.f('inspectCoverage', inspectCoverage ? 1 : 0);
        leafCanopyProgram.i('shadowDepth', 0); leafCanopyProgram.i('opaqueDepth', 1); leafCanopyProgram.i('opticalDepth', 2);
        leafCanopyProgram.f('transportSize', transportSize); leafCanopyProgram.f('transmissionOn', transmission ? 1 : 0);
        leafCanopyProgram.f('thicknessScale', thicknessScale); leafCanopyProgram.f('inspectTransmission', inspectTransmission ? 1 : 0);
        leafCanopyProgram.f('lightingOn', lighting ? 1 : 0); bind(0, shadow); bind(1, opaqueDepth); bind(2, opticalDepth);
        gl.bindVertexArray(leafVao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 48, leafCount);
      }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, msaa.frame); gl.readBuffer(gl.COLOR_ATTACHMENT0);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.frame); gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      if (solarMaskOn) {
        const postWidth = Math.max(1, Math.ceil(width / 4)), postHeight = Math.max(1, Math.ceil(height / 4));
        drawSolarMask(solarFrame); resizeColor(solarVisibility, 1, 1);
        resizeColor(solarSource, postWidth, postHeight); resizeColor(solarRays, postWidth, postHeight);
        resizeColor(solarBloomHorizontal, postWidth, postHeight); resizeColor(solarBloomVertical, postWidth, postHeight);
        resizeColor(solarHaloHorizontal, postWidth, postHeight); resizeColor(solarHaloVertical, postWidth, postHeight);
        drawSolarVisibility(SOLAR_UV, width, height);
        gl.viewport(0, 0, postWidth, postHeight); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.BLEND);
        if (sunOn) {
          solarSourceProgram.use(); solarSourceProgram.i('cameraMask', 0); solarSourceProgram.v('solarUV', ...SOLAR_UV);
          solarSourceProgram.f('sourceRadius', SOLAR_RADIUS); solarSourceProgram.f('imageAspect', height / width); bind(0, solarMask.image);
          solarSourceProgram.f('pixelWidth', 1 / postWidth);
          gl.bindFramebuffer(gl.FRAMEBUFFER, solarSource.frame); gl.bindVertexArray(fullVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        if (raysOn) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, solarRays.frame); solarRaysProgram.use();
          solarRaysProgram.i('cameraMask', 0); solarRaysProgram.i('sourceVisibility', 1); solarRaysProgram.v('solarUV', ...SOLAR_UV);
          solarRaysProgram.f('imageAspect', height / width); bind(0, solarMask.image); bind(1, solarVisibility.image);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        const solarBlur = (target, source, xRadius, yRadius) => {
          gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame); gl.viewport(0, 0, postWidth, postHeight);
          blurProgram.use(); blurProgram.i('source', 0); blurProgram.v('stepUV', xRadius / postWidth, yRadius / postHeight);
          bind(0, source); gl.bindVertexArray(fullVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
        };
        if (solarBloomOn) { solarBlur(solarBloomHorizontal, solarSource.image, 1, 0); solarBlur(solarBloomVertical, solarBloomHorizontal.image, 0, 1); }
        if (solarHaloOn) { solarBlur(solarHaloHorizontal, solarSource.image, 4, 0); solarBlur(solarHaloVertical, solarHaloHorizontal.image, 0, 4); }
      }
      if (bloom || halo) {
        const postWidth = Math.max(1, Math.ceil(width / 4)), postHeight = Math.max(1, Math.ceil(height / 4));
        resizeColor(extractTarget, postWidth, postHeight);
        if (bloom) { resizeColor(bloomHorizontal, postWidth, postHeight); resizeColor(bloomVertical, postWidth, postHeight); }
        if (halo) { resizeColor(haloHorizontal, postWidth, postHeight); resizeColor(haloVertical, postWidth, postHeight); }
        gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.BLEND); gl.viewport(0, 0, postWidth, postHeight);
        gl.bindFramebuffer(gl.FRAMEBUFFER, extractTarget.frame); extractProgram.use(); extractProgram.i('scene', 0);
        extractProgram.v('sourceTexel', 1 / width, 1 / height); bind(0, scene.image);
        gl.bindVertexArray(fullVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
        const blur = (target, source, xRadius, yRadius) => {
          gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame); gl.viewport(0, 0, postWidth, postHeight);
          blurProgram.use(); blurProgram.i('source', 0); blurProgram.v('stepUV', xRadius / postWidth, yRadius / postHeight);
          bind(0, source); gl.bindVertexArray(fullVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
        };
        if (bloom) {
          blur(bloomHorizontal, extractTarget.image, 1.0, 0);
          blur(bloomVertical, bloomHorizontal.image, 0, 1.0);
        }
        if (halo) {
          blur(haloHorizontal, extractTarget.image, 4.0, 0);
          blur(haloVertical, haloHorizontal.image, 0, 4.0);
        }
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, width, height); gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
      finishProgram.use(); finishProgram.i('scene', 0); finishProgram.f('inspectView', inspect || inspectTransmission || inspectCoverage ? 1 : 0);
      finishProgram.i('bloomTexture', 1); finishProgram.i('haloTexture', 2);
      finishProgram.i('cameraMask', 4); finishProgram.i('solarSource', 5); finishProgram.i('solarRays', 6);
      finishProgram.i('solarBloomTexture', 7); finishProgram.i('solarHaloTexture', 8); finishProgram.i('sourceVisibility', 9);
      finishProgram.f('bloomOn', bloom ? 1 : 0); finishProgram.f('haloOn', halo ? 1 : 0);
      finishProgram.f('bloomStrength', bloomStrength); finishProgram.f('haloStrength', haloStrength);
      finishProgram.f('solarOn', sunOn ? 1 : 0); finishProgram.f('raysOn', raysOn ? 1 : 0); finishProgram.f('lensFlareOn', lensFlareOn ? 1 : 0);
      finishProgram.f('solarBloomOn', solarBloomOn ? 1 : 0); finishProgram.f('solarHaloOn', solarHaloOn ? 1 : 0); finishProgram.f('solarExposure', 1.65);
      finishProgram.v('solarUV', ...SOLAR_UV); finishProgram.f('imageAspect', height / width); finishProgram.f('sourceRadius', SOLAR_RADIUS);
      finishProgram.f('pixelWidth', 1 / width);
      bind(0, scene.image); bind(1, bloomVertical.image); bind(2, haloVertical.image);
      bind(4, solarMask.image); bind(5, solarSource.image); bind(6, solarRays.image); bind(7, solarBloomVertical.image); bind(8, solarHaloVertical.image); bind(9, solarVisibility.image);
      gl.bindVertexArray(fullVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null); gl.depthMask(true);
    }
    function readSolarVisibility(uv = SOLAR_UV, radius = SOLAR_RADIUS) {
      if (!Array.isArray(uv) || uv.length !== 2 || !uv.every(Number.isFinite) || uv.some(value => value < 0 || value > 1)) {
        throw new TypeError('Solar visibility UV must be a two-number array in [0,1].');
      }
      if (!Number.isFinite(radius) || radius < 0) throw new RangeError('Solar visibility radius must be a finite nonnegative number.');
      // Explicit diagnostics may inspect another aperture, without changing the
      // fixed source consumed by the next visible frame or leaving an FBO bound.
      const previous = {
        read: gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), draw: gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),
        readBuffer: gl.getParameter(gl.READ_BUFFER), viewport: gl.getParameter(gl.VIEWPORT),
        program: gl.getParameter(gl.CURRENT_PROGRAM), vao: gl.getParameter(gl.VERTEX_ARRAY_BINDING),
        activeTexture: gl.getParameter(gl.ACTIVE_TEXTURE), depthMask: gl.getParameter(gl.DEPTH_WRITEMASK),
        depth: gl.isEnabled(gl.DEPTH_TEST), blend: gl.isEnabled(gl.BLEND), clear: gl.getParameter(gl.COLOR_CLEAR_VALUE),
        srcRGB: gl.getParameter(gl.BLEND_SRC_RGB), dstRGB: gl.getParameter(gl.BLEND_DST_RGB),
        srcAlpha: gl.getParameter(gl.BLEND_SRC_ALPHA), dstAlpha: gl.getParameter(gl.BLEND_DST_ALPHA),
      };
      gl.activeTexture(gl.TEXTURE0); const texture0 = gl.getParameter(gl.TEXTURE_BINDING_2D);
      gl.activeTexture(gl.TEXTURE3); const texture3 = gl.getParameter(gl.TEXTURE_BINDING_2D);
      const pixel = new Uint8Array(4);
      try {
        drawSolarMask(solarFrame); drawSolarVisibility(uv, solarFrame.width, solarFrame.height, radius);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      } finally {
        drawSolarVisibility(SOLAR_UV, solarFrame.width, solarFrame.height);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, previous.read); gl.readBuffer(previous.readBuffer);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, previous.draw); gl.viewport(...previous.viewport);
        gl.useProgram(previous.program); gl.bindVertexArray(previous.vao); gl.depthMask(previous.depthMask);
        gl[previous.depth ? 'enable' : 'disable'](gl.DEPTH_TEST); gl[previous.blend ? 'enable' : 'disable'](gl.BLEND);
        gl.blendFuncSeparate(previous.srcRGB, previous.dstRGB, previous.srcAlpha, previous.dstAlpha); gl.clearColor(...previous.clear);
        bind(0, texture0); bind(3, texture3); gl.activeTexture(previous.activeTexture);
      }
      return Array.from(pixel, value => value / 255);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null);
    return { render, dispose, stats, readSolarVisibility };
  } catch (error) { dispose(); throw error; }
}
