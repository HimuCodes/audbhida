/** CPU picking uses the same camera, noise bytes and intersection as the shader. */
type Vec3 = [number, number, number];
const eye: Vec3 = [-2.22,20.84,11.94];
const normalize = (v: Vec3): Vec3 => { const n=Math.hypot(...v); return v.map(x=>x/n) as Vec3; };
const cross = (a: Vec3,b: Vec3): Vec3 => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const forward=normalize([-3.68-eye[0],7.85-eye[1],-4.34-eye[2]]);
const right=normalize(cross(forward,[0,1,0])),up=cross(right,forward);

export function waterHeightAt(noise: Uint8Array,time: number,x: number,z: number): number {
  const sample=(x:number,y:number)=>noise[((y&255)*256)+(x&255)]/255;
  const field=(x:number,y:number)=>{
    const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
    const a=fx*fx*(3-2*fx),b=fy*fy*(3-2*fy);
    return (sample(ix,iy)*(1-a)+sample(ix+1,iy)*a)*(1-b)
      +(sample(ix,iy+1)*(1-a)+sample(ix+1,iy+1)*a)*b-.5;
  };
  let px=x*.08,pz=z*.08,sum=0,frequency=1,amplitude=1;
  for(let i=0;i<3;i++){
    const shift=time*.06*(10-i);
    sum+=field(frequency*(px+shift),frequency*(pz+shift))*amplitude;
    frequency*=1.75;amplitude*=.5;
    const next=-.9999987*px-.00159265*pz;pz=.00159265*px-.9999987*pz;px=next;
  }
  return sum*2.7;
}

/** u/v are normalized DOM coordinates, with v measured from the top. */
export function projectWaterPoint(noise: Uint8Array,time: number,u: number,v: number,aspect: number): Vec3 {
  const sx=(u*2-1)*aspect,sy=1-v*2;
  const ray=normalize(forward.map((f,i)=>f+(right[i]*sx+up[i]*sy)*.5773503) as Vec3);
  const point=(distance:number):Vec3=>eye.map((x,i)=>x+ray[i]*distance) as Vec3;
  let distance=(2.7*1.1-eye[1])/ray[1],previous=distance;
  for(let i=0;i<24;i++){
    const p=point(distance),gap=p[1]-waterHeightAt(noise,time,p[0],p[2]);
    if(gap<.01){
      let low=previous,high=distance;
      for(let j=0;j<6;j++){
        const mid=(low+high)*.5,p=point(mid);
        if(p[1]<waterHeightAt(noise,time,p[0],p[2]))high=mid;else low=mid;
      }
      return point((low+high)*.5);
    }
    previous=distance;distance+=Math.max(gap*.5,.1+distance*.01);
  }
  return point(distance);
}
