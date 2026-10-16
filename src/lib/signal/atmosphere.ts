import {membraneRegions,tissueAmount,type MaterialDepth,type MaterialRegion} from './depth.ts';
import type {GardenState} from './garden.ts';
import type {paletteFor} from './palettes.ts';
type Palette=ReturnType<typeof paletteFor>;
type Project=(point:{x:number;y:number})=>{x:number;y:number};
export function atmosphereSize(width:number,height:number,preview=false){return{width:Math.min(preview?180:512,Math.max(96,Math.round(width*(preview?.2:.25)))),height:Math.min(320,Math.max(64,Math.round(height*.25))) };}
export function createAtmosphere(){
  const buffer=document.createElement('canvas');let last=-Infinity;const enableTissue=true,enableGlitch=true;
  function update(width:number,height:number,depth:MaterialDepth,palette:Palette,at:number,preview:boolean,reduced:boolean,project:Project){
    const{width:w,height:h}=atmosphereSize(width,height,preview);
    if(at-last<(preview?.2:.09)&&buffer.width===w&&buffer.height===h)return;
    last=at;buffer.width=w;buffer.height=h;const ctx=buffer.getContext('2d')!;ctx.clearRect(0,0,w,h);
    for(const[i,region]of depth.regions.entries()){
      const travel=reduced?0:Math.sin(at*.055+region.angle*4)*(.01+region.air*.025);
      const center=project({x:region.cx,y:region.cy}),x=(center.x/width+travel)*w,y=(center.y/height+travel*.6)*h,radius=Math.max(w,h)*(.15+region.air*.08);
      const gradient=ctx.createRadialGradient(x,y,0,x,y,radius);gradient.addColorStop(0,i%2?palette.rose:palette.signal);gradient.addColorStop(.5,palette.mint);gradient.addColorStop(1,`${palette.mint}00`);
      ctx.globalAlpha=.14+region.air*.2+region.strength*.1;ctx.fillStyle=gradient;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
    }
  }
  const shape=(region:MaterialRegion,project:Project,scale=1)=>{
    const points=region.irregularity.map((r,i)=>{const a=i/8*Math.PI*2+region.angle;return project({x:region.cx+Math.cos(a)*region.rx*r*scale,y:region.cy+Math.sin(a)*region.ry*r*scale});});
    const path=new Path2D();path.moveTo((points[0].x+points[1].x)/2,(points[0].y+points[1].y)/2);
    for(let i=1;i<=8;i++){const p=points[i%8],next=points[(i+1)%8];path.quadraticCurveTo(p.x,p.y,(p.x+next.x)/2,(p.y+next.y)/2);}path.closePath();return path;
  };
  return{
    buffer,
    drawBehind(ctx:CanvasRenderingContext2D,width:number,height:number,depth:MaterialDepth,palette:Palette,at:number,project:Project,preview:boolean,reduced:boolean,gain:number){
      update(width,height,depth,palette,at,preview,reduced,project);ctx.save();ctx.globalAlpha=(preview?.4:.85)*gain;ctx.drawImage(buffer,0,0,width,height);
      if(enableTissue&&!preview)for(const region of depth.regions){const amount=tissueAmount(region,depth);if(amount<.05)continue;ctx.globalAlpha=amount*.11*gain;ctx.fillStyle=palette.rose;ctx.fill(shape(region,project,.35+amount*.55));}
      if(!preview)for(const region of membraneRegions(depth,width<650)){
        const path=shape(region,project,.75+region.strength*.25);ctx.save();ctx.clip(path);ctx.globalAlpha=.24*gain;ctx.drawImage(buffer,3+region.angle*3,2,width,height);ctx.globalAlpha=.035*region.strength*gain;ctx.fillStyle=palette.signal;ctx.fill(path);ctx.restore();
        ctx.strokeStyle=palette.ink;ctx.lineWidth=.7;ctx.globalAlpha=.11*region.strength*gain;ctx.stroke(path);ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.globalAlpha=.5*region.strength*gain;ctx.stroke(path);
      }
      ctx.restore();
    },
    drawFront(ctx:CanvasRenderingContext2D,width:number,height:number,depth:MaterialDepth,garden:GardenState,palette:Palette,at:number,project:Project,preview:boolean,reduced:boolean,gain:number){
      if(preview)return;ctx.save();ctx.globalAlpha=.16*gain;ctx.drawImage(buffer,0,0,width,height);
      const glitch=depth.glitch;if(enableGlitch&&!reduced&&glitch&&at>=glitch.born&&at-glitch.born<glitch.life){const node=garden.nodes[glitch.node],p=project(node);ctx.save();ctx.beginPath();ctx.rect(p.x-40,p.y-16,80,32);ctx.clip();ctx.globalAlpha=.4;ctx.drawImage(buffer,glitch.offset,0,width,height);ctx.strokeStyle=palette.rose;ctx.globalAlpha=.35;ctx.beginPath();ctx.moveTo(p.x-25+glitch.offset,p.y-1);ctx.lineTo(p.x+28+glitch.offset,p.y+2);ctx.stroke();ctx.restore();}
      ctx.restore();
    },
  };
}
