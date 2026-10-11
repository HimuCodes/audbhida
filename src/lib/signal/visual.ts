import { glyphGeometry } from './glyphs.ts';
import { hash } from './prng.ts';
import type { SignalEvent } from './generator.ts';
import type { SignalState } from './store.ts';
const color = (event: SignalEvent, entropy: number) => event.layer==='body' && entropy>.35 ? '#a67f82' : event.layer==='grain' && entropy>.55 ? '#6b8a70' : event.layer==='pulse' ? '#315bd6' : '#171714';
const flowerGlyph = (event: SignalEvent): 'bloom' | 'sprout' | undefined => event.flower;
const markType = (event: SignalEvent) => event.plant ? 'plant' : (event.layer==='grain'?'packet':event.layer==='air'?'noise':event.layer);
// The garden vine. Phases come from a pure hash of the seed: deterministic,
// shared by canvas + SVG, and rendering never advances the PRNG stream.
export function spineY(stepAbs:number, height:number, entropy:number, seed:string) {
  const t = stepAbs/64;
  const p1 = (hash(seed+':spine:a')%628)/100, p2 = (hash(seed+':spine:b')%628)/100;
  return height*.52
    + Math.sin(t*Math.PI*2*1.17+p1)*height*(.045+entropy*.06)
    + Math.sin(t*Math.PI*2*2.43+p2)*height*(.018+entropy*.035);
}
export function position(event: SignalEvent, width:number, height:number, entropy:number, bars=4, page=0, seed='73F2') {
  const step = event.step-page*bars*16;
  const x = 24+(step+.5)/(bars*16)*(width-56);
  const vine = spineY(event.step,height,entropy,seed);
  const off = event.layer==='pulse' ? (66-event.midi)*height*.012+event.bend*entropy*height*.12
    : event.layer==='body' ? height*.15
    : event.layer==='grain' ? -height*.2 : -height*.11;
  return {x,y:vine+off,vine};
}
function spinePath(width:number,height:number,entropy:number,seed:string,bars:number,page:number) {
  const pts:string[] = [];
  for(let i=0;i<=bars*16;i+=2){
    const abs = page*bars*16+i;
    const x = 24+(i+.5)/(bars*16)*(width-56);
    pts.push(`${i===0?'M':'L'}${x.toFixed(1)} ${spineY(abs,height,entropy,seed).toFixed(1)}`);
  }
  return pts.join(' ');
}
export function scoreSVG(events:SignalEvent[], state:SignalState, width=900,height=320) {
  const ticks=Array.from({length:5},(_,i)=>{const x=24+i*(width-48)/4;return `<path d="M${x} ${height-24}V${height-14}" stroke="#171714" opacity=".25"/>${i<4?`<text x="${x-4}" y="${height-2}" font-family="monospace" font-size="10" fill="#5f5d56">0${i+1}</text>`:''}`;}).join('');
  const vine=`<path d="${spinePath(width,height,state.entropy,state.seed,4,0)}" stroke="#171714" opacity=".55" stroke-width="1.1" fill="none"/>`;
  const marks=events.map(event=>{
    const {x,y,vine:vy}=position(event,width,height,state.entropy,4,0,state.seed);
    const type=markType(event);
    const branch=`<path d="M${x.toFixed(1)} ${vy.toFixed(1)}C${x.toFixed(1)} ${((vy+y)/2).toFixed(1)} ${x.toFixed(1)} ${((vy+y)/2).toFixed(1)} ${x.toFixed(1)} ${(y-8).toFixed(1)}" stroke="${color(event,state.entropy)}" opacity=".3" fill="none"/>`;
    return `${branch}<g transform="translate(${(x-12).toFixed(1)} ${(y-12).toFixed(1)})" stroke="${color(event,state.entropy)}" stroke-width="1.25" fill="none">${glyphGeometry(type,state.entropy,event.offsets).map(m=>`<path d="${m.d}" ${m.fill?'fill="currentColor"':''} color="${color(event,state.entropy)}" opacity="${m.opacity??1}"/>`).join('')}</g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="A four-bar signal garden: a spine vine carrying pulse, body, air, and grown flowers">${ticks}${vine}${marks}</svg>`;
}
export function drawScore(canvas:HTMLCanvasElement, events:SignalEvent[], state:SignalState, step:number, selected=-1, reduced=false) {
  const g=canvas.getContext('2d'); if(!g)return;
  const {width,height}=canvas.getBoundingClientRect();
  const dpr=Math.min(devicePixelRatio||1,width<600?1.5:2);
  if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);}
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,width,height);
  const bars=width<600?2:4, page=bars===2?Math.floor(step/32):0;
  g.fillStyle='#5f5d56';g.font='10px Consolas,monospace';
  for(let i=0;i<=bars;i++){
    const x=24+i*(width-48)/bars;
    g.strokeStyle='rgba(23,23,20,.25)';g.lineWidth=1;g.beginPath();g.moveTo(x,height-24);g.lineTo(x,height-14);g.stroke();
    if(i<bars)g.fillText(`0${i+page*2+1}`,x-4,height-2);
  }
  g.strokeStyle='rgba(23,23,20,.55)';g.lineWidth=1.1;g.beginPath();
  for(let i=0;i<=bars*16;i+=1){
    const abs=page*bars*16+i;
    const x=24+(i+.5)/(bars*16)*(width-56);
    const y=spineY(abs,height,state.entropy,state.seed);
    if(i===0)g.moveTo(x,y);else g.lineTo(x,y);
  }
  g.stroke();
  events.forEach((event,index)=>{
    if(event.step<page*bars*16||event.step>=(page+1)*bars*16)return;
    const {x,y,vine}=position(event,width,height,state.entropy,bars,page,state.seed);
    const delta=step-event.step;
    const strike=!reduced&&state.playing&&delta>=0&&delta<.8;
    const memory = Math.max(.23,1-Math.max(0,delta)/(12+state.memory*8));
    g.save();g.globalAlpha=delta<-.8?.26:delta<0?.45:memory;
    g.strokeStyle=color(event,state.entropy);g.fillStyle=g.strokeStyle;g.lineWidth=strike?1.8:1.25;
    g.globalAlpha*=.32;g.beginPath();g.moveTo(x,vine);
    g.bezierCurveTo(x,y+(vine-y)*.15+state.entropy*8,x,y-(y-vine)*.2-state.entropy*8,x,y-8);g.stroke();g.globalAlpha/=.32;
    if(state.entropy>.5&&event.layer==='body'){
      const gradient=g.createRadialGradient(x,y,2,x,y,35+state.entropy*30);gradient.addColorStop(0,'#c6a4a640');gradient.addColorStop(1,'#c6a4a600');g.fillStyle=gradient;g.fillRect(x-70,y-70,140,140);g.fillStyle=g.strokeStyle;
    }
    g.translate(x-12,y-12);
    const glyph=markType(event);
    for(const mark of glyphGeometry(glyph,state.entropy,event.offsets)){const alpha=g.globalAlpha;g.globalAlpha*=mark.opacity??1;const path=new Path2D(mark.d);mark.fill?g.fill(path):g.stroke(path);g.globalAlpha=alpha;}
    // A grown flower rides alongside its layer mark instead of replacing it.
    const flower=flowerGlyph(event);
    if(flower){g.save();g.translate(0,-13);g.globalAlpha*=.85;g.strokeStyle='#6b8a70';g.fillStyle=g.strokeStyle;
      for(const mark of glyphGeometry(flower,state.entropy,event.offsets)){const a=g.globalAlpha;g.globalAlpha*=mark.opacity??1;const p2=new Path2D(mark.d);mark.fill?g.fill(p2):g.stroke(p2);g.globalAlpha=a;}
      g.restore();}
    if(strike||index===selected){g.beginPath();g.arc(12,12,index===selected?19:15,0,Math.PI*2);g.stroke();}
    if(state.memory>3&&delta>1&&delta<state.memory*5){g.globalAlpha*=.18;g.translate(8+state.entropy*10,6);g.stroke(new Path2D(glyphGeometry('echo',state.entropy)[0].d));}
    g.restore();
  });
  const playX=24+(step-page*bars*16+.5)/(bars*16)*(width-56);
  const playY=spineY(step,height,state.entropy,state.seed);
  g.fillStyle='#171714';g.beginPath();g.arc(playX,playY,3.3,0,Math.PI*2);g.fill();
  if(!reduced){g.strokeStyle='rgba(23,23,20,.18)';g.beginPath();g.arc(playX,playY,9,0,Math.PI*2);g.stroke();}
}
