import {paletteFor} from './palettes.ts';
import {createDepth,feedDepth} from './depth.ts';
import {createAtmosphere} from './atmosphere.ts';
import {createScene,feedScene,sceneProject,visibleBranch} from './scene-director.ts';
import {createBotanicalMaterial,drawFlowers} from './scene-material.ts';
import {drawPatch} from './scene-patch.ts';
import {createOptics} from './scene-optics.ts';
import { branchCurve } from './curves.ts';
import { growthProgress } from './garden.ts';
import { canonicalGlyphs, type GlyphPrimitive, type GlyphKind } from './glyphs.ts';
import { createEcology, feedGlyphs, expireGlyphs } from './glyph-events.ts';
import { glyphPosition } from './glyph-motion.ts';
import type { InstrumentArtwork } from './runtime.ts';
import { artworkSVG } from './audbhida-export.ts';

const paths=new Map<string,Path2D>();
function primitive(ctx:CanvasRenderingContext2D,mark:GlyphPrimitive){
  ctx.beginPath();
  if(mark.shape==='rect')ctx.roundRect(mark.x!,mark.y!,mark.width!,mark.height!,mark.rx??0);
  else if(mark.shape==='circle')ctx.arc(mark.cx!,mark.cy!,mark.r!,0,Math.PI*2);
  else{let path=paths.get(mark.d!);if(!path){path=new Path2D(mark.d!);paths.set(mark.d!,path);}mark.fill?ctx.fill(path):ctx.stroke(path);return;}
  mark.fill?ctx.fill():ctx.stroke();
}
function drawGlyph(ctx:CanvasRenderingContext2D,kind:GlyphKind,x:number,y:number,colour:string,scale=.28,angle=0){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);ctx.translate(-75,-75);ctx.lineWidth=2;ctx.lineCap='square';ctx.lineJoin='miter';ctx.fillStyle=ctx.strokeStyle=colour;
  for(const mark of canonicalGlyphs[kind]){ctx.save();ctx.globalAlpha*=mark.opacity??1;primitive(ctx,mark);ctx.restore();}ctx.restore();
}

