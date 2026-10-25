import * as k from '../kit/iso-kit.mjs';
import * as A from '../kit/audit.mjs';
import {tubePieces,tubeSvg} from '../kit/tube.mjs';

export class Scene {
  constructor(id) {
    this.id=id;this.base={x:-190,y:-110,w:380,d:220,r:10};
    this.P=k.fitProjection([...k.boxCorners(this.base,-14,0),[-190,-110,80],[190,110,0]],800,500,{pad:30,azimuth:42,elevation:34});
    this.R=A.recorder(this.P);this.overlay=[];this.index=0;
  }
  at(p){return k.iso(p,this.P);}
  plane(x,y,z){const o=this.at([x,y,z]),u=this.at([x+1,y,z]),v=this.at([x,y+1,z]);return `matrix(${u[0]-o[0]} ${u[1]-o[1]} ${v[0]-o[0]} ${v[1]-o[1]} ${o[0]} ${o[1]})`;}
  ink(x,y,z,body){return `<g transform="${this.plane(x,y,z)}">${body}</g>`;}
  box(name,plan,z,h,{tone='mid',inner='',ground=false,part=''}={}){
    const shape=this.R.solid(A.slab(plan,z,h,{name,ground},6));
    const svg=k.solidSvg(k.slabOf(plan,z,h,this.P,6,.6),{tone,inner});
    return this.R.put({name,at:[plan.x+plan.w/2,plan.y+plan.d/2,z+h/2],svg:part?`<g data-part="${part}">${svg}</g>`:svg,shapes:[shape]});
  }
  round(name,x,y,r,z,h,{tone='mid',inner='',part=''}={}){
    const shape=this.R.solid(A.cylinder(x,y,r,z,h,{name}));
    const svg=k.solidSvg(k.cylinder(x,y,r,z,h,this.P,32,.4),{tone,inner});
    return this.R.put({name,at:[x,y,z+h/2],svg:part?`<g data-part="${part}">${svg}</g>`:svg,shapes:[shape]});
  }
  screw(x,y,z,part=''){
    const name=`fastener.${++this.index}`;
    this.round(name,x,y,1.5,z,.65,{tone:'mid',part,inner:k.lineSvg(k.lineOnTop([x-.65,y],[x+.65,y],z+.65,this.P),{tone:'lo',free:true})});
  }
  enclosure(name,x,y,w,d,h,{label='',part=''}={}){
    const plan={x,y,w,d,r:3};
    this.box(name+'.body',plan,0,h,{tone:'mid'});
    const text=label?this.ink(x+7,y+d*.6,h+.8,`<text class="engraving" font-size="4">${label}</text>`):'';
    this.box(name+'.lid',plan,h,.8,{tone:'hi',part,inner:text+k.lineSvg(k.planOutline(k.insetPlan(plan,3),h+.8,this.P,6),{tone:'faint'})});
    for(const [sx,sy]of k.corners(plan,5))this.screw(sx,sy,h+.8);
    return h+.8;
  }
  basePlate(){
    for(const [x,y]of k.corners(this.base,22))this.box(`stand.foot.${++this.index}`,{x:x-5,y:y-5,w:10,d:10,r:3},-14,6,{tone:'lo',ground:true});
    this.box('base',this.base,-8,8,{tone:'lo',inner:k.lineSvg(k.planOutline(k.insetPlan(this.base,5),0,this.P,6),{tone:'faint'})});
    for(const [x,y]of k.corners(this.base,10))this.screw(x,y,0);
  }
  tube(name,points,r,variant=''){
    this.R.route(name,points,r);
    for(const [index,piece]of tubePieces(points,r,this.P,{maxLength:28}).entries()){
      const shape=A.tube(piece.points,piece.radii,{name:`${name}.${index}`,owner:name,joined:true});
      const svg=tubeSvg(piece,{tone:'hi'});
      this.R.put({name:shape.name,at:piece.mid,svg:variant?`<g data-cable-variant="${variant}">${svg}</g>`:svg,shapes:[shape]});
    }
  }
  signal(id,points){
    const screen=points.map(p=>this.at(p));
    this.overlay.push(`<path data-path="${id}" d="${k.pathOf(screen)}" class="signal-route"/><path data-trail="${id}" d="${k.pathOf(screen)}" class="signal-trail" opacity="0"/><circle data-dot="${id}" r="3" cx="${screen[0][0]}" cy="${screen[0][1]}" class="signal-dot" opacity="0"/><text data-flight="${id}" class="flight-label" opacity="0"></text>`);
  }
  label(number,text,point,x,y,w=155){
    const p=this.at(point),end=[x+w/2,y+12];
    this.overlay.push(`<g class="component-label"><path d="M${p}L${end}"/><circle cx="${p[0]}" cy="${p[1]}" r="2.2"/><rect x="${x}" y="${y}" width="${w}" height="24" rx="4"/><text x="${x+8}" y="${y+16}">${number} · ${text}</text></g>`);
  }
  finish(label){
    const {items}=A.settle(this.R,this.P,{step:.75});
    if(process.argv.includes('--audit')){
      console.log(`\n${this.id}: ${this.R.solids.length} physical solids`);
      A.auditOrExit(this.R,this.P);
    }
    const svg=k.figureSvg({width:800,height:500,label,body:[...items.sort((a,b)=>a.key-b.key).map(item=>item.svg),...this.overlay]});
    return {svg,parts:this.R.solids.length,P:this.P};
  }
}

export function ruler(s,x,y,w,z){
  const plan={x,y,w,d:7,r:1};
  const ticks=k.topTicks(x+4,x+w-4,5,5,y,z+.5,[2,4],s.P);
  s.box('ruler.'+s.index,plan,z,.5,{tone:'hi',inner:k.lineSvg(ticks.minor,{tone:'lo'})+k.lineSvg(ticks.major,{tone:'mid'})});
}
export function panel(s,name,x,y,w,d,z,body){
  s.box(name,{x,y,w,d,r:2},z,.4,{tone:'hi',inner:s.ink(x,y,z+.4,body)});
}
export function knob(s,name,x,y,z){
  const inner=k.lineSvg(k.knurl(x,y,7,z,z+4,28,s.P),{tone:'lo'})+s.ink(x,y,z+4,`<path data-knob="${name}" d="M0 0V-5.5" class="dial-pointer"/>`);
  s.round(name,x,y,7,z,4,{tone:'mid',inner});
}
