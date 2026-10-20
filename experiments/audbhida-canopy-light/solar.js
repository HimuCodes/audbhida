/*
 * Optional, camera-space solar source study for the Audbhida canopy renderer.
 * This module only defines shaders/layout and creates no context. Keep every
 * solar pass behind an explicit option so the frozen scene remains unchanged
 * by default.
 */

export const SOLAR_UV = Object.freeze([0.802, 0.849]);
// Radius is measured in fractions of image width; at 1000 px this is 12 px.
export const SOLAR_RADIUS = 0.012;
export const SOLAR_MASK_SAMPLES = 2;
export const SOLAR_VISIBILITY_SAMPLES = 32;
export const SOLAR_RAY_SAMPLES = 24;
export const SOLAR_APERTURE_RAYS = 8;
export const SOLAR_QUARTER_TARGETS = Object.freeze([
  'source', 'rays', 'bloomHorizontal', 'bloomVertical', 'haloHorizontal', 'haloVertical',
]);

// Mask pass state contract: clear RGBA to (1,1,1,1); disable depth testing for
// every draw; render opaque wood and then leaves with
// blendFuncSeparate(ZERO, SRC_COLOR, ZERO, SRC_ALPHA). RGB becomes the product
// of per-leaf transmissions (and zero under wood); alpha becomes zero under
// any geometry and stays one in clear sky. Multiplication is order-independent
// for this directional-light mask. Resolve the 2x MSAA RGBA8 color to half size.
export const SOLAR_MASK_BLEND_STATE = Object.freeze({
  sourceRgb: 'ZERO',
  destinationRgb: 'SRC_COLOR',
  sourceAlpha: 'ZERO',
  destinationAlpha: 'SRC_ALPHA',
  depthTest: false,
  depthWrite: false,
  maskSemantics: 'RGB transmission; alpha clear aperture',
});

const HEADER = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`;

const SOLAR_PIGMENT_TRANSMISSION = `
float solarPigmentWarmth(vec3 pigment){return smoothstep(.12,.24,pigment.r-pigment.g*.90);}
vec3 solarPigmentTransmission(float tau,vec3 pigment){
 vec3 greenCoeff=vec3(1.2,.5,2.3);
 float warmth=solarPigmentWarmth(pigment);
 float blush=warmth*smoothstep(.22,.26,pigment.b)*(1.-smoothstep(.29,.34,pigment.g));
 float gold=warmth*smoothstep(.28,.34,pigment.g)*(1.-blush);
 vec3 coeff=mix(greenCoeff,vec3(.45,1.1,1.9),warmth);
 coeff=mix(coeff,vec3(.45,.8,.95),blush);
 coeff=mix(coeff,vec3(.55,.65,1.9),gold);
 return exp(-max(tau,0.)*coeff);
}`;

const MASK_WOOD_FS = `${HEADER}
out vec4 outColor;
void main(){outColor=vec4(0.);}
`;

function maskLeafShader(leafThicknessGlsl) {
  if (typeof leafThicknessGlsl !== 'string' || !leafThicknessGlsl.includes('leafThickness')) {
    throw new TypeError('Pass the renderer\'s existing LEAF_THICKNESS GLSL so solar masking uses the same optical profile.');
  }
  return `${HEADER}
