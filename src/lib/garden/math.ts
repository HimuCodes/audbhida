export type Vec3 = [number, number, number];
export const add = (a: Vec3, b: Vec3): Vec3 => [a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul = (a: Vec3, n: number): Vec3 => [a[0]*n,a[1]*n,a[2]*n];
export const dot = (a: Vec3, b: Vec3) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit = (a: Vec3): Vec3 => mul(a,1/(Math.hypot(...a)||1));
export const mix = (a: Vec3,b: Vec3,t: number): Vec3 => add(mul(a,1-t),mul(b,t));
export const clamp = (n: number,lo=0,hi=1) => Math.max(lo,Math.min(hi,n));
export const ease = (n: number) => {const t=clamp(n);return t*t*(3-2*t);};
export const RIGHT: Vec3 = [1,0,0];
export const EYE = unit([0,.29,1]);
export const UP = cross(EYE,RIGHT);
export const SUN = unit([-.65,1,.5]);
export const SUN_RIGHT = unit(cross([0,1,0],SUN));
export const SUN_UP = cross(SUN,SUN_RIGHT);
export function view(width:number,height:number,direction='air') {
  const aspect=width/Math.max(1,height), halfHeight=Math.max(direction==='shade'?1.85:2.05,1.55/aspect);
  return {halfHeight,halfWidth:halfHeight*aspect,center:[.12,1.42,0] as Vec3};
}
export function project(p:Vec3,width:number,height:number,direction='air') {
  const v=view(width,height,direction),q=sub(p,v.center);
  return {x:(dot(q,RIGHT)/v.halfWidth+1)*width/2,y:(1-dot(q,UP)/v.halfHeight)*height/2};
}
/** Orthographic ray intersecting the soil plane; no GPU readback is needed. */
export function pick(x:number,y:number,width:number,height:number,direction='air'):Vec3 {
  const v=view(width,height,direction),p=add(v.center,add(mul(RIGHT,(x/width*2-1)*v.halfWidth),mul(UP,(1-y/height*2)*v.halfHeight)));
  return add(p,mul(EYE,-p[1]/EYE[1]));
}
