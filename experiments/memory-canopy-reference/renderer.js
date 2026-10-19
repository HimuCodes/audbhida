/* Standalone WebGL2 renderer for the Memory-style upward canopy study. */
const P = `#version 300 es
precision highp float;
precision highp sampler2D;
`;
const DEFORM = `
uniform float uTime,uWind;
vec3 bendPosition(vec3 p,vec4 bend){
 float gust=sin(uTime*.65+p.z*.9+bend.y)+.3*sin(uTime*1.17+p.x*1.5+bend.y);
 p.x+=gust*.035*bend.x*uWind;
 p.y+=cos(uTime*.57+p.x+bend.y)*.026*bend.x*uWind;
 p.z+=sin(uTime*.82+bend.w)*bend.z*.009*uWind;
 return p;
}`;
const SHADOW_VS=P+`
layout(location=0)in vec3 pos;layout(location=3)in vec4 bend;
uniform vec2 sunDirection,shadowExtent;uniform float canopyTop;
${DEFORM}
void main(){vec3 p=bendPosition(pos,bend);gl_Position=vec4((p.xy-sunDirection*p.z)/shadowExtent,1.-2.*p.z/canopyTop,1.);}`;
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
uniform vec2 sunDirection;uniform float thicknessScale;
${LEAF_THICKNESS}
void main(){float tau=leafThickness(uvV,normalV,vec3(sunDirection,1.));float band=-1.;
 if(world.z>=1.45&&world.z<2.25)band=0.;else if(world.z>=2.25&&world.z<3.4)band=1.;else if(world.z>=3.4&&world.z<4.6)band=2.;else if(world.z>=4.6&&world.z<7.)band=3.;
 outColor=vec4(0.);if(band<-.5)discard;if(band<.5)outColor.r=tau/8.;else if(band<1.5)outColor.g=tau/8.;else if(band<2.5)outColor.b=tau/8.;else outColor.a=tau/8.;}`;
const CANOPY_VS=P+`
layout(location=0)in vec3 pos;layout(location=1)in vec3 normal;layout(location=2)in vec2 uv;
layout(location=3)in vec4 bend;layout(location=4)in vec3 color;layout(location=5)in float kind;
${DEFORM}
out vec3 world,normalV,colorV;out vec2 uvV;flat out float kindV;
void main(){vec3 p=bendPosition(pos,bend);world=p;normalV=normalize(normal);uvV=uv;colorV=color;kindV=kind;gl_Position=vec4(p.x,p.y/1.77717,p.z/3.5-1.,1.);}`;
const LEAF_VS=P+`
layout(location=0)in vec4 rootAngle;
layout(location=1)in vec4 sizeTiltFoldPhase;
layout(location=2)in vec4 colorWeight;
uniform float shadowPass,canopyTop;
uniform vec2 sunDirection,shadowExtent;
${DEFORM}
out vec3 world,normalV,colorV;out vec2 uvV;flat out float kindV;
const vec2 shape[8]=vec2[8](vec2(0.,0.),vec2(.2,.17),vec2(.5,.24),vec2(.8,.15),vec2(1.,0.),vec2(.78,-.17),vec2(.4,-.23),vec2(.46,0.));
const int corners[21]=int[21](0,1,7,1,2,7,2,3,7,3,4,7,4,5,7,5,6,7,6,0,7);
void main(){
 vec2 leaf=shape[corners[gl_VertexID]];float u=leaf.x,v=leaf.y;
 float angle=rootAngle.w,size=sizeTiltFoldPhase.x,tilt=sizeTiltFoldPhase.y,fold=sizeTiltFoldPhase.z,phase=sizeTiltFoldPhase.w;
 float cs=cos(angle),sn=sin(angle);
 float widthV=v*cos(tilt);
 vec3 p=vec3(rootAngle.xy+vec2(u*size*cs-widthV*size*sn,-(u*size*sn+widthV*size*cs))*2./736.,
   rootAngle.z+v*sin(tilt)*size*2./736.+sin(u*3.14159265)*fold*size/736.);
 vec4 bend=vec4(u*colorWeight.w,phase,u,phase+1.7);
 p=bendPosition(p,bend);world=p;
 normalV=vec3(-sin(angle)*sin(tilt),-cos(angle)*sin(tilt),-cos(tilt));
 uvV=vec2(u,v+.5);colorV=colorWeight.rgb;kindV=1.;
 if(shadowPass>.5)gl_Position=vec4((p.xy-sunDirection*p.z)/shadowExtent,1.-2.*p.z/canopyTop,1.);
 else gl_Position=vec4(p.x,p.y/1.77717,p.z/3.5-1.,1.);
}`;
const CANOPY_FS=P+`
uniform sampler2D shadowDepth,opaqueDepth,opticalDepth;uniform vec2 sunDirection,shadowExtent;
uniform float canopyTop,sunRadius,shadowSize,shadows,inspectLight,transmissionOn,thicknessScale,inspectTransmission,transportSize;
in vec3 world,normalV,colorV;in vec2 uvV;flat in float kindV;out vec4 outColor;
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
vec3 transmission(){
 vec2 uv=(world.xy-sunDirection*world.z)/(2.*shadowExtent)+.5;vec4 rawBands=vec4(0.);if(all(greaterThanEqual(uv,vec2(0.)))&&all(lessThanEqual(uv,vec2(1.))))rawBands=texture(opticalDepth,uv)*8.;
 vec4 weights=vec4(aboveBand(world.z,1.45,2.25),aboveBand(world.z,2.25,3.4),aboveBand(world.z,3.4,4.6),aboveBand(world.z,4.6,7.));
 vec4 currentBand=vec4(0.);if(world.z>=1.45&&world.z<2.25)currentBand.r=1.;else if(world.z>=2.25&&world.z<3.4)currentBand.g=1.;else if(world.z>=3.4&&world.z<4.6)currentBand.b=1.;else if(world.z>=4.6&&world.z<7.)currentBand.a=1.;
 float own=leafThickness(uvV,normalV,vec3(sunDirection,1.));float tauAbove=max(0.,dot(rawBands,weights)-own*dot(currentBand,weights));
 vec3 coeff=vec3(1.2,.5,2.3);vec3 layers=exp(-tauAbove*coeff);
 vec3 ownT=exp(-own*coeff);
 vec3 n=normalize(normalV),l=normalize(vec3(sunDirection,1.)),facing=dot(n,l)<0.?-n:n;vec3 ray=normalize(refract(-l,facing,1./1.4));
 float lobe=mix(.65,1.1,pow(max(dot(ray,vec3(0.,0.,-1.)),0.),1.7));
 return layers*ownT*lobe*opaqueVisibility();
}
void main(){
 float vis=visibility();if(inspectLight>.5){outColor=vec4(vec3(vis),1.);return;}
 if(inspectTransmission>.5){if(kindV<.5){outColor=vec4(0.,0.,0.,1.);return;}vec3 tr=transmission();outColor=vec4(vec3(dot(tr,vec3(.2126,.7152,.0722))),1.);return;}
 vec3 n=normalize(normalV),lightDir=normalize(vec3(sunDirection,1.));
 float rawFace=dot(n,lightDir),face=kindV>.5?abs(rawFace):max(0.,rawFace);
 float woodRim=pow(1.-abs(rawFace),2.);
 float diffuse=kindV>.5?.035+face*.04:.14+face*.10+woodRim*.08;
 vec3 shade=vec3(.43,.53,.61),warm=vec3(1.18,1.19,.82);
 vec3 tint=mix(shade,warm,smoothstep(.25,.9,vis*(.35+.65*face)));
 vec3 albedo=max(colorV,vec3(0.));
 vec3 transmitted=vec3(0.);if(kindV>.5&&transmissionOn>.5)transmitted=transmission();
 float direct=kindV>.5?(transmissionOn>.5?vis*(max(rawFace,0.)*.82+.12):vis*(.42+.52*face)):vis*(face*.72+.28);
 if(kindV>.5){
  float mid=1.-smoothstep(.012,.044,abs(uvV.y-.5));
  float side=(.5+.5*sin(uvV.x*43.+floor(uvV.x*9.)*.7))*smoothstep(.16,.34,abs(uvV.y-.5))*(1.-smoothstep(.72,.98,abs(uvV.y-.5)));
  albedo=mix(albedo,albedo*vec3(.72,.78,.59),max(mid*.09,side*.035));
 }else{
  float sweep=sin(uvV.y*54.+sin(uvV.x*12.)*1.7+sin(uvV.x*49.+uvV.y*7.)*.24);
  float ridge=smoothstep(.53,.92,sweep*.5+.5);
  float longGrain=sin(uvV.x*22.+sin(uvV.y*8.)*1.2);
  float barkTone=.94+.075*ridge+.018*longGrain;
  albedo*=barkTone;
  albedo*=mix(vec3(.94,.87,.69),vec3(1.03,1.02,.86),.5+.5*sin(uvV.x*5.+uvV.y*3.));
 }
 vec3 reflected=albedo*tint*(diffuse+direct);
 if(kindV>.5)reflected+=albedo*vec3(1.13,1.18,.69)*transmitted*smoothstep(.05,.45,-rawFace);
 outColor=vec4(clamp(reflected,0.,1.),kindV>.5?1.:0.);
}`;
const FULL_VS=P+`out vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const SKY_FS=P+`in vec2 uv;uniform float inspectLight,inspectTransmission;out vec4 color;void main(){vec3 c=mix(vec3(.004,.235,.37),vec3(.025,.39,.51),smoothstep(0.,1.,uv.y));if(inspectLight>.5)c=vec3(dot(c,vec3(.2126,.7152,.0722)));if(inspectTransmission>.5)c=vec3(0.);color=vec4(c,1.);}`;
const BLUR_FS=P+`uniform sampler2D src;uniform vec2 stepUV;uniform float extractHighlights;in vec2 uv;out vec4 color;
float brightExtract(vec4 s){float y=dot(s.rgb,vec3(.2126,.7152,.0722));return max(y-.22,0.)*smoothstep(.18,.55,y)*s.a;}
void main(){vec4 c=texture(src,uv)*.227027;c+=(texture(src,uv+stepUV*1.384615)+texture(src,uv-stepUV*1.384615))*.316216;c+=(texture(src,uv+stepUV*3.230769)+texture(src,uv-stepUV*3.230769))*.070270;if(extractHighlights>.5)c.a=brightExtract(texture(src,uv))*.227027+(brightExtract(texture(src,uv+stepUV*1.384615))+brightExtract(texture(src,uv-stepUV*1.384615)))*.316216+(brightExtract(texture(src,uv+stepUV*3.230769))+brightExtract(texture(src,uv-stepUV*3.230769)))*.070270;color=c;}`;
const FINISH_FS=P+`
uniform sampler2D scene,blurred;uniform float inspectView,haloOn,haloStrength;in vec2 uv;out vec4 color;
const vec3 L=vec3(.2126,.7152,.0722);
vec3 lab(vec3 c){vec3 m=pow(max(mat3(.4122214708,.2119034982,.0883024619,.5363325363,.6806995451,.2817188376,.0514459929,.1073964619,.6299787005)*c,vec3(0.)),vec3(1./3.));return mat3(.2104542553,1.9779984951,.0259040371,.793617785,-2.428592205,.7827717662,-.0040720468,.4505937099,-.808675766)*m;}
vec3 rgb(vec3 c){vec3 m=mat3(1.,1.,1.,.3963377774,-.1055613458,-.0894841775,.2158037573,-.0638541728,-1.291485548)*c;m=m*m*m;return mat3(4.0767416621,-1.2684380046,-.0041960863,-3.3077115913,2.6097574011,-.7034186147,.2309699292,-.3413193965,1.707614701)*m;}
vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
void main(){
 vec4 source=texture(scene,uv);vec3 c=source.rgb;if(inspectView>.5){float v=dot(c,L);color=vec4(vec3(v),1.);return;}vec4 blur=texture(blurred,uv);float lum=dot(c,L);
 float sh=1.-smoothstep(.05,.48,dot(blur.rgb,L));vec3 cool=vec3(.49,.58,.66),warm=vec3(1.02,1.08,.86);
 cool*=lum/max(dot(cool,L),.001);warm*=lum/max(dot(warm,L),.001);
 vec3 tint=rgb(mix(lab(warm),lab(cool),sh*.35));tint*=lum/max(dot(tint,L),.001);
 c=mix(c,tint,.09);if(haloOn>.5&&source.a>0.){vec3 haloColor=mix(blur.rgb/max(dot(blur.rgb,L),.05),vec3(1.12,1.08,.72),.6);c+=haloColor*blur.a*haloStrength*source.a;}
 float afterLum=dot(c,L);if(afterLum>.65){float excess=afterLum-.65;float rolled=.65+.35*(1.-exp(-excess/.35));c*=rolled/max(afterLum,.001);}
 float gray=dot(c,L);c=srgb(mix(vec3(gray),c,.8));
 color=vec4(clamp(c,0.,1.),1.);
}`;

