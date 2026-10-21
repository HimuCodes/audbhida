import {stream} from '../signal/prng.ts';
import {add,mul,mix,unit,cross,transform,compose,rotation,fromY,euler,radians,SCALE,PLANTS,type Vec3,type Frame} from './scene.ts';

export const FIELD={width:2.68,height:2,shadowExtent:2.9,canopyTop:8};
export interface CanopyMesh {vertices:Float32Array;leaves:number;stems:number;plants:number;}
// xyz, continuous wind weight/plant phase/tip flex/leaf phase, uv, mask id.
export const CANOPY_STRIDE=10;

/** Parametric L-system: B -> curved stem + twigs + child B nodes.
 * Garden's three bounded productions, golden-angle phyllotaxis, tropism,
 * whorled/alternating leaves and source leaf silhouettes; see verification note.
 */
export function createCanopy(seed='memory-study'):CanopyMesh {
  const data:number[]=[];let leaves=0,stems=0;
  for(const [group,plant] of PLANTS.entries()) {
    const random=stream(seed,'memory-canopy',group),phase=random()*Math.PI*2;
    const root:Vec3=[...plant.position],frame=euler([...plant.rotation]);
    const vertex=(point:Vec3,uv:[number,number],mask:number,flex=0,leafPhase=0)=>{
      const p=mul(point,SCALE),weight=Math.min(1,Math.hypot(...add(point,mul(root,-1)))/18);
      data.push(...p,weight,phase,flex,leafPhase,...uv,mask);
    };
    const triangle=(a:Vec3,b:Vec3,c:Vec3)=>{vertex(a,[0,0],0);vertex(b,[0,0],0);vertex(c,[0,0],0);};
    const pathAt=(points:Vec3[],t:number):Vec3=>{
      const index=Math.min(points.length-2,Math.floor(t*(points.length-1))),fraction=t*(points.length-1)-index;
      return mix(points[index],points[index+1],fraction);
    };
    const tangentAt=(points:Vec3[],t:number)=>unit(add(pathAt(points,Math.min(1,t+.015)),mul(pathAt(points,Math.max(0,t-.015)),-1)));
    const tube=(points:Vec3[],radius:(t:number)=>number)=>{
      for(let i=0;i<points.length-1;i++) {
        const basis=fromY(unit(add(points[i+1],mul(points[i],-1))));
        const ring=(p:Vec3,r:number,k:number)=>add(p,transform(basis,[Math.cos(k*Math.PI/2)*r,0,Math.sin(k*Math.PI/2)*r]));
        const ra=Math.max(.015,radius(i/(points.length-1))),rb=Math.max(.008,radius((i+1)/(points.length-1)));
        for(let k=0;k<4;k++) {
          const a=ring(points[i],ra,k),b=ring(points[i],ra,k+1),c=ring(points[i+1],rb,k),d=ring(points[i+1],rb,k+1);
          triangle(a,b,c);triangle(b,d,c);
        }
      }stems++;
    };
    const leaf=(at:Vec3,orientation:Frame,size:number)=>{
      const leafPhase=random()*Math.PI*2;
      const edge=(u:number,v:number)=>add(at,transform(orientation,[size*u,size*(v-.5),size*.12*Math.sin(u*Math.PI)]));
      for(let slice=0;slice<4;slice++) {
        const u=slice/4,v=(slice+1)/4;
        const verts:[[number,number],[number,number],[number,number]][]=[[[u,0],[u,1],[v,0]],[[u,1],[v,1],[v,0]]];
        for(const corners of verts)for(const [x,y] of corners)vertex(edge(x,y),[x,y],plant.mask,x,leafPhase);
      }leaves++;
    };
    const twig=(origin:Vec3,parent:Frame,left:boolean,radius:number)=>{
      const orientation=compose(parent,compose(rotation([0,0,1],radians(left?50:-50)),rotation([1,0,0],radians(15))));
      const length=plant.twigLength*(.9+random()*.2),points:Vec3[]=[[0,0,0]];
      let direction:Vec3=[0,1,0],p:Vec3=[0,0,0];
      for(let i=0;i<6;i++) {
        const turn=radians(i<3?-8+4*random():6+4*random()),axis=unit([random()-.5,0,random()-.5]);
        direction=unit(add(transform(rotation(axis,turn),direction),[0,-.03,0]));p=add(p,mul(direction,length/6));points.push(p);
      }
      const world=points.map(p=>add(origin,transform(orientation,p)));
      tube(world,t=>radius*(1-.6*t)*.2);
      const count=Math.max(1,Math.round(length/plant.twigLength*plant.leaves)),stations=plant.paired?Math.ceil(count/2):count;
      for(let i=0;i<stations;i++) {
        const t=.2+i/stations*.75,at=pathAt(world,t),along=compose(orientation,fromY(tangentAt(points,t)));
        for(let side=0;side<(plant.paired?2:1);side++) {
          const roll=plant.paired?side*Math.PI+(i%2)*Math.PI/2+radians((random()-.5)*15):(i%2)*Math.PI;
          let face=compose(along,compose(rotation([0,1,0],roll),rotation([1,0,0],radians(90+5*t+(random()-.5)*20))));
          const normal=face[2],sun=unit([-5,42,-42]);
          const cosine=normal[0]*sun[0]+normal[1]*sun[1]+normal[2]*sun[2],target=mul(sun,cosine<0?-1:1);
          const axis=cross(normal,target),axisLength=Math.hypot(...axis),threshold=[30,40,50][group];
          if(Math.abs(cosine)<Math.cos(radians(threshold))&&axisLength>.001)
            face=compose(rotation(mul(axis,1/axisLength),Math.acos(Math.min(1,Math.abs(cosine)))*(.7+random()*.2)),face);
          leaf(at,face,plant.leafSize*(1-.5*t));
        }
      }
    };
    interface Branch {origin:Vec3;frame:Frame;level:number;length:number;radius:number;}
    let generation:Branch[]=[{origin:root,frame,level:0,length:plant.length,radius:plant.radius}];
    while(generation.length) {
      const next:Branch[]=[];
      for(const node of generation) {
        if(node.radius<.1)continue;
        const points:Vec3[]=[[0,0,0]],steps=16;let p:Vec3=[0,0,0],direction:Vec3=[0,1,0];
        for(let i=0;i<steps;i++) {
          if(node.level>0) {
            const top=node.level===1&&plant.firstTop!==null?plant.firstTop:plant.top;
            direction=transform(rotation([1,0,0],radians((i<steps/2?top:90)*(1-node.level/plant.maxLevel/4)/steps)),direction);
            direction=unit(add(direction,[0,-.02,0]));
          }
          p=add(p,mul(direction,node.length/steps));points.push(p);
        }
        const world=points.map(p=>add(node.origin,transform(node.frame,p)));
        const radius=(t:number)=>node.radius-t*(1-plant.radiusFactor)+.1*Math.pow(.5*Math.sin(10*t)+.3,3);
        tube(world,radius);
        if(node.level>0)for(let i=1;i<=plant.twigs;i++) {
          const start=.5-node.level/10,t=start+(1-start-.05)*i/plant.twigs+(random()-.5)*.05;
          twig(pathAt(world,t),compose(node.frame,fromY(tangentAt(points,t))),i%2===1,radius(t));
        }
        if(node.level<plant.maxLevel) {
          const count=plant.children-(node.level-1),start=.4-.4*node.level/plant.maxLevel;
          for(let i=1;i<=count;i++) {
            const t=start+(1-start-.05)*i/count+(random()-.5)*.05;
            const orientation=compose(node.frame,compose(fromY(tangentAt(points,t)),rotation([0,1,0],radians(137.508*(i-1)+(random()-.5)*20))));
            next.push({origin:pathAt(world,t),frame:orientation,level:node.level+1,length:node.length*plant.lengthFactor,radius:radius(t)});
          }
        }
      }generation=next;
    }
  }
  return {vertices:new Float32Array(data),leaves,stems,plants:PLANTS.length};
}

/** Opaque panels around a real aperture, used only by GPU verification. */
export function createAperture(height=1,hole=.012):Float32Array {
  const values:number[]=[];
  for(const [x0,z0,x1,z1] of [[-.7,-.7,-hole,.7],[hole,-.7,.7,.7],[-hole,-.7,hole,-hole],[-hole,hole,hole,.7]]) {
    for(const [x,z] of [[x0,z0],[x1,z0],[x0,z1],[x1,z0],[x1,z1],[x0,z1]])values.push(x,height,z,0,0,0,0,0,0,0);
  }return new Float32Array(values);
}
export function createGrass(count:number,seed='memory-study') {
  const r=stream(seed,'memory-grass'),values=new Float32Array(count*8);
  for(let i=0;i<count;i++)values.set([(r()-.5)*FIELD.width*.94,(r()-.5)*FIELD.height*.94,.012+r()*.025,r()*Math.PI*2,
    .00065+r()*.0012,.008+r()*.022,.012+r()*.032,.08+r()*.12],i*8);
  return values;
}
export const penumbraRadius=(receiverY:number,blockerY:number,sunRadius:number)=>Math.max(0,blockerY-receiverY)*Math.max(0,sunRadius);
