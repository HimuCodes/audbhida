import { stream } from './replay.js';

// Original procedural garden material and canopy. No downloaded images or models.
function surface(seed, size) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const c = canvas.getContext('2d'), r = stream(seed, 'garden-floor-v2');
  c.fillStyle = '#335d39'; c.fillRect(0,0,size,size);
  for(let i=0;i<110000;i++) {
    const x=r()*size,y=r()*size, field=Math.sin(x*.008+y*.005)*Math.cos(y*.01);
    const length=4+r()*20, bend=3+Math.sin(y*.007)*5;
    c.strokeStyle=`hsl(${76+r()*38},${23+r()*30}%,${18+r()*27+field*7}%)`;
    c.lineWidth=.35+r()*1.15;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+bend,y-length*.45,x+bend+2,y-length);c.stroke();
  }
  // Small clover patches carry contact shadows and lit ridges at the same scale as grass.
  for(let i=0;i<500;i++) {
    const x=r()*size,y=r()*size, radius=1.5+r()*3.5;
    for(let j=0;j<3;j++) { const a=j*2.094+r()*.2;
      c.save();c.translate(x+Math.cos(a)*radius,y+Math.sin(a)*radius);c.rotate(a);
      c.shadowColor='#102c20';c.shadowBlur=2;c.shadowOffsetY=2;
      const g=c.createLinearGradient(-radius,0,radius,0);g.addColorStop(0,'#254c31');g.addColorStop(.5,'#679049');g.addColorStop(.55,'#a1b76b');g.addColorStop(1,'#437540');
      c.fillStyle=g;c.beginPath();c.ellipse(0,0,radius*1.3,radius,0,0,Math.PI*2);c.fill();c.restore();
    }
  }
  for(let i=0;i<75;i++) {
    const x=r()*size,y=r()*size, radius=1.5+r()*2.2;
    c.save();c.translate(x,y);c.shadowColor='#152c20';c.shadowBlur=3;c.shadowOffsetY=3;
    for(let j=0;j<5;j++){let a=j*1.256;c.fillStyle=i%4===0?'#c7b1c9':i%3===0?'#d59b91':'#e4e4bd';c.beginPath();c.ellipse(Math.cos(a)*radius,Math.sin(a)*radius,radius,radius*.7,a,0,6.283);c.fill();}
    c.fillStyle='#d9bc66';c.beginPath();c.arc(0,0,1.2,0,6.283);c.fill();c.restore();
  }
  return canvas;
}
function canopy(seed, size) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const c=canvas.getContext('2d'),r=stream(seed,'canopy-v2');
  const leaf=(x,y,length,a)=>{c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(length*.1,-length*.34,length*.75,-length*.32,length,0);c.bezierCurveTo(length*.7,length*.25,length*.1,length*.3,0,0);c.fill();c.restore();};
  function branch(x,y,a,len,depth){const ex=x+Math.cos(a)*len,ey=y+Math.sin(a)*len;
    c.lineWidth=Math.max(1,depth*2.4);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a+.2)*len*.55,y+Math.sin(a+.2)*len*.55,ex,ey);c.stroke();
    for(let i=0;i<Math.ceil(len/11);i++){const t=r(),px=x+(ex-x)*t,py=y+(ey-y)*t;leaf(px,py,20+r()*36,a+(r()<.5?-1:1)*( .5+r()*.7));}
    if(depth>0){branch(ex,ey,a-.35-r()*.55,len*(.61+r()*.12),depth-1);branch(ex,ey,a+.3+r()*.6,len*(.61+r()*.12),depth-1);}
  }
  c.fillStyle=c.strokeStyle='white';
  branch(size*1.08,size*.06,2.45,size*.34,4);
  branch(-size*.12,size*.18,.65,size*.3,4);
  branch(size*.95,size*1.12,-2.0,size*.3,3);
  return canvas;
}
const vertex=`attribute vec2 position;varying vec2 uv;void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}`;
const fragment=`precision highp float;
varying vec2 uv;uniform sampler2D ground;uniform sampler2D leaves;uniform float time;uniform vec2 aim;uniform float energy;uniform float aspect;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 wind(vec2 p,float phase){return vec2(sin(time*.43+p.y*5.+phase),cos(time*.31+p.x*4.+phase))*.007;}
float occlusion(vec2 p,float radius){if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)return 0.;float v=0.;for(int i=0;i<16;i++){float a=float(i)*2.39996;vec2 d=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/16.);v+=texture2D(leaves,p+d*radius).a;}return v/16.;}
void main(){
 vec2 p=vec2(uv.x,1.-uv.y); vec2 q=p;
 float distanceToTouch=length((p-aim)*vec2(aspect,1.));float touch=energy*exp(-distanceToTouch*distanceToTouch*9.);
 q+=wind(p,0.)*.12+vec2(touch*.006,-touch*.003);
 vec3 albedo=pow(texture2D(ground,q).rgb,vec3(2.2));
 vec2 sun=vec2(.07+sin(time*.035)*.025,-.10)+ (aim-.5)*energy*.08;
 vec2 canopyUV=p*.85+.075;
 float near=occlusion(canopyUV+sun*.55+wind(p,0.)+vec2(touch*.018,0.),.0045);
 float middle=occlusion(canopyUV+sun+wind(p,1.7),.012);
 float far=occlusion(canopyUV+sun*1.65+wind(p,3.2),.026);
 float visibility=(1.-near*.88)*(1.-middle*.82)*(1.-far*.70);
 // Cool hemispherical skylight survives in shade. Warm direct sun is occluded
 // by projected leaves, with penumbrae widening for higher canopy planes.
 vec3 ambient=vec3(.10,.23,.32);vec3 sunlight=vec3(2.6,2.35,1.35);
 vec3 color=albedo*(ambient+sunlight*visibility);
 float veil=exp(-length((p-vec2(.68,.13))*vec2(.8,1.2))*3.5)*.018;
 color=mix(color,vec3(.95,.94,.68),veil);
 // A few near-camera leaves use the same canopy silhouette, at a different scale.
 vec2 foreground=p*1.55+vec2(-.02,.1)+wind(p,2.)*.7;
 float edge=1.-smoothstep(.06,.3,min(p.x,1.-p.x));
 float leaf=occlusion(foreground,.0018)*edge*.94;
 vec3 leafColor=vec3(.13,.29,.12)+vec3(.28,.35,.11)*visibility;
 color=mix(color,leafColor,leaf);
 float vignette=smoothstep(.8,.18,length((p-.5)*vec2(.85,1.)));
 color*=.83+.17*vignette;
 color+= (hash(gl_FragCoord.xy)-.5)*.032;
 color=pow(max(color,vec3(0.)),vec3(1./2.2));
 gl_FragColor=vec4(clamp(color,0.,1.),1.);
}`;
export function createScene(canvas, fixture, mobile) {
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});
 if(!gl) throw new Error('WebGL is unavailable. The local still remains available.');
 function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
 const vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment),program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const pos=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
 const textures=[];
 for(const [i,source] of [surface(fixture.seed,mobile?1024:1536),canopy(fixture.seed,1024)].entries()) {const texture=gl.createTexture();textures.push(texture);gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);gl.uniform1i(gl.getUniformLocation(program,i?'leaves':'ground'),i);}
 const uniforms=Object.fromEntries(['time','aim','energy','aspect'].map(name=>[name,gl.getUniformLocation(program,name)]));let frames=0;
 return {draw(state,input,reduced){const box=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,mobile?1.25:1.5),w=Math.round(box.width*dpr),h=Math.round(box.height*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}gl.viewport(0,0,w,h);gl.useProgram(program);gl.uniform1f(uniforms.time,state.at);gl.uniform2f(uniforms.aim,input.x,input.y);gl.uniform1f(uniforms.energy,reduced?0:input.held?.8:input.energy*Math.exp(-Math.max(0,performance.now()-input.stamp)/1700));gl.uniform1f(uniforms.aspect,w/h);gl.drawArrays(gl.TRIANGLES,0,6);canvas.dataset.frames=String(++frames);canvas.dataset.bufferSize=w+'×'+h;},dispose(){textures.forEach(t=>gl.deleteTexture(t));gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);}};
}
