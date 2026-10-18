import {createCanopy,createGrass,createAperture,CANOPY_STRIDE,FIELD} from './foliage.ts';
import {CAMERA,FORWARD,RIGHT,UP,SUN,radians} from './scene.ts';
import {birdsAt,createBird} from './birds.ts';
import {birdVertex,canopyVertex,canopyFragment,depthFragment,groundVertex,groundFragment,grassVertex,grassFragment,screenVertex,blurFragment,compositeFragment} from './shaders.ts';

export interface Lighting {sunRadius?: number; direction?: [number,number]; heightScale?: number; wind?: number; inspectLight?: boolean; birds?: boolean; view?: 'lighting'|'graded'; fixture?: 'aperture';}
export interface MemoryRenderer {
  render(time: number, lighting?: Lighting): void;
  dispose(): void;
  stats: {leaves: number; stems: number; grass: number; shadowSize: number;};
}

/** Live geometry depth pass, then PCSS-lit ground and instanced pencil grass. */
export async function createMemoryRenderer(canvas: HTMLCanvasElement, compact: boolean): Promise<MemoryRenderer> {
  const load=async(src:string)=>{const image=new Image();image.src=src;await image.decode();return image;};
  const [pencil,leafMask,compoundMask]=await Promise.all(['/images/memory-grass.webp','/images/memory-leaf.png','/images/memory-leaves.png'].map(load));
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
    const shadow=makeProgram(canopyVertex,canopyFragment);
    const birdShadow=makeProgram(birdVertex,depthFragment);
    const ground=makeProgram(groundVertex,groundFragment(compact?20:32,compact?10:16));
    const grass=makeProgram(grassVertex,grassFragment(12,8));
    const blur=makeProgram(screenVertex,blurFragment),composite=makeProgram(screenVertex,compositeFragment);
    const vao=()=>{const value=gl.createVertexArray()!;arrays.push(value);gl.bindVertexArray(value);return value;};
    const upload=(data: Float32Array)=>{const buffer=gl.createBuffer()!;buffers.push(buffer);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);};
    const attr=(location: number,size: number,stride: number,offset: number,divisor=0)=>{
      gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,size,gl.FLOAT,false,stride,offset);gl.vertexAttribDivisor(location,divisor);
    };
    const canopy=createCanopy();
    const caster=(vertices:Float32Array)=>{const array=vao();upload(vertices);attr(0,3,40,0);attr(1,4,40,12);attr(2,2,40,28);attr(3,1,40,36);return array;};
    const canopyArray=caster(canopy.vertices),aperture=createAperture(),apertureArray=caster(aperture);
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
    const imageTexture=(image:HTMLImageElement)=>{const value=texture();params(gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);return value;};
    const leaf=imageTexture(leafMask),compound=imageTexture(compoundMask);
    const target=()=>{
      const image=texture();params(gl.LINEAR);const frame=gl.createFramebuffer()!;frames.push(frame);
      gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,image,0);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0]);return {image,frame,width:0,height:0};
    };
    const light=target(),blurX=target(),blurY=target();
    const fit=(surface:ReturnType<typeof target>,width:number,height:number)=>{
      if(surface.width===width&&surface.height===height)return;
      surface.width=width;surface.height=height;gl.bindTexture(gl.TEXTURE_2D,surface.image);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,surface.frame);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Memory colour framebuffer unavailable.');
    };
    const bind=(unit:number,image:WebGLTexture)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,image);};
    gl.disable(gl.CULL_FACE);
    const stats={leaves:canopy.leaves,stems:canopy.stems,grass:bladeCount,shadowSize};
    const render=(time: number,lighting: Lighting={})=>{
      const direction=lighting.direction??SUN;
      const radius=lighting.sunRadius??.009,wind=lighting.wind??1;
      gl.activeTexture(gl.TEXTURE0);fit(light,canvas.width,canvas.height);
      const quarterWidth=Math.max(1,Math.ceil(canvas.width/4)),quarterHeight=Math.max(1,Math.ceil(canvas.height/4));
      fit(blurX,quarterWidth,quarterHeight);fit(blurY,quarterWidth,quarterHeight);
      // Re-render the actual moving 3D foliage from the sun every frame.
      gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);gl.viewport(0,0,shadowSize,shadowSize);
      gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);
      shadow.use();shadow.f('time',time);shadow.f('wind',wind);shadow.f('heightScale',lighting.heightScale??1);
      shadow.f('canopyTop',FIELD.canopyTop);shadow.f('shadowExtent',FIELD.shadowExtent);shadow.v('sunDirection',...direction);
      shadow.i('leafMask',0);shadow.i('compoundMask',1);bind(0,leaf);bind(1,compound);
      gl.bindVertexArray(lighting.fixture?apertureArray:canopyArray);gl.drawArrays(gl.TRIANGLES,0,(lighting.fixture?aperture:canopy.vertices).length/CANOPY_STRIDE);
      const visitors=lighting.birds===false||lighting.fixture?[]:birdsAt(time);
      if(visitors.length) {
        birdShadow.use();birdShadow.f('canopyTop',FIELD.canopyTop);birdShadow.f('shadowExtent',FIELD.shadowExtent);birdShadow.v('sunDirection',...direction);
        gl.bindVertexArray(birdArray);
        for(const visitor of visitors) {
          birdShadow.p('origin',visitor.x,visitor.y,visitor.z);birdShadow.f('heading',visitor.heading);birdShadow.f('wingAngle',visitor.wingAngle);
          gl.drawArrays(gl.TRIANGLES,0,bird.length/4);
        }
      }
      // Both receivers sample this same depth map, including blade-tip height.
      gl.bindFramebuffer(gl.FRAMEBUFFER,lighting.inspectLight?null:light.frame);gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.DEPTH_TEST);
      bind(0,depth);
      const uniforms=(program: ReturnType<typeof makeProgram>)=>{
        program.use();program.i('shadowDepth',0);
        program.f('shadowExtent',FIELD.shadowExtent);program.f('canopyTop',FIELD.canopyTop);
        program.f('sunRadius',radius);program.f('shadowSize',shadowSize);program.v('sunDirection',...direction);
        program.v('fieldSize',FIELD.width,FIELD.height);program.f('time',time);program.f('wind',wind);
        program.p('cameraEye',...CAMERA.eye);program.p('cameraForward',...FORWARD);program.p('cameraRight',...RIGHT);program.p('cameraUp',...UP);program.f('cameraTan',Math.tan(radians(CAMERA.fov)/2));
      };
      uniforms(ground);ground.f('inspectLight',lighting.inspectLight?1:0);gl.bindVertexArray(groundArray);gl.drawArrays(gl.TRIANGLES,0,3);
      if(lighting.inspectLight){gl.bindVertexArray(null);return;}
      uniforms(grass);gl.bindVertexArray(grassArray);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArraysInstanced(gl.TRIANGLES,0,3,bladeCount);gl.disable(gl.BLEND);gl.bindVertexArray(null);
      // Region-aware colour grading uses blurred luminance, never blurred
      // silhouettes. The original pencil drawing is composed only at the end.
      gl.bindVertexArray(groundArray);blur.use();blur.i('source',0);
      gl.viewport(0,0,quarterWidth,quarterHeight);gl.bindFramebuffer(gl.FRAMEBUFFER,blurX.frame);bind(0,light.image);
      blur.v('stepUV',.75/quarterWidth,0);gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindFramebuffer(gl.FRAMEBUFFER,blurY.frame);bind(0,blurX.image);blur.v('stepUV',0,.75/quarterHeight);gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);
      composite.use();composite.i('lightField',0);composite.i('blurredLight',1);composite.i('pencil',2);
      composite.f('inspectMaterial',lighting.view==='lighting'?1:lighting.view==='graded'?2:0);
      bind(0,light.image);bind(1,blurY.image);bind(2,material);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null);
    };
    return {render,dispose,stats};
  } catch(error) {dispose();throw error;}
}
