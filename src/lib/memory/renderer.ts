import {createCanopy,createGrass,FIELD} from './foliage.ts';
import {birdsAt,createBird} from './birds.ts';
import {birdVertex,canopyVertex,depthFragment,groundVertex,groundFragment,grassVertex,grassFragment} from './shaders.ts';

export interface Lighting {sunRadius?: number; direction?: [number,number]; heightScale?: number; wind?: number; inspectLight?: boolean; birds?: boolean;}
export interface MemoryRenderer {
  render(time: number, lighting?: Lighting): void;
  dispose(): void;
  stats: {leaves: number; stems: number; grass: number; shadowSize: number;};
}

/** Live geometry depth pass, then PCSS-lit ground and instanced pencil grass. */
export async function createMemoryRenderer(canvas: HTMLCanvasElement, compact: boolean): Promise<MemoryRenderer> {
  const pencil=new Image();pencil.src='/images/memory-grass.webp';await pencil.decode();
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'});
  if(!gl)throw new Error('WebGL2 unavailable; retain the print.');
  const programs: WebGLProgram[]=[],buffers: WebGLBuffer[]=[],textures: WebGLTexture[]=[],arrays: WebGLVertexArrayObject[]=[],frames: WebGLFramebuffer[]=[];
  const dispose=()=>{
    for(const value of programs)gl.deleteProgram(value);
    for(const value of buffers)gl.deleteBuffer(value);
    for(const value of textures)gl.deleteTexture(value);
    for(const value of arrays)gl.deleteVertexArray(value);
    for(const value of frames)gl.deleteFramebuffer(value);
  };
  try {
    const makeProgram=(vs: string,fs: string)=>{
      const shaders: WebGLShader[]=[];
      const program=gl.createProgram()!;programs.push(program);
      try {
        for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]] as const) {
          const shader=gl.createShader(type)!;shaders.push(shader);gl.shaderSource(shader,source);gl.compileShader(shader);
          if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader)??'Memory shader failed.');
          gl.attachShader(program,shader);
        }
        gl.linkProgram(program);
        if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program)??'Memory shader link failed.');
      } finally {for(const shader of shaders)gl.deleteShader(shader);}
      const locations=new Map<string,WebGLUniformLocation|null>();
      const at=(name: string)=>{if(!locations.has(name))locations.set(name,gl.getUniformLocation(program,name));return locations.get(name)!;};
      return {use:()=>gl.useProgram(program),f:(name: string,value: number)=>gl.uniform1f(at(name),value),
        v:(name: string,x: number,y: number)=>gl.uniform2f(at(name),x,y),
        p:(name: string,x: number,y: number,z: number)=>gl.uniform3f(at(name),x,y,z),i:(name: string,value: number)=>gl.uniform1i(at(name),value)};
    };
    const shadow=makeProgram(canopyVertex,depthFragment);
    const birdShadow=makeProgram(birdVertex,depthFragment);
    const ground=makeProgram(groundVertex,groundFragment(compact?20:32,compact?10:16));
    const grass=makeProgram(grassVertex,grassFragment(12,8));
    const vao=()=>{const value=gl.createVertexArray()!;arrays.push(value);gl.bindVertexArray(value);return value;};
    const upload=(data: Float32Array)=>{const buffer=gl.createBuffer()!;buffers.push(buffer);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);};
    const attr=(location: number,size: number,stride: number,offset: number,divisor=0)=>{
      gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,size,gl.FLOAT,false,stride,offset);gl.vertexAttribDivisor(location,divisor);
    };
    const canopy=createCanopy(),canopyArray=vao();upload(canopy.vertices);attr(0,3,28,0);attr(1,4,28,12);
    const bird=createBird(),birdArray=vao();upload(bird);attr(0,3,16,0);attr(1,1,16,12);
    const groundArray=vao();
    const bladeCount=compact?6500:18000,grassArray=vao();
    upload(new Float32Array([-1,0,1,0,0,1]));attr(0,2,8,0);
    upload(createGrass(bladeCount));attr(1,4,32,0,1);attr(2,4,32,16,1);
    const texture=()=>{const value=gl.createTexture()!;textures.push(value);gl.bindTexture(gl.TEXTURE_2D,value);return value;};
    const params=(filter: number)=>{
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    };
    const shadowSize=Math.min(compact?1024:2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));
    const depth=texture();params(gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT32F,shadowSize,shadowSize,0,gl.DEPTH_COMPONENT,gl.FLOAT,null);
    const framebuffer=gl.createFramebuffer()!;frames.push(framebuffer);gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
    gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Memory shadow framebuffer unavailable.');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    const material=texture();params(gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pencil);
    gl.disable(gl.CULL_FACE);
    const stats={leaves:canopy.leaves,stems:canopy.stems,grass:bladeCount,shadowSize};
    const render=(time: number,lighting: Lighting={})=>{
      const direction=lighting.direction??[.24+Math.sin(time*.009)*.035,-.22+Math.sin(time*.007)*.03];
      const radius=lighting.sunRadius??.032, wind=lighting.wind??1;
      // Re-render the actual moving 3D foliage from the sun every frame.
      gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);gl.viewport(0,0,shadowSize,shadowSize);
      gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);
      shadow.use();shadow.f('time',time);shadow.f('wind',wind);shadow.f('heightScale',lighting.heightScale??1);
      shadow.f('canopyTop',FIELD.canopyTop);shadow.f('shadowExtent',FIELD.shadowExtent);shadow.v('sunDirection',...direction);
      gl.bindVertexArray(canopyArray);gl.drawArrays(gl.TRIANGLES,0,canopy.vertices.length/7);
      const visitors=lighting.birds===false?[]:birdsAt(time);
      if(visitors.length) {
        birdShadow.use();birdShadow.f('canopyTop',FIELD.canopyTop);birdShadow.f('shadowExtent',FIELD.shadowExtent);birdShadow.v('sunDirection',...direction);
        gl.bindVertexArray(birdArray);
        for(const visitor of visitors) {
          birdShadow.p('origin',visitor.x,visitor.y,visitor.z);birdShadow.f('heading',visitor.heading);birdShadow.f('wingAngle',visitor.wingAngle);
          gl.drawArrays(gl.TRIANGLES,0,bird.length/4);
        }
      }
      // Both receivers sample this same depth map, including blade-tip height.
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.DEPTH_TEST);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,depth);
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,material);
      const uniforms=(program: ReturnType<typeof makeProgram>)=>{
        program.use();program.i('shadowDepth',0);program.i('pencil',1);
        program.f('shadowExtent',FIELD.shadowExtent);program.f('canopyTop',FIELD.canopyTop);
        program.f('sunRadius',radius);program.f('shadowSize',shadowSize);program.v('sunDirection',...direction);
        program.v('fieldSize',FIELD.width,FIELD.height);program.f('time',time);program.f('wind',wind);
      };
      uniforms(ground);ground.f('inspectLight',lighting.inspectLight?1:0);gl.bindVertexArray(groundArray);gl.drawArrays(gl.TRIANGLES,0,3);
      if(lighting.inspectLight){gl.bindVertexArray(null);return;}
      uniforms(grass);gl.bindVertexArray(grassArray);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArraysInstanced(gl.TRIANGLES,0,3,bladeCount);gl.disable(gl.BLEND);gl.bindVertexArray(null);
    };
    return {render,dispose,stats};
  } catch(error) {dispose();throw error;}
}
