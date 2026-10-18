import {stream} from '../signal/prng.ts';

export const FIELD = {width: 2.68, height: 2, shadowExtent: 2.9, canopyTop: 3.2};
export const PLANT_RULE = 'F[+A][-A]FL';

/** Parallel rewriting, followed by a bracketed three-dimensional turtle. */
export function expandPlant(iterations = 3) {
  let word = 'A';
  for (let i = 0; i < iterations; i++) {
    if (i > 4) throw new Error('The canopy grammar is bounded.');
    word = [...word].map(symbol => symbol === 'A' ? PLANT_RULE : symbol === 'F' ? 'FF' : symbol).join('');
  }
  return word;
}

type Point = [number, number, number];
interface Turtle {point: Point; yaw: number; pitch: number; depth: number; travel: number;}
export interface CanopyMesh {vertices: Float32Array; leaves: number; stems: number; plants: number;}

/** Position xyz + wind weight, plant phase, leaf-tip flex, leaf phase. */
export function createCanopy(seed = 'memory-study'): CanopyMesh {
  const data: number[] = [];
  let leaves = 0, stems = 0;
  const plants = [
    {x: 1.62, z: .79, y: .34, yaw: -2.67, step: .09, size: 1.08},
    {x: -.18, z: 1.19, y: .58, yaw: -1.3, step: .073, size: .86},
    {x: -1.65, z: .91, y: .46, yaw: -.33, step: .082, size: 1.04},
    {x: -1.28, z: -.94, y: 1.25, yaw: .73, step: .095, size: 1.3},
    {x: 2.05, z: -.58, y: 1.7, yaw: 2.9, step: .1, size: 1.5},
    {x: .95, z: -1.38, y: .92, yaw: 1.65, step: .085, size: 1.05},
    {x: -.7, z: .2, y: .29, yaw: .32, step: .027, size: .62},
  ];
  const word = expandPlant();
  for (const [index, plant] of plants.entries()) {
    const r = stream(seed, 'memory-canopy', index), phase = r() * Math.PI * 2;
    let turtle: Turtle = {point: [plant.x, plant.y, plant.z], yaw: plant.yaw, pitch: 0, depth: 0, travel: 0};
    const stack: Turtle[] = [];
    const vertex = (p: Point, _weight: number, flex = 0, leafPhase = 0) => {
      // Shared junctions get identical bending, even across different branches.
      const weight=Math.min(1,Math.hypot(p[0]-plant.x,p[2]-plant.z)*.65);
      data.push(...p,weight,phase,flex,leafPhase);
    };
    const triangle = (a: Point, b: Point, c: Point, weight: number, flex: number[] = [0,0,0], leafPhase = 0) => {
      vertex(a, weight, flex[0], leafPhase); vertex(b, weight, flex[1], leafPhase); vertex(c, weight, flex[2], leafPhase);
    };
    const stem = (from: Point, to: Point, radius: number, weight: number) => {
      const yaw = Math.atan2(to[2] - from[2], to[0] - from[0]);
      const dx = -Math.sin(yaw) * radius, dz = Math.cos(yaw) * radius;
      const a: Point = [from[0]+dx,from[1],from[2]+dz], b: Point = [from[0]-dx,from[1],from[2]-dz];
      const c: Point = [to[0]+dx*.75,to[1],to[2]+dz*.75], d: Point = [to[0]-dx*.75,to[1],to[2]-dz*.75];
      triangle(a,b,c,weight);triangle(b,d,c,weight);stems++;
    };
    const leaf = (at: Point, yaw: number, length: number, weight: number) => {
      const leafPhase = r() * Math.PI * 2, pitch = (r()-.5)*.65, width = length*(.21+r()*.09);
      const cross = [-Math.sin(yaw), Math.cos(yaw)];
      const edge = (t: number, side: number): Point => {
        const spread = Math.pow(Math.sin(t*Math.PI), .85)*width*side;
        return [at[0]+Math.cos(yaw)*length*t+cross[0]*spread,
          at[1]+Math.sin(pitch)*length*t+.035*Math.sin(t*Math.PI),
          at[2]+Math.sin(yaw)*length*t+cross[1]*spread];
      };
      for (let i=0;i<6;i++) {
        const s=i/6,t=(i+1)/6;
        triangle(edge(s,-1),edge(s,1),edge(t,-1),weight,[s,s,t],leafPhase);
        triangle(edge(s,1),edge(t,1),edge(t,-1),weight,[s,t,t],leafPhase);
      }
      leaves++;
    };
    const frond = () => {
      const {point,yaw,depth,travel}=turtle;
      const length=(.32+r()*.15)*plant.size*Math.pow(.88,depth), weight=Math.min(1,.2+travel*.45);
      const end: Point=[point[0]+Math.cos(yaw)*length,point[1]+(r()-.5)*.08,point[2]+Math.sin(yaw)*length];
      stem(point,end,.0028,weight);
      const pairs=5+Math.floor(r()*3);
      for(let i=0;i<pairs;i++) {
        const t=(i+.6)/(pairs+.7), at: Point=[point[0]+(end[0]-point[0])*t,point[1]+(end[1]-point[1])*t,point[2]+(end[2]-point[2])*t];
        const size=length*(.15+.18*Math.sin(t*Math.PI));
        leaf(at,yaw-1.07+(r()-.5)*.15,size,weight);
        leaf(at,yaw+1.07+(r()-.5)*.15,size*(.9+r()*.2),weight);
      }
      leaf(end,yaw,length*.17,weight);
    };
    for(const symbol of word) {
      if(symbol==='[') {stack.push({...turtle,point:[...turtle.point]});turtle={...turtle,depth:turtle.depth+1};}
      else if(symbol===']') turtle=stack.pop()!;
      else if(symbol==='+'||symbol==='-') {turtle.yaw+=(symbol==='+'?1:-1)*(.6+r()*.25);turtle.pitch+=(r()-.5)*.18;}
      else if(symbol==='L'||symbol==='A') frond();
      else if(symbol==='F') {
        const distance=plant.step*Math.pow(.72,turtle.depth), from=turtle.point;
        turtle.yaw+=(r()-.5)*.06;
        const to: Point=[from[0]+Math.cos(turtle.yaw)*distance,from[1]+Math.sin(turtle.pitch)*distance,from[2]+Math.sin(turtle.yaw)*distance];
        stem(from,to,.011*Math.pow(.65,turtle.depth),Math.min(1,.2+turtle.travel*.45));
        turtle.point=to;turtle.travel+=distance;
      }
    }
  }
  return {vertices:new Float32Array(data),leaves,stems,plants:plants.length};
}

/** GPU instances: root xz, height, phase, pencil width, lean xz, ink density. */
export function createGrass(count: number, seed = 'memory-study') {
  const r=stream(seed,'memory-grass'), values=new Float32Array(count*8);
  for(let i=0;i<count;i++) {
    const height=.012+r()*.025;
    values.set([(r()-.5)*FIELD.width*.94,(r()-.5)*FIELD.height*.94,height,r()*Math.PI*2,
      .00065+r()*.0012,.008+r()*.022,.012+r()*.032,.1+r()*.17],i*8);
  }
  return values;
}

/** A distant solar disk has an angular radius; separation sets penumbra width. */
export const penumbraRadius = (receiverY: number, blockerY: number, sunRadius: number) =>
  Math.max(0,blockerY-receiverY)*Math.max(0,sunRadius);
