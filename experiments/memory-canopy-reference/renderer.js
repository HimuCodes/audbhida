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
uniform sampler2D shadowDepth;uniform vec2 sunDirection,shadowExtent;
uniform float canopyTop,sunRadius,shadowSize,shadows,inspectLight;
in vec3 world,normalV,colorV;in vec2 uvV;flat in float kindV;out vec4 outColor;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 disk(int i,int n,float a){float t=float(i)*2.39996323+a;return vec2(cos(t),sin(t))*sqrt((float(i)+.5)/float(n));}
float depthAt(vec2 uv){if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return 1.;return texture(shadowDepth,uv).r;}
float visibility(){
 vec2 uv=(world.xy-sunDirection*world.z)/(2.*shadowExtent)+.5;float receiver=1.-world.z/canopyTop-.00029;
 if(shadows<.5)return 1.;
 if(sunRadius<.00001)return step(receiver,depthAt(uv));
 float angle=hash(floor(uv*shadowSize))*6.2831853;
 vec2 search=sunRadius*max(0.,canopyTop-world.z)/(2.*shadowExtent);
 float sum=0.,count=0.;
 for(int i=0;i<16;i++){float d=depthAt(uv+disk(i,16,angle)*search);if(d<receiver){sum+=d;count+=1.;}}
 if(count<.5)return 1.;
 float blockerZ=(1.-sum/count)*canopyTop;
 vec2 r=max(vec2(.65/shadowSize),sunRadius*max(0.,blockerZ-world.z)/(2.*shadowExtent));
 float v=0.;for(int j=0;j<24;j++)v+=step(receiver,depthAt(uv+disk(j,24,angle)*r));return v/24.;
}
void main(){
 float vis=visibility();if(inspectLight>.5){outColor=vec4(vec3(vis),1.);return;}
 vec3 n=normalize(normalV),lightDir=normalize(vec3(sunDirection,1.));
 float rawFace=dot(n,lightDir),face=kindV>.5?abs(rawFace):max(0.,rawFace);
 float woodRim=pow(1.-abs(rawFace),2.);
 float diffuse=kindV>.5?.065+face*.12:.14+face*.10+woodRim*.08;
 vec3 shade=vec3(.43,.53,.61),warm=vec3(1.18,1.19,.82);
 vec3 tint=mix(shade,warm,smoothstep(.25,.9,vis*(.35+.65*face)));
 vec3 albedo=max(colorV,vec3(0.));
 float direct=kindV>.5?vis*(.42+.52*face):vis*(face*.72+.28);
 if(kindV>.5){
  float mid=1.-smoothstep(.012,.044,abs(uvV.y-.5));
  float side=(.5+.5*sin(uvV.x*43.+floor(uvV.x*9.)*.7))*smoothstep(.16,.34,abs(uvV.y-.5))*(1.-smoothstep(.72,.98,abs(uvV.y-.5)));
  albedo=mix(albedo,albedo*vec3(.72,.78,.59),max(mid*.09,side*.035));
  albedo*=.98+.025*hash(floor(uvV*vec2(76.,58.)));
 }else{
  float sweep=sin(uvV.y*54.+sin(uvV.x*12.)*1.7+sin(uvV.x*49.+uvV.y*7.)*.24);
  float ridge=smoothstep(.53,.92,sweep*.5+.5);
  float longGrain=sin(uvV.x*22.+sin(uvV.y*8.)*1.2);
  float barkTone=.94+.075*ridge+.018*longGrain;
  albedo*=barkTone;
  albedo*=mix(vec3(.94,.87,.69),vec3(1.03,1.02,.86),.5+.5*sin(uvV.x*5.+uvV.y*3.));
 }
 outColor=vec4(clamp(albedo*tint*(diffuse+direct),0.,1.),1.);
}`;
const FULL_VS=P+`out vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const SKY_FS=P+`in vec2 uv;uniform float inspectLight;out vec4 color;void main(){vec3 c=mix(vec3(.004,.235,.37),vec3(.025,.39,.51),smoothstep(0.,1.,uv.y));if(inspectLight>.5)c=vec3(dot(c,vec3(.2126,.7152,.0722)));color=vec4(c,1.);}`;
const BLUR_FS=P+`uniform sampler2D src;uniform vec2 stepUV;in vec2 uv;out vec4 color;
void main(){vec3 c=texture(src,uv).rgb*.227027;c+=(texture(src,uv+stepUV*1.384615).rgb+texture(src,uv-stepUV*1.384615).rgb)*.316216;c+=(texture(src,uv+stepUV*3.230769).rgb+texture(src,uv-stepUV*3.230769).rgb)*.070270;color=vec4(c,1.);}`;
const FINISH_FS=P+`
uniform sampler2D scene,blurred,paper;uniform float paperOn,inspectView;in vec2 uv;out vec4 color;
const vec3 L=vec3(.2126,.7152,.0722);
vec3 lab(vec3 c){vec3 m=pow(max(mat3(.4122214708,.2119034982,.0883024619,.5363325363,.6806995451,.2817188376,.0514459929,.1073964619,.6299787005)*c,vec3(0.)),vec3(1./3.));return mat3(.2104542553,1.9779984951,.0259040371,.793617785,-2.428592205,.7827717662,-.0040720468,.4505937099,-.808675766)*m;}
vec3 rgb(vec3 c){vec3 m=mat3(1.,1.,1.,.3963377774,-.1055613458,-.0894841775,.2158037573,-.0638541728,-1.291485548)*c;m=m*m*m;return mat3(4.0767416621,-1.2684380046,-.0041960863,-3.3077115913,2.6097574011,-.7034186147,.2309699292,-.3413193965,1.707614701)*m;}
float soft(float b,float s){return s<.5?b-(1.-2.*s)*b*(1.-b):b+(2.*s-1.)*(sqrt(max(b,0.))-b);}
vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
void main(){
 vec3 c=texture(scene,uv).rgb;if(inspectView>.5){float v=dot(c,L);color=vec4(vec3(v),1.);return;}float lum=dot(c,L),blur=dot(texture(blurred,uv).rgb,L);
 float sh=1.-smoothstep(.05,.48,blur);vec3 cool=vec3(.49,.58,.66),warm=vec3(1.02,1.08,.86);
 cool*=lum/max(dot(cool,L),.001);warm*=lum/max(dot(warm,L),.001);
 vec3 tint=rgb(mix(lab(warm),lab(cool),sh*.35));tint*=lum/max(dot(tint,L),.001);
 c=mix(c,tint,.09);float gray=dot(c,L);c=srgb(mix(vec3(gray),c,.8));
 if(paperOn>.5){float g=mix(.5,texture(paper,uv).r,.28);c=vec3(soft(c.r,g),soft(c.g,g),soft(c.b,g));}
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
    const leafShadowProgram=makeProgram(LEAF_VS,DEPTH_FS),leafCanopyProgram=makeProgram(LEAF_VS,CANOPY_FS);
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
    const pw=900,ph=1200,paperData=new Uint8Array(pw*ph);let state=0x6D2B79F5;
    function paperRandom(){state=state+0x6D2B79F5|0;let t=state;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;}
    for(let i=0;i<paperData.length;i++)paperData[i]=128+Math.floor(paperRandom()*91)-45;
    const paperTexture=tex();gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,pw,ph,0,gl.RED,gl.UNSIGNED_BYTE,paperData);
    const scene=target(1,1),msaa=multisampleTarget(1,1),blurX=target(),blurY=target();
    const resizeTarget=(t,w,h)=>{if(t.width===w&&t.height===h)return;t.width=w;t.height=h;gl.bindTexture(gl.TEXTURE_2D,t.image);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindFramebuffer(gl.FRAMEBUFFER,t.frame);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Resized canopy framebuffer unavailable');};
    const resizeMsaa=(t,w,h)=>{if(t.width===w&&t.height===h)return;t.width=w;t.height=h;gl.bindRenderbuffer(gl.RENDERBUFFER,t.color);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.RGBA8,w,h);gl.bindRenderbuffer(gl.RENDERBUFFER,t.depth);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.DEPTH_COMPONENT24,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,t.frame);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Resized multisample canopy framebuffer unavailable');};
    const bind=(unit,t)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);};
    const sun=[.35,.45],extent=[3,4],top=7;
    const stats={vertices:vertexCount+leafCount*21,woodVertices:vertexCount,meshBytes:mesh.vertices.byteLength+mesh.leafInstances.byteLength,leaves:leafCount,stems:mesh.stems||0,branchHash:mesh.branchHash||null,shadowSize,samples,paperBytes:paperData.byteLength,get renderBytes(){return scene.width*scene.height*4+blurX.width*blurX.height*4+blurY.width*blurY.height*4+msaa.width*msaa.height*samples*8+shadowSize*shadowSize*4+paperData.byteLength;},get glError(){return gl.getError();}};
    function render(time,options={}){
      const wind=options.wind==null?1:options.wind,shadows=options.shadows!==false,paper=options.paper!==false,inspect=options.view==='lighting';
      const sun=options.direction||[.35,.45],sunRadius=options.sunRadius==null ? .018 : options.sunRadius;
      const w=Math.max(1,canvas.width),h=Math.max(1,canvas.height),qw=Math.max(1,Math.ceil(w/4)),qh=Math.max(1,Math.ceil(h/4));
      resizeTarget(scene,w,h);resizeMsaa(msaa,w,h);resizeTarget(blurX,qw,qh);resizeTarget(blurY,qw,qh);
      if(shadows){gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFrame);gl.viewport(0,0,shadowSize,shadowSize);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.depthMask(true);gl.disable(gl.BLEND);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);
        shadowProgram.use();shadowProgram.f('uTime',time);shadowProgram.f('uWind',wind);shadowProgram.f('canopyTop',top);shadowProgram.v('sunDirection',...sun);shadowProgram.v('shadowExtent',...extent);gl.bindVertexArray(meshVao);gl.drawArrays(gl.TRIANGLES,0,vertexCount);
        if(leafCount){leafShadowProgram.use();leafShadowProgram.f('uTime',time);leafShadowProgram.f('uWind',wind);leafShadowProgram.f('shadowPass',1);leafShadowProgram.f('canopyTop',top);leafShadowProgram.v('sunDirection',...sun);leafShadowProgram.v('shadowExtent',...extent);gl.bindVertexArray(leafVao);gl.drawArraysInstanced(gl.TRIANGLES,0,21,leafCount);}}
      gl.bindFramebuffer(gl.FRAMEBUFFER,msaa.frame);gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.depthMask(true);gl.clearColor(0,0,0,1);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      skyProgram.use();skyProgram.f('inspectLight',inspect?1:0);gl.bindVertexArray(fullVao);gl.drawArrays(gl.TRIANGLES,0,3);
      gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.depthMask(true);gl.disable(gl.BLEND);canopyProgram.use();canopyProgram.f('uTime',time);canopyProgram.f('uWind',wind);
      canopyProgram.f('canopyTop',top);canopyProgram.f('sunRadius',sunRadius);canopyProgram.f('shadowSize',shadowSize);canopyProgram.f('shadows',shadows?1:0);canopyProgram.f('inspectLight',inspect?1:0);
      canopyProgram.v('sunDirection',...sun);canopyProgram.v('shadowExtent',...extent);canopyProgram.i('shadowDepth',0);bind(0,shadow);
      gl.bindVertexArray(meshVao);gl.drawArrays(gl.TRIANGLES,0,vertexCount);
      if(leafCount){leafCanopyProgram.use();leafCanopyProgram.f('uTime',time);leafCanopyProgram.f('uWind',wind);leafCanopyProgram.f('shadowPass',0);leafCanopyProgram.f('canopyTop',top);leafCanopyProgram.f('sunRadius',sunRadius);leafCanopyProgram.f('shadowSize',shadowSize);leafCanopyProgram.f('shadows',shadows?1:0);leafCanopyProgram.f('inspectLight',inspect?1:0);
        leafCanopyProgram.v('sunDirection',...sun);leafCanopyProgram.v('shadowExtent',...extent);leafCanopyProgram.i('shadowDepth',0);bind(0,shadow);gl.bindVertexArray(leafVao);gl.drawArraysInstanced(gl.TRIANGLES,0,21,leafCount);}
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,msaa.frame);gl.readBuffer(gl.COLOR_ATTACHMENT0);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,scene.frame);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
      gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.bindVertexArray(fullVao);gl.viewport(0,0,qw,qh);gl.bindFramebuffer(gl.FRAMEBUFFER,blurX.frame);
      blurProgram.use();blurProgram.i('src',0);blurProgram.v('stepUV',.75/qw,0);bind(0,scene.image);gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindFramebuffer(gl.FRAMEBUFFER,blurY.frame);blurProgram.v('stepUV',0,.75/qh);bind(0,blurX.image);gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);finishProgram.use();finishProgram.i('scene',0);finishProgram.i('blurred',1);finishProgram.i('paper',2);finishProgram.f('paperOn',paper?1:0);
      finishProgram.f('inspectView',inspect?1:0);bind(0,scene.image);bind(1,blurY.image);bind(2,paperTexture);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null);gl.depthMask(true);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindVertexArray(null);
    return{render,dispose,stats};
  }catch(error){dispose();throw error;}
}
