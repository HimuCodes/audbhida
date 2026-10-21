/** Camera and botanical parameters from Fara Yan's Garden, uniformly scaled.
 * https://farayan.me/garden — provenance: docs/verification/memory-study-reference.md.
 */
export type Vec3 = [number,number,number];
export const SCALE=.14;
export const CAMERA={eye:[1.03,34.83,1.51].map(n=>n*SCALE) as Vec3,
  target:[2.31,2.46,.87].map(n=>n*SCALE) as Vec3,fov:23};
export const SUN:[number,number]=[-5/42,-1];
export const add=(a:Vec3,b:Vec3):Vec3=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const mul=(a:Vec3,n:number):Vec3=>[a[0]*n,a[1]*n,a[2]*n];
export const dot=(a:Vec3,b:Vec3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross=(a:Vec3,b:Vec3):Vec3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit=(a:Vec3):Vec3=>mul(a,1/(Math.hypot(...a)||1));
export const mix=(a:Vec3,b:Vec3,t:number):Vec3=>add(mul(a,1-t),mul(b,t));
export const FORWARD=unit(add(CAMERA.target,mul(CAMERA.eye,-1)));
export const RIGHT=unit(cross(FORWARD,[0,1,0]));
export const UP=cross(RIGHT,FORWARD);
export type Frame=[Vec3,Vec3,Vec3];
export const IDENTITY:Frame=[[1,0,0],[0,1,0],[0,0,1]];
export const transform=(m:Frame,p:Vec3)=>add(add(mul(m[0],p[0]),mul(m[1],p[1])),mul(m[2],p[2]));
export const compose=(a:Frame,b:Frame):Frame=>b.map(p=>transform(a,p)) as Frame;
export function rotate(p:Vec3,axis:Vec3,angle:number):Vec3 {
  const c=Math.cos(angle),s=Math.sin(angle);
  return add(add(mul(p,c),mul(cross(axis,p),s)),mul(axis,dot(axis,p)*(1-c)));
}
export const rotation=(axis:Vec3,angle:number):Frame=>IDENTITY.map(p=>rotate(p,axis,angle)) as Frame;
export function fromY(direction:Vec3):Frame {
  const y=unit(direction),axis=cross([0,1,0],y),length=Math.hypot(...axis);
  return length<1e-7?(y[1]>0?IDENTITY:rotation([1,0,0],Math.PI)):rotation(mul(axis,1/length),Math.acos(Math.max(-1,Math.min(1,y[1]))));
}
export const radians=(degrees:number)=>degrees*Math.PI/180;
export function euler(angles:Vec3):Frame {
  return compose(compose(rotation([1,0,0],radians(angles[0])),rotation([0,1,0],radians(angles[1]))),rotation([0,0,1],radians(angles[2])));
}
export const PLANTS=[
  {position:[2,-1,-16],rotation:[0,0,5],maxLevel:3,length:6,radius:.3,radiusFactor:.9,lengthFactor:.65,children:3,top:-90,firstTop:-80,twigs:3,leaves:5,twigLength:1,leafSize:1.1,paired:true,mask:1},
  {position:[16,5,-3],rotation:[-35,0,45],maxLevel:2,length:10,radius:.5,radiusFactor:.8,lengthFactor:.65,children:4,top:-90,firstTop:null,twigs:3,leaves:10,twigLength:2.5,leafSize:1,paired:false,mask:1},
  {position:[-22,18,-16],rotation:[-25,10,-60],maxLevel:3,length:9,radius:.58,radiusFactor:.83,lengthFactor:.82,children:4,top:-78,firstTop:-80,twigs:1,leaves:3,twigLength:2.5,leafSize:2.6,paired:false,mask:2},
] as const;