export function createAudbhidaArtwork(seed:string,root:HTMLElement):InstrumentArtwork{
  let ecology=createEcology(seed,innerWidth<650?24:40);
  let palette=paletteFor(seed),depth=createDepth(seed,innerWidth<650),scene=createScene(seed),atmosphere=createAtmosphere(),botanical=createBotanicalMaterial(),optics=createOptics(seed),wasPreview=root.dataset.preview==='true',promotedAt=-Infinity;
  return{
    reset(next){ecology=createEcology(next,innerWidth<650?24:40);palette=paletteFor(next);depth=createDepth(next,innerWidth<650);scene=createScene(next);atmosphere=createAtmosphere();botanical=createBotanicalMaterial();optics=createOptics(next);},
    exportSVG(garden,at){return artworkSVG(garden,ecology,at,palette,depth);},
    feed(event,garden,at,state){const ordinal=ecology.events;feedGlyphs(ecology,garden,event,at,state);feedDepth(depth,garden,event,at,state);feedScene(scene,garden,event,at,state,ecology.glyphs.filter(glyph=>Number(glyph.id.split(':')[0])===ordinal));},
    draw(canvas,garden,at,reduced,aim){
      expireGlyphs(ecology,at);
      const ctx=canvas.getContext('2d');if(!ctx)return;
      const {width,height}=canvas.getBoundingClientRect(),preview=root.dataset.preview==='true',dpr=preview?1:Math.min(devicePixelRatio||1,width<650?1.5:2);
      ecology.cap=preview?12:width<650?24:40;
      if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);}
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle=palette.base;ctx.fillRect(0,0,width,height);
      if(wasPreview&&!preview)promotedAt=performance.now();wasPreview=preview;const matterGain=preview?1:Math.min(1,(performance.now()-promotedAt)/250);
      const world=sceneProject(scene.plan,innerWidth,innerHeight),project=(point:{x:number;y:number})=>{const p=world(point);return{x:p.x*width/innerWidth,y:p.y*height/innerHeight};};
      atmosphere.draw(ctx,width,height,scene,palette,at,preview,reduced);
      ctx.save();ctx.globalAlpha=matterGain;botanical.draw(ctx,garden,scene,palette,at,width,height,project,preview,reduced);ctx.restore();
      ctx.lineCap='round';ctx.strokeStyle=palette.ink;
      let visible=0,stemStep=0,priorStem=garden.nodes[0];
      for(const [index,node] of garden.nodes.entries()){
        if(node.parent===null)continue;
        const progress=growthProgress(node,at,reduced);if(!progress)continue;
        // A continuous, simplified vascular stem; the remaining topology is selectively expressed.
        if(node.trunk){if(++stemStep%3&&index!==garden.trunk)continue;}else if(!visibleBranch(scene.plan,index))continue;
        visible++;
        const curve=branchCurve(node.trunk?priorStem:garden.nodes[node.parent],node,progress),a=project(curve.start),b=project(curve.end),c1=project(curve.c1),c2=project(curve.c2);
        if(node.trunk)priorStem=node;
        ctx.strokeStyle=node.trunk?palette.leaf:palette.signal;
        ctx.globalAlpha=node.trunk?.7:scene.plan.kind==='botanical-blueprint'?.2:.22;ctx.lineWidth=Math.max(.5,Math.min(2,node.thickness*.8));
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.bezierCurveTo(c1.x,c1.y,c2.x,c2.y,b.x,b.y);ctx.stroke();
      }
      ctx.globalAlpha=1;drawFlowers(ctx,ecology.flowers,garden,scene,palette,at,width,height,project,preview,reduced);
      optics.draw(ctx,canvas,garden,scene,palette,at,width,height,project,preview,reduced);
      drawPatch(ctx,garden,scene,palette,at,width,height,project,preview,reduced);
      ctx.globalAlpha=.45;
      const origin=project(garden.nodes[0]);drawGlyph(ctx,'anchor',origin.x,origin.y,palette.ink,.2);
      for(const leaf of garden.leaves.filter(leaf=>leaf.kind==='spore'&&at>=leaf.born&&at-leaf.born<3).slice(-4)){
        const node=garden.nodes[leaf.node],travel=reduced?1:Math.min(1,(at-leaf.born)/3),point=project({x:node.x+Math.cos(leaf.angle)*leaf.length*travel,y:node.y+Math.sin(leaf.angle)*leaf.length*travel});
        ctx.globalAlpha=(1-travel)*.5;ctx.fillStyle=palette.mint;ctx.beginPath();ctx.arc(point.x,point.y,1.2,0,Math.PI*2);ctx.fill();
      }
      for(const glyph of ecology.glyphs){
        if(glyph.kind==='bloom')continue;
        const life=Math.max(0,(at-glyph.born)/glyph.lifetime),fade=Math.min(1,(1-life)*4);
        ctx.globalAlpha=fade*(glyph.kind==='body'?.25:.65);
        const point=project(glyphPosition(glyph,garden,at,reduced));
        if(glyph.kind==='packet'){
          // The canonical nine dots queue individually along the shared branch.
          for(const [index,mark]of canonicalGlyphs.packet.entries()){
            const dot=project(glyphPosition(glyph,garden,at,reduced,index*.09));
            ctx.fillStyle=palette.signal;ctx.beginPath();ctx.arc(dot.x+(mark.cx!-71)*.16,dot.y+(mark.cy!-73)*.16,1.1,0,Math.PI*2);ctx.fill();
          }
        }else if(glyph.kind==='echo'){
          for(const [index,mark]of canonicalGlyphs.echo.entries()){
            const echo=project(glyphPosition(glyph,garden,at,reduced,index*.25));ctx.save();ctx.translate(echo.x,echo.y);ctx.scale(.28,.28);ctx.translate(-75,-75);ctx.lineWidth=2;ctx.strokeStyle=palette[glyph.colour];ctx.globalAlpha*=mark.opacity??1;primitive(ctx,mark);ctx.restore();
          }
        }else{
          const start=project(garden.nodes[glyph.path[0]]),end=project(garden.nodes[glyph.path.at(-1)!]);
          const angle=glyph.kind==='vector'?Math.atan2(end.y-start.y,end.x-start.x):glyph.kind==='error'?Math.PI:0;
          drawGlyph(ctx,glyph.kind,point.x,point.y,palette[glyph.colour],glyph.kind==='body'?.2:.19,angle);
        }
      }
      for(const flower of ecology.flowers){const point=project(garden.nodes[flower.node]);ctx.globalAlpha=.45;drawGlyph(ctx,'bloom',point.x,point.y,palette.signal,.14,flower.angle);}
      ctx.globalAlpha=1;
      if(aim){const point=project({x:65+aim.step/63*850,y:280-(aim.midi-72)*8});ctx.strokeStyle=palette.signal;ctx.lineWidth=1;ctx.beginPath();ctx.arc(point.x,point.y,9,0,Math.PI*2);ctx.stroke();}
      root.dataset.glyphs=String(ecology.glyphs.length);root.dataset.flowers=String(ecology.flowers.length);root.dataset.semanticEvents=String(ecology.events);
      root.dataset.palette=palette.name;root.dataset.scene=scene.plan.kind;root.dataset.visibleBranches=String(visible);root.dataset.panes=String(scene.panes.filter(pane=>at-pane.born<pane.life).length);
      root.dataset.membranes='0';root.dataset.tissue=String(depth.regions.filter(region=>region.strength>.15).length);root.dataset.glitches=String(depth.glitches);
      root.dataset.holding=String(ecology.glyphs.filter(glyph=>glyph.held).length);
      root.dataset.renderCount=String(Number(root.dataset.renderCount??0)+1);
    },
  };
}
