import {stream} from '../signal/prng.ts';
import {clamp,type Vec3} from './math.ts';
export interface Impulse {position:Vec3;energy:number;tick:number;}
export class EnvironmentField {
  readonly width=32;readonly height=24;readonly values=new Float32Array(32*24*2);
  impulses:Impulse[]=[];
  private phase:number;
  constructor(seed:string){this.phase=stream(seed,'botanical-weather')()*6.28;}
  disturb(position:Vec3,energy:number,tick:number){this.impulses.push({position,energy,tick});this.impulses=this.impulses.slice(-8);}
  step(tick:number,variation:number) {
    const t=tick/30;this.impulses=this.impulses.filter(p=>tick-p.tick<150);
    const gust=Math.pow(Math.max(0,Math.sin(t*.19+this.phase)),4);
    for(let y=0;y<this.height;y++)for(let x=0;x<this.width;x++) {
      const px=x/(this.width-1)*6-3,pz=y/(this.height-1)*4-2,i=(y*this.width+x)*2;
      let vx=(.04+gust*.28)*Math.sin(px*.7+pz*.4+t*.65+this.phase),vz=(.02+gust*.12)*Math.cos(px*.6-pz*.8+t*.42+this.phase);
      for(const impulse of this.impulses){const dx=px-impulse.position[0],dz=pz-impulse.position[2],age=(tick-impulse.tick)/30,amount=Math.exp(-(dx*dx+dz*dz)*2)*Math.exp(-age*1.7)*impulse.energy;vx+=amount*Math.cos(age*3);vz+=amount*.3;}
      this.values[i]=vx*(.55+variation*.7);this.values[i+1]=vz*(.55+variation*.7);
    }
  }
  sample(p:Vec3):[number,number] {
    const x=clamp((p[0]+3)/6)*(this.width-1),y=clamp((p[2]+2)/4)*(this.height-1),ix=Math.min(this.width-2,Math.floor(x)),iy=Math.min(this.height-2,Math.floor(y)),fx=x-ix,fy=y-iy;
    const at=(a:number,b:number,c:number)=>this.values[(b*this.width+a)*2+c],interpolate=(c:number)=>(at(ix,iy,c)*(1-fx)+at(ix+1,iy,c)*fx)*(1-fy)+(at(ix,iy+1,c)*(1-fx)+at(ix+1,iy+1,c)*fx)*fy;
    return [interpolate(0),interpolate(1)];
  }
}