in vec3 world,normalV,colorV;in vec2 uvV;flat in float kindV;out vec4 outColor;
uniform vec2 sunDirection;uniform float thicknessScale;
${leafThicknessGlsl}
${SOLAR_PIGMENT_TRANSMISSION}
void main(){
 if(kindV<.5)discard;
 float tau=leafThickness(uvV,normalV,vec3(sunDirection,1.))*thicknessScale;
 outColor=vec4(solarPigmentTransmission(tau,colorV),0.);
}
`;
}

const VISIBILITY_FS = `${HEADER}
uniform sampler2D cameraMask;uniform vec2 solarUV;uniform float sourceRadius,imageAspect;
in vec2 uv;out vec4 color;
vec2 diskSample(int i){float a=float(i)*2.39996323;float r=sqrt((float(i)+.5)/32.);return vec2(cos(a),sin(a))*r;}
void main(){
 vec3 transmission=vec3(0.);float clear=0.;
 vec2 radiusUV=vec2(sourceRadius,sourceRadius/max(imageAspect,.001));
 for(int i=0;i<32;i++){
  vec4 sampleMask=texture(cameraMask,solarUV+diskSample(i)*radiusUV);
  transmission+=sampleMask.rgb;clear+=sampleMask.a;
 }
 color=vec4(transmission/32.,clear/32.);
}
`;

const DISK_GLSL = `
vec3 solarDisk(vec2 position,vec2 center,float sourceRadius,float imageAspect,float pixelWidth){
 vec2 delta=(position-center)*vec2(1.,imageAspect);
 float radius=length(delta)/max(sourceRadius,.0001);
 float edge=max(pixelWidth/max(sourceRadius,.0001),.002);
 float disk=1.-smoothstep(1.-edge,1.+edge,radius);
 float core=1.-smoothstep(.12,.52,radius);
 vec3 source=mix(vec3(1.,.76,.48),vec3(1.),core);
 return source*disk;
}
`;
const SOURCE_FS = `${HEADER}
uniform sampler2D cameraMask;uniform vec2 solarUV;uniform float sourceRadius,imageAspect,pixelWidth;
in vec2 uv;out vec4 color;
${DISK_GLSL}
void main(){
 vec3 energy=solarDisk(uv,solarUV,sourceRadius,imageAspect,pixelWidth)*texture(cameraMask,uv).rgb;
 color=vec4(energy,max(max(energy.r,energy.g),energy.b));
}
`;

const RAYS_FS = `${HEADER}
uniform sampler2D cameraMask,sourceVisibility;
uniform vec2 solarUV;uniform float imageAspect;
in vec2 uv;out vec4 color;
const vec3 L=vec3(.2126,.7152,.0722);
float transmissionAt(vec2 p){return dot(texture(cameraMask,p).rgb,L);}
void main(){
 vec4 sourceVis=texture(sourceVisibility,vec2(.5));
 float sourceOpen=max(sourceVis.a,dot(sourceVis.rgb,L));
 vec2 metricDelta=(solarUV-uv)*vec2(1.,imageAspect);
 float distanceToSource=length(metricDelta);
 vec2 rayDir=metricDelta/max(distanceToSource,.0001);
 vec2 perpendicular=vec2(-rayDir.y,rayDir.x);
 vec2 shoulderUV=perpendicular*vec2(.018,.018/max(imageAspect,.001));
 float gapContrast=0.;
 for(int i=0;i<24;i++){
  float t=(float(i)+.5)/24.;vec2 p=mix(uv,solarUV,t);
  float center=transmissionAt(p);
  float shoulders=.5*(transmissionAt(p+shoulderUV)+transmissionAt(p-shoulderUV));
  float distanceWeight=1.-t*.68;
  gapContrast+=max(center-shoulders,0.)*distanceWeight;
 }
 float broadGapShaft=gapContrast/24.*sourceOpen;
 float angle=atan(metricDelta.y,metricDelta.x);
 float eightRayAperture=pow(abs(cos(angle*4.)),16.);
 float softApertureStreak=eightRayAperture*(.16*exp(-distanceToSource*8.)+.016*exp(-distanceToSource*3.))*sourceVis.a;
 vec3 shaftTint=mix(vec3(.93,.96,1.),sourceVis.rgb/max(dot(sourceVis.rgb,L),.001),.22);
 vec3 rays=shaftTint*broadGapShaft*1.05*exp(-distanceToSource*1.8)+vec3(1.)*softApertureStreak;
 color=vec4(clamp(rays,0.,1.),1.);
}
`;

const GHOSTS_GLSL = `
float solarGhostDisc(vec2 uv,vec2 center,float radius,float imageAspect){
 vec2 p=(uv-center)*vec2(1.,imageAspect);float d=length(p);
 return 1.-smoothstep(radius*.45,radius,d);
}
vec3 solarLensGhosts(vec2 uv,vec2 solarUV,float imageAspect,float sourceAmount){
 vec2 axis=vec2(.5)-solarUV;
 vec2 mintCenter=solarUV+axis*1.25;
 vec2 peachCenter=solarUV+axis*1.75;
 float mint=solarGhostDisc(uv,mintCenter,.013,imageAspect)*.040*sourceAmount;
 float peach=solarGhostDisc(uv,peachCenter,.020,imageAspect)*.026*sourceAmount;
 return vec3(.56,.92,.78)*mint+vec3(1.,.64,.49)*peach;
}`;

/**
 * Build pass fragments against the renderer's existing leaf thickness model.
 * `cameraMask` outputs RGB transmittance and alpha clear fraction; the caller
 * owns FBO allocation, pose texture binding, and all pass scheduling.
 */
export function createSolarShaders(leafThicknessGlsl) {
  return Object.freeze({
    maskWood: MASK_WOOD_FS,
    maskLeaves: maskLeafShader(leafThicknessGlsl),
    visibility: VISIBILITY_FS,
    source: SOURCE_FS,
    disk: DISK_GLSL,
    rays: RAYS_FS,
    ghosts: GHOSTS_GLSL,
    ghostPass: `${HEADER}\nuniform vec2 solarUV;uniform float imageAspect;uniform sampler2D sourceVisibility;in vec2 uv;out vec4 color;${GHOSTS_GLSL}\nvoid main(){vec4 v=texture(sourceVisibility,vec2(.5));float a=max(v.a,dot(v.rgb,vec3(.2126,.7152,.0722)));color=vec4(solarLensGhosts(uv,solarUV,imageAspect,a),1.);}`,
    pigmentTransmission: SOLAR_PIGMENT_TRANSMISSION,
  });
}

/** Return rounded half/quarter targets and a conservative color-only RGBA8 budget. */
export function createSolarTargetLayout(width, height) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) {
    throw new RangeError('Solar target dimensions must be positive finite numbers.');
  }
  const w = Math.ceil(width), h = Math.ceil(height);
  const halfWidth = Math.ceil(w / 2), halfHeight = Math.ceil(h / 2);
  const quarterWidth = Math.ceil(w / 4), quarterHeight = Math.ceil(h / 4);
  const halfPixels = halfWidth * halfHeight, quarterPixels = quarterWidth * quarterHeight;
  const maskMsaaColorBytes = halfPixels * SOLAR_MASK_SAMPLES * 4;
  const maskResolveBytes = halfPixels * 4;
  const visibilityBytes = 4;
  const quarterTargetBytes = quarterPixels * 4;
  const quarterBytes = quarterTargetBytes * SOLAR_QUARTER_TARGETS.length;
  const totalBytes = maskMsaaColorBytes + maskResolveBytes + visibilityBytes + quarterBytes;
  const compact = w <= 640;
  const budgetBytes = (compact ? 2 : 4) * 1024 * 1024;
  return Object.freeze({
    full: Object.freeze({ width: w, height: h }),
    mask: Object.freeze({ width: halfWidth, height: halfHeight, samples: SOLAR_MASK_SAMPLES,
      format: 'RGBA8', depth: false, msaaColorBytes: maskMsaaColorBytes, resolveBytes: maskResolveBytes }),
    visibility: Object.freeze({ width: 1, height: 1, format: 'RGBA8', bytes: visibilityBytes, samples: SOLAR_VISIBILITY_SAMPLES }),
    quarter: Object.freeze({ width: quarterWidth, height: quarterHeight, format: 'RGBA8', targets: SOLAR_QUARTER_TARGETS,
      bytesPerTarget: quarterTargetBytes, bytes: quarterBytes, raySamples: SOLAR_RAY_SAMPLES }),
    totalBytes,
    totalMiB: totalBytes / (1024 * 1024),
    budgetBytes,
    withinBudget: totalBytes <= budgetBytes,
  });
}
