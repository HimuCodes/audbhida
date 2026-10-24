import {projectWaterPoint} from './water-picking';
import {random} from './signal/prng';

// Water and camera follow Fara Yan's Sparkles: https://farayan.me/sparkles.
// Local WebGL2 port, without the React/Three runtime or the heavy halftone finish.
const vertex=`#version 300 es
in vec2 position;
void main(){gl_Position=vec4(position,0.,1.);}
`;
const fragment=`#version 300 es
precision highp float;
out vec4 color;
uniform vec2 resolution;
uniform float time;
uniform vec3 sunDirection;
uniform sampler2D noiseField;
uniform int inspect;
uniform vec3 ripples[3];
uniform int rippleCount;

const float waveHeight=2.7;
const float waveScale=.08;
const vec3 eye=vec3(-2.22,20.84,11.94);
const vec3 aim=vec3(-3.68,7.85,-4.34);
const mat2 rotation=mat2(-.9999987,.00159265,-.00159265,-.9999987);

float noise(vec2 p){
  vec2 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  float a=texelFetch(noiseField,ivec2(cell)&255,0).r;
  float b=texelFetch(noiseField,(ivec2(cell)+ivec2(1,0))&255,0).r;
  float c=texelFetch(noiseField,(ivec2(cell)+ivec2(0,1))&255,0).r;
  float d=texelFetch(noiseField,(ivec2(cell)+ivec2(1,1))&255,0).r;
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y)-.5;
}
float rippleHeight(vec2 p){
  float height=0.;
  for(int i=0;i<3;i++){
    if(i>=rippleCount)break;
    float age=ripples[i].z;
    if(age<0.||age>=2.)continue;
    float radius=length(p-ripples[i].xy),wave=radius-age*4.;
    float envelope=exp(-wave*wave/1.4)*exp(-age*1.3)
      *smoothstep(0.,.06,age)*(1.-smoothstep(1.5,2.,age));
    height+=.14*cos(wave*4.)*envelope;
  }
  return height;
}
float waterHeight(vec2 p,int octaves){
  float disturbance=rippleHeight(p);
  p*=waveScale;
  float sum=0.,frequency=1.,amplitude=1.;
  for(int i=0;i<7;i++){
    if(i>=octaves)break;
    sum+=noise(frequency*(p+time*.06*float(10-i)))*amplitude;
    frequency*=1.75;amplitude*=.5;p=rotation*p;
  }
  return sum*waveHeight+disturbance;
}
float intersection(vec3 ray){
  float distance=(waveHeight*1.1-eye.y)/ray.y;
  float previous=distance;
  for(int i=0;i<24;i++){
    vec3 point=eye+ray*distance;
    float gap=point.y-waterHeight(point.xz,3);
    if(gap<.01){
      float low=previous,high=distance;
      for(int j=0;j<6;j++){
        float mid=(low+high)*.5;vec3 p=eye+ray*mid;
        if(p.y<waterHeight(p.xz,3))high=mid;else low=mid;
      }
      return (low+high)*.5;
    }
    previous=distance;distance+=max(gap*.5,.1+distance*.01);
  }
  return distance;
}
vec3 normal(vec3 p,float distance){
  float epsilon=max(.003,.05/resolution.y*pow(distance,1.55));
  float x=waterHeight(p.xz-vec2(epsilon,0.),7)-waterHeight(p.xz+vec2(epsilon,0.),7);
  float z=waterHeight(p.xz-vec2(0.,epsilon),7)-waterHeight(p.xz+vec2(0.,epsilon),7);
  return normalize(vec3(x,2.*epsilon,z));
}
vec3 sky(vec3 ray){
  // Night sky: ink zenith, cold porcelain horizon, a small cobalt-lifted moon.
  vec3 zenith=mix(vec3(.095,.132,.2),vec3(.028,.042,.075),smoothstep(0.,.8,max(ray.y,0.)));
  vec3 atmosphere=mix(vec3(.94,.96,.985),zenith,smoothstep(-.02,.15,ray.y));
  float alignment=max(dot(ray,sunDirection),0.);
  return atmosphere+vec3(.88,.92,.99)*(pow(alignment,256.)*2.+pow(alignment,8.)*.3);
}
vec3 tone(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 uv=gl_FragCoord.xy/resolution;
  vec2 screen=uv*2.-1.;screen.x*=resolution.x/resolution.y;
  vec3 forward=normalize(aim-eye),right=normalize(cross(forward,vec3(0.,1.,0.))),up=cross(right,forward);
  vec3 ray=normalize(forward+(right*screen.x+up*screen.y)*.5773503);
  float distance=intersection(ray);
  vec3 p=eye+ray*distance,n=normal(p,distance),view=-ray;
  float fresnel=.02+.98*pow(1.-max(dot(n,view),0.),5.);
  float crest=clamp(p.y/waveHeight+.5,0.,1.);
  // Moonwater colours (linear light): ink body, cobalt signal through the crests, paper-cold glints.
  vec3 depth=vec3(.0198,.0459,.0886),surface=vec3(.0115,.0283,.0622);
  vec3 base=mix(depth,surface,crest);
  vec3 diffuse=base*(.45+.55*max(dot(n,sunDirection),0.));
  float scattering=pow(max(dot(view,normalize(-sunDirection+n*.3)),0.),4.)*1.1*crest;
  vec3 transmitted=vec3(.0268,.104,.56)*scattering;
  vec3 reflected=sky(reflect(ray,n));
  vec3 halfway=normalize(sunDirection+view);
  float glint=pow(max(dot(n,halfway),0.),256.);
  // Rain of faint stars inside the moon path: fixed world cells, gentle pulse.
  float trail=pow(max(dot(n,halfway),0.),64.);
  float star=texelFetch(noiseField,ivec2(p.xz*19.)&255,0).r;
  float twinkle=.5+.5*sin(time*1.9+star*80.);
  vec3 moonlight=vec3(.87,.91,.97)*(glint*2.4+trail*star*twinkle*.85);
  vec3 radiance=mix(diffuse+transmitted,reflected,fresnel)+moonlight;
  // Diagnostic views use the same computed geometry and light, never a bitmap.
  if(inspect==1)radiance=n*.5+.5;
  if(inspect==2)radiance=vec3(glint);
  if(inspect==3)radiance=mix(diffuse+transmitted,reflected,fresnel);
  vec3 print=pow(tone(radiance),vec3(1./2.2));
  // A narrow paper edge, like the reference, with the actual water intact inside.
  float edge=smoothstep(0.,.035,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
  color=vec4(mix(vec3(248.,247.,245.)/255.,print,edge),1.);
}
`;

