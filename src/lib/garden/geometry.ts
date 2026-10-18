import {add,sub,mul,cross,unit,mix,type Vec3} from './math.ts';
import type {GardenSnapshot} from './world.ts';
import type {Leaf} from './morphology.ts';
export const STRIDE=13;
/** Leaves are curved, pointed surfaces, not transparent rectangular cards. */
export function leafPoint(state:GardenSnapshot,leaf:Leaf,u:number,side:number):Vec3 {
  const root=state.nodes[leaf.node].rest,along:Vec3=[Math.cos(leaf.angle),leaf.tilt,Math.sin(leaf.angle)*.65],across=unit(cross(unit(along),[0,0,1]));
  const width=Math.pow(Math.max(0,Math.sin(u*Math.PI)),.8)*leaf.width;
  const center=add(root,mul(along,leaf.length*u));
  return add(center,add(mul(across,width*side),[0,Math.sin(u*Math.PI)*leaf.length*.16-side*side*width*.2,Math.sin(u*Math.PI)*leaf.length*.16]));
}
export interface GardenMesh {vertices:Float32Array;triangles:number;botanicalTriangles:number;}
export function createMesh(state:GardenSnapshot,compact=false):GardenMesh {
  const data:number[]=[],vertex=(p:Vec3,n:Vec3,u:number,v:number,kind:number,a:number,b:number,t:number,born:number)=>data.push(...p,...n,u,v,kind,a,b,t,born/30);
  const triangle=(points:Vec3[],kind:number,a:number,b:number,born:number,uv:number[][]=[[0,0],[0,1],[1,1]],weights=[1,1,1])=>{
    const normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
    points.forEach((p,i)=>vertex(p,normal,uv[i][0],uv[i][1],kind,a,b,weights[i],born));
  };
  state.nodes.forEach((node,i)=>{
    if(node.parent===null)return;const parent=state.nodes[node.parent],axis=unit(sub(node.rest,parent.rest)),right=unit(cross(axis,Math.abs(axis[2])<.9?[0,0,1]:[1,0,0])),up=cross(axis,right),sides=compact?3:5;
    const point=(t:number,k:number)=>add(mix(parent.rest,node.rest,t),add(mul(right,Math.cos(k/sides*Math.PI*2)*(t?node.radius:parent.radius)),mul(up,Math.sin(k/sides*Math.PI*2)*(t?node.radius:parent.radius))));
    for(let k=0;k<sides;k++){triangle([point(0,k),point(1,k),point(1,k+1)],0,node.parent,i,node.born,undefined,[0,1,1]);triangle([point(0,k),point(1,k+1),point(0,k+1)],0,node.parent,i,node.born,undefined,[0,1,0]);}
  });
  state.leaves.forEach(leaf=>{
    const slices=compact?4:8,node=state.nodes[leaf.node],parent=node.parent??leaf.node;
    for(let i=0;i<slices;i++)for(const side of [-1,1]){
      const a=i/slices,b=(i+1)/slices,p0=leafPoint(state,leaf,a,0),p1=leafPoint(state,leaf,a,side),p2=leafPoint(state,leaf,b,side),p3=leafPoint(state,leaf,b,0);
      triangle([p0,p1,p2],1,parent,leaf.node,leaf.born,[[a,0],[a,side],[b,side]]);
      triangle([p0,p2,p3],1,parent,leaf.node,leaf.born,[[a,0],[b,side],[b,0]]);
    }
  });
  for(const flower of state.flowers){
    const node=state.nodes[flower.node],parent=node.parent??flower.node,root=node.rest;
    for(let k=0;k<5;k++){
      const angle=flower.angle+k*Math.PI*2/5,direction:Vec3=[Math.cos(angle),Math.sin(angle),.1],across:Vec3=[-Math.sin(angle),Math.cos(angle),0];
      for(let i=0;i<4;i++){
        const point=(t:number,s:number)=>add(root,add(mul(direction,t*.115),add(mul(across,Math.sin(t*Math.PI)*s*.045),[0,0,-Math.sin(t*Math.PI)*.027]))),a=i/4,b=(i+1)/4;
        triangle([point(a,-1),point(b,-1),point(b,1)],2,parent,flower.node,flower.born,[[a,-1],[b,-1],[b,1]]);triangle([point(a,-1),point(b,1),point(a,1)],2,parent,flower.node,flower.born,[[a,-1],[b,1],[a,1]]);
      }
    }
    for(let k=0;k<8;k++){const a=k*Math.PI/4,b=(k+1)*Math.PI/4;triangle([add(root,[0,0,.009]),add(root,[Math.cos(a)*.017,Math.sin(a)*.017,.012]),add(root,[Math.cos(b)*.017,Math.sin(b)*.017,.012])],3,parent,flower.node,flower.born);}
  }
  const botanicalTriangles=data.length/STRIDE/3;
  triangle([[-12,0,-12],[-12,0,12],[12,0,12]],4,0,0,-10000);triangle([[-12,0,-12],[12,0,12],[12,0,-12]],4,0,0,-10000);
  return {vertices:new Float32Array(data),triangles:data.length/STRIDE/3,botanicalTriangles};
}