export async function createRenderer(canvas, mesh, compact = false) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'});
  if(!gl)throw new Error('WebGL2 unavailable; use the static canopy image.');
  if(!mesh||!(mesh.vertices instanceof Float32Array)||mesh.stride!==16||!(mesh.leafInstances instanceof Float32Array)||mesh.leafInstances.length%12!==0)throw new TypeError('Expected wood vertices plus 12-float leaf instances.');
  const programs=[],buffers=[],textures=[],arrays=[],frames=[],renderbuffers=[];
  const dispose=()=>{programs.forEach(x=>gl.deleteProgram(x));buffers.forEach(x=>gl.deleteBuffer(x));textures.forEach(x=>gl.deleteTexture(x));arrays.forEach(x=>gl.deleteVertexArray(x));frames.forEach(x=>gl.deleteFramebuffer(x));renderbuffers.forEach(x=>gl.deleteRenderbuffer(x));};
  try{
    function makeProgram(vs,fs){
      const p=gl.createProgram();programs.push(p);const shaders=[];
      try{[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]].forEach(([type,src])=>{const s=gl.createShader(type);shaders.push(s);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s)||'Shader compile failed');gl.attachShader(p,s);});
        gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p)||'Shader link failed');
      }finally{shaders.forEach(s=>gl.deleteShader(s));}
      const locs=new Map(),loc=n=>{if(!locs.has(n))locs.set(n,gl.getUniformLocation(p,n));return locs.get(n);};
      return {use:()=>gl.useProgram(p),f:(n,v)=>gl.uniform1f(loc(n),v),i:(n,v)=>gl.uniform1i(loc(n),v),v:(n,x,y)=>gl.uniform2f(loc(n),x,y)};
    }
    const vao=()=>{const v=gl.createVertexArray();arrays.push(v);gl.bindVertexArray(v);return v;};
    const tex=(filter=gl.LINEAR)=>{const t=gl.createTexture();textures.push(t);gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;};
    const fb=()=>{const f=gl.createFramebuffer();frames.push(f);return f;};
    function target(w=1,h=1){const image=tex();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);const frame=fb();gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,image,0);gl.drawBuffers([gl.COLOR_ATTACHMENT0]);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Canopy color framebuffer unavailable');return{image,frame,width:w,height:h};}
    const maxSamples=Math.max(1,gl.getParameter(gl.MAX_SAMPLES)||1),samples=Math.min(compact?2:4,maxSamples);
    function multisampleTarget(w,h){
      const frame=fb(),color=gl.createRenderbuffer(),depth=gl.createRenderbuffer();renderbuffers.push(color,depth);
      gl.bindRenderbuffer(gl.RENDERBUFFER,color);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.RGBA8,w,h);
      gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.DEPTH_COMPONENT24,w,h);
      gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,color);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Canopy multisample framebuffer unavailable');
      return{frame,color,depth,width:w,height:h};
    }
    const shadowProgram=makeProgram(SHADOW_VS,DEPTH_FS),canopyProgram=makeProgram(CANOPY_VS,CANOPY_FS);
    const leafShadowProgram=makeProgram(LEAF_VS,DEPTH_FS),leafCanopyProgram=makeProgram(LEAF_VS,CANOPY_FS),opticalProgram=makeProgram(LEAF_VS,OPTICAL_FS);
    const skyProgram=makeProgram(FULL_VS,SKY_FS),blurProgram=makeProgram(FULL_VS,BLUR_FS),finishProgram=makeProgram(FULL_VS,FINISH_FS);
    const meshVao=vao(),vb=gl.createBuffer();buffers.push(vb);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
    [[0,3,0],[1,3,12],[2,2,24],[3,4,32],[4,3,48],[5,1,60]].forEach(([i,size,offset])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,64,offset);});
    const vertexCount=mesh.vertices.length/16,leafCount=mesh.leafInstances.length/12;
    const leafVao=vao(),leafBuffer=gl.createBuffer();buffers.push(leafBuffer);gl.bindBuffer(gl.ARRAY_BUFFER,leafBuffer);gl.bufferData(gl.ARRAY_BUFFER,mesh.leafInstances,gl.STATIC_DRAW);
    [[0,0],[1,16],[2,32]].forEach(([location,offset])=>{gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,4,gl.FLOAT,false,48,offset);gl.vertexAttribDivisor(location,1);});
    const fullVao=vao();
    const shadowSize=Math.min(compact?1024:2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));
    const shadow=tex(gl.NEAREST);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT32F,shadowSize,shadowSize,0,gl.DEPTH_COMPONENT,gl.FLOAT,null);
    const shadowFrame=fb();gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFrame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadow,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Canopy shadow framebuffer unavailable');
    const transportSize=Math.min(compact?256:512,gl.getParameter(gl.MAX_TEXTURE_SIZE));
    const opaqueDepth=tex(gl.NEAREST);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT32F,transportSize,transportSize,0,gl.DEPTH_COMPONENT,gl.FLOAT,null);
    const opaqueFrame=fb();gl.bindFramebuffer(gl.FRAMEBUFFER,opaqueFrame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,opaqueDepth,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Canopy opaque depth framebuffer unavailable');
    const opticalDepth=tex(gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,transportSize,transportSize,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    const opticalFrame=fb();gl.bindFramebuffer(gl.FRAMEBUFFER,opticalFrame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,opticalDepth,0);gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Canopy optical depth framebuffer unavailable');
    const scene=target(1,1),msaa=multisampleTarget(1,1),blurX=target(),blurY=target();
    const resizeTarget=(t,w,h)=>{if(t.width===w&&t.height===h)return;t.width=w;t.height=h;gl.bindTexture(gl.TEXTURE_2D,t.image);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindFramebuffer(gl.FRAMEBUFFER,t.frame);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Resized canopy framebuffer unavailable');};
    const resizeMsaa=(t,w,h)=>{if(t.width===w&&t.height===h)return;t.width=w;t.height=h;gl.bindRenderbuffer(gl.RENDERBUFFER,t.color);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.RGBA8,w,h);gl.bindRenderbuffer(gl.RENDERBUFFER,t.depth);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.DEPTH_COMPONENT24,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,t.frame);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Resized multisample canopy framebuffer unavailable');};
    const bind=(unit,t)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);};
    const sun=[.35,.45],extent=[3,4],top=7;
    const stats={vertices:vertexCount+leafCount*21,woodVertices:vertexCount,meshBytes:mesh.vertices.byteLength+mesh.leafInstances.byteLength,leaves:leafCount,stems:mesh.stems||0,branchHash:mesh.branchHash||null,shadowSize,transportSize,samples,paperBytes:0,opticalSize:transportSize,transportBytes:transportSize*transportSize*8,get renderBytes(){return scene.width*scene.height*4+blurX.width*blurX.height*4+blurY.width*blurY.height*4+msaa.width*msaa.height*samples*8+shadowSize*shadowSize*4+transportSize*transportSize*8;},get glError(){return gl.getError();}};
    function render(time,options={}){
      const wind=options.wind==null?1:options.wind,shadows=options.shadows!==false,transmission=options.transmission!==false,inspect=options.view==='lighting',inspectTransmission=options.view==='transmission',thicknessScale=options.thicknessScale==null?1:Math.max(0,options.thicknessScale);
      const sun=options.direction||[.35,.45],sunRadius=options.sunRadius==null ? .018 : options.sunRadius;
      const w=Math.max(1,canvas.width),h=Math.max(1,canvas.height),qw=Math.max(1,Math.ceil(w/4)),qh=Math.max(1,Math.ceil(h/4));
      resizeTarget(scene,w,h);resizeMsaa(msaa,w,h);resizeTarget(blurX,qw,qh);resizeTarget(blurY,qw,qh);
      if(shadows){gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFrame);gl.viewport(0,0,shadowSize,shadowSize);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.depthMask(true);gl.disable(gl.BLEND);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);
        shadowProgram.use();shadowProgram.f('uTime',time);shadowProgram.f('uWind',wind);shadowProgram.f('canopyTop',top);shadowProgram.v('sunDirection',...sun);shadowProgram.v('shadowExtent',...extent);gl.bindVertexArray(meshVao);gl.drawArrays(gl.TRIANGLES,0,vertexCount);
        if(leafCount){leafShadowProgram.use();leafShadowProgram.f('uTime',time);leafShadowProgram.f('uWind',wind);leafShadowProgram.f('shadowPass',1);leafShadowProgram.f('canopyTop',top);leafShadowProgram.v('sunDirection',...sun);leafShadowProgram.v('shadowExtent',...extent);gl.bindVertexArray(leafVao);gl.drawArraysInstanced(gl.TRIANGLES,0,21,leafCount);}}
      gl.bindFramebuffer(gl.FRAMEBUFFER,opaqueFrame);gl.viewport(0,0,transportSize,transportSize);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.depthMask(true);gl.disable(gl.BLEND);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);
      shadowProgram.use();shadowProgram.f('uTime',time);shadowProgram.f('uWind',wind);shadowProgram.f('canopyTop',top);shadowProgram.v('sunDirection',...sun);shadowProgram.v('shadowExtent',...extent);gl.bindVertexArray(meshVao);gl.drawArrays(gl.TRIANGLES,0,vertexCount);
      gl.bindFramebuffer(gl.FRAMEBUFFER,opticalFrame);gl.viewport(0,0,transportSize,transportSize);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.blendFunc(gl.ONE,gl.ONE);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      if(leafCount){opticalProgram.use();opticalProgram.f('uTime',time);opticalProgram.f('uWind',wind);opticalProgram.f('shadowPass',1);opticalProgram.f('canopyTop',top);opticalProgram.v('sunDirection',...sun);opticalProgram.v('shadowExtent',...extent);opticalProgram.f('thicknessScale',thicknessScale);gl.bindVertexArray(leafVao);gl.drawArraysInstanced(gl.TRIANGLES,0,21,leafCount);}
      gl.disable(gl.BLEND);gl.depthMask(true);
      gl.bindFramebuffer(gl.FRAMEBUFFER,msaa.frame);gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.depthMask(true);gl.clearColor(0,0,0,1);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      skyProgram.use();skyProgram.f('inspectLight',inspect?1:0);skyProgram.f('inspectTransmission',inspectTransmission?1:0);gl.bindVertexArray(fullVao);gl.drawArrays(gl.TRIANGLES,0,3);
      gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.depthMask(true);gl.disable(gl.BLEND);canopyProgram.use();canopyProgram.f('uTime',time);canopyProgram.f('uWind',wind);
      canopyProgram.f('canopyTop',top);canopyProgram.f('sunRadius',sunRadius);canopyProgram.f('shadowSize',shadowSize);canopyProgram.f('shadows',shadows?1:0);canopyProgram.f('inspectLight',inspect?1:0);
      canopyProgram.v('sunDirection',...sun);canopyProgram.v('shadowExtent',...extent);canopyProgram.i('shadowDepth',0);canopyProgram.i('opaqueDepth',1);canopyProgram.i('opticalDepth',2);canopyProgram.f('transportSize',transportSize);canopyProgram.f('transmissionOn',transmission?1:0);canopyProgram.f('thicknessScale',thicknessScale);canopyProgram.f('inspectTransmission',inspectTransmission?1:0);bind(0,shadow);bind(1,opaqueDepth);bind(2,opticalDepth);
      gl.bindVertexArray(meshVao);gl.drawArrays(gl.TRIANGLES,0,vertexCount);
      if(leafCount){leafCanopyProgram.use();leafCanopyProgram.f('uTime',time);leafCanopyProgram.f('uWind',wind);leafCanopyProgram.f('shadowPass',0);leafCanopyProgram.f('canopyTop',top);leafCanopyProgram.f('sunRadius',sunRadius);leafCanopyProgram.f('shadowSize',shadowSize);leafCanopyProgram.f('shadows',shadows?1:0);leafCanopyProgram.f('inspectLight',inspect?1:0);
        leafCanopyProgram.v('sunDirection',...sun);leafCanopyProgram.v('shadowExtent',...extent);leafCanopyProgram.i('shadowDepth',0);leafCanopyProgram.i('opaqueDepth',1);leafCanopyProgram.i('opticalDepth',2);leafCanopyProgram.f('transportSize',transportSize);leafCanopyProgram.f('transmissionOn',transmission?1:0);leafCanopyProgram.f('thicknessScale',thicknessScale);leafCanopyProgram.f('inspectTransmission',inspectTransmission?1:0);bind(0,shadow);bind(1,opaqueDepth);bind(2,opticalDepth);gl.bindVertexArray(leafVao);gl.drawArraysInstanced(gl.TRIANGLES,0,21,leafCount);}
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,msaa.frame);gl.readBuffer(gl.COLOR_ATTACHMENT0);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,scene.frame);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
      gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.bindVertexArray(fullVao);gl.viewport(0,0,qw,qh);gl.bindFramebuffer(gl.FRAMEBUFFER,blurX.frame);
      blurProgram.use();blurProgram.i('src',0);blurProgram.f('extractHighlights',inspect||inspectTransmission?0:1);blurProgram.v('stepUV',2.5/qw,0);bind(0,scene.image);gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindFramebuffer(gl.FRAMEBUFFER,blurY.frame);blurProgram.f('extractHighlights',0);blurProgram.v('stepUV',0,2.5/qh);bind(0,blurX.image);gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);finishProgram.use();finishProgram.i('scene',0);finishProgram.i('blurred',1);
      finishProgram.f('inspectView',inspect||inspectTransmission?1:0);finishProgram.f('haloOn',options.halo===false?0:1);finishProgram.f('haloStrength',options.haloStrength==null?1.5:Math.max(0,options.haloStrength));bind(0,scene.image);bind(1,blurY.image);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null);gl.depthMask(true);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindVertexArray(null);
    return{render,dispose,stats};
  }catch(error){dispose();throw error;}
}