export interface WaterSurface {
  render(time:number,lightX?:number,lightY?:number,inspect?:number):void;
  disturb(u:number,v:number,time:number,still?:boolean):void;
  resize():void;
  dispose():void;
}

/** Ray-intersected water, finite-difference normals and a low directional moon. */
export function createWaterSurface(canvas:HTMLCanvasElement):WaterSurface|null{
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'low-power',preserveDrawingBuffer:true});
  if(!gl)return null;
  const shaders:WebGLShader[]=[];
  let program:WebGLProgram|null=null,buffer:WebGLBuffer|null=null,texture:WebGLTexture|null=null;
  const dispose=()=>{if(buffer)gl.deleteBuffer(buffer);if(texture)gl.deleteTexture(texture);if(program)gl.deleteProgram(program);shaders.forEach(shader=>gl.deleteShader(shader));};
  try{
    for(const [type,source]of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]as const){
      const shader=gl.createShader(type);if(!shader)throw new Error('Water shader unavailable');
      shaders.push(shader);gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader)??'Water shader compile failed');
    }
    program=gl.createProgram();if(!program)throw new Error('Water program unavailable');
    shaders.forEach(shader=>gl.attachShader(program!,shader));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Water program could not link');
    gl.useProgram(program);buffer=gl.createBuffer();texture=gl.createTexture();if(!buffer||!texture)throw new Error('Water buffer unavailable');
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const position=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
    const rng=random('hero-water:sparkles'),noise=new Uint8Array(256*256);for(let i=0;i<noise.length;i++)noise[i]=Math.floor(rng()*256);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,noise);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    const timeLocation=gl.getUniformLocation(program,'time'),resolutionLocation=gl.getUniformLocation(program,'resolution'),sunLocation=gl.getUniformLocation(program,'sunDirection'),inspectLocation=gl.getUniformLocation(program,'inspect');
    gl.uniform1i(gl.getUniformLocation(program,'noiseField'),0);
    const rippleLocation=gl.getUniformLocation(program,'ripples[0]'),countLocation=gl.getUniformLocation(program,'rippleCount');
    let disturbances:{x:number;z:number;born:number}[]=[];
    const uniforms=new Float32Array(9);
    const disturb=(u:number,v:number,time:number,still=false)=>{
      const point=projectWaterPoint(noise,time,u,v,canvas.width/canvas.height);
      if(still)disturbances=[];
      disturbances=disturbances.filter(r=>(time-r.born)/.48<2);
      if(disturbances.length===3)disturbances.shift();
      disturbances.push({x:point[0],z:point[2],born:time-(still ? .22*.48 : 0)});
    };
    const resize=()=>{
      const box=canvas.parentElement?.getBoundingClientRect(),narrow=matchMedia('(max-width:760px)').matches;
      canvas.width=narrow?288:480;canvas.height=Math.round(canvas.width*(box&&box.width>0?box.height/box.width:431/616));
      gl.viewport(0,0,canvas.width,canvas.height);
    };resize();
    return {resize,dispose,disturb,render:(time,x=0,y=0,inspect=0)=>{
      const azimuth=-2.8-x*.22,elevation=.3+y*.12;
      gl.useProgram(program);gl.uniform1f(timeLocation,time);gl.uniform2f(resolutionLocation,canvas.width,canvas.height);
      gl.uniform3f(sunLocation,Math.cos(elevation)*Math.sin(azimuth),Math.sin(elevation),Math.cos(elevation)*Math.cos(azimuth));
      disturbances=disturbances.filter(r=>(time-r.born)/.48<2);
      uniforms.fill(0);
      disturbances.forEach((r,i)=>{uniforms[i*3]=r.x;uniforms[i*3+1]=r.z;uniforms[i*3+2]=(time-r.born)/.48;});
      gl.uniform3fv(rippleLocation,uniforms);gl.uniform1i(countLocation,disturbances.length);
      gl.uniform1i(inspectLocation,inspect);gl.drawArrays(gl.TRIANGLES,0,3);
    }};
  }catch(error){console.warn('Hero water unavailable:',error);dispose();return null;}
}
