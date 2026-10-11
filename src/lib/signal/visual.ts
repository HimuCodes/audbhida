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
export function spinePoint(stepAbs:number, width:number, height:number, entropy:number, seed:string, bars=4, page=0) {
  const s = stepAbs-page*bars*16;
  return { x: 24+(s+.5)/(bars*16)*(width-56), y: spineY(stepAbs,height,entropy,seed) };
}
export function position(event: SignalEvent, width:number, height:number, entropy:number, bars=4, page=0, seed='73F2') {
  const anchor = spinePoint(event.step,width,height,entropy,seed,bars,page);
  // Branches lean, alternate direction, and are far shorter than a flat tick.
  // phase comes from offsets we already have, so this costs no extra randomness.
  const phase = (event.offsets[0] ?? 0) + .5;
  const organic = .35 + entropy * .8;
  const polarity = event.layer==='body' ? 1 : event.layer==='air' ? -1 : (phase > .5 ? 1 : -1);
  const len = event.layer==='body' ? 26 : event.layer==='air' ? 46 : event.layer==='grain' ? 34 : 26;
  const pitch = event.layer==='pulse' ? (66-event.midi)*height*.006 : 0;
  const dy = polarity*len*organic + pitch + event.bend*entropy*10;
  const dx = Math.cos(phase*5.2)*len*.45*organic;
  return {x:anchor.x+dx, y:anchor.y+dy, vine:anchor.y, ax:anchor.x};
}
function spinePath(width:number,height:number,entropy:number,seed:string,bars:number,page:number) {
  const pts:string[] = [];
  for(let i=0;i<=bars*16;i+=2){
    const p = spinePoint(page*bars*16+i,width,height,entropy,seed,bars,page);
    pts.push(`${i===0?'M':'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
  }
  return pts.join(' ');
}
// Soft washes behind each bar give the field depth. They used to be gated
// behind entropy > .5 while the default is .31, so they never rendered.
function washes(width:number,height:number,entropy:number,seed:string,bars:number,page:number) {
  return Array.from({length:bars},(_,i)=>{
    const a = spinePoint(page*bars*16+i*16+.2,width,height,entropy,seed,bars,page);
    const b = spinePoint(page*bars*16+(i+1)*16-.2,width,height,entropy,seed,bars,page);
    return { cx:(a.x+b.x)/2, cy:(a.y+b.y)/2, rx:Math.max(60,(b.x-a.x)*.55), rose:i%2===0, alpha:(.6+entropy*.8) };
  });
}
export function scoreSVG(events:SignalEvent[], state:SignalState, width=900,height=320) {
  const ticks=Array.from({length:5},(_,i)=>{const x=24+i*(width-48)/4;return `<path d="M${x} ${height-24}V${height-14}" stroke="#171714" opacity=".25"/>${i<4?`<text x="${x-4}" y="${height-2}" font-family="monospace" font-size="10" fill="#5f5d56">0${i+1}</text>`:''}`;}).join('');
  const fields=washes(width,height,state.entropy,state.seed,4,0).map((w,i)=>`<ellipse cx="${w.cx.toFixed(1)}" cy="${w.cy.toFixed(1)}" rx="${w.rx.toFixed(1)}" ry="${(height*.12).toFixed(1)}" fill="url(#wash${i})"/>`).join('');
  const defs=`<defs>${washes(width,height,state.entropy,state.seed,4,0).map((w,i)=>`<radialGradient id="wash${i}"><stop offset="0" stop-color="${w.rose?'#caa7a0':'#a8c4b5'}" stop-opacity="${(.1*w.alpha).toFixed(3)}"/><stop offset="1" stop-color="#f2f0e9" stop-opacity="0"/></radialGradient>`).join('')}</defs>`;
  const vine=`<path d="${spinePath(width,height,state.entropy,state.seed,4,0)}" stroke="#171714" opacity=".55" stroke-width="1.1" fill="none"/>`;
  const marks=events.map(event=>{
    const {x,y,vine:vy,ax}=position(event,width,height,state.entropy,4,0,state.seed);
    const type=markType(event);
    const b1y=(vy+(y-vy)*.1*state.entropy), b2y=(y-(y-vy)*.18*state.entropy);
    const branch=`<path d="M${ax.toFixed(1)} ${vy.toFixed(1)}C${(ax+(x-ax)*.35).toFixed(1)} ${b1y.toFixed(1)} ${(ax+(x-ax)*.72).toFixed(1)} ${b2y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}" stroke="${color(event,state.entropy)}" opacity=".3" fill="none"/>`;
    return `${branch}<g transform="translate(${(x-12).toFixed(1)} ${(y-12).toFixed(1)})" stroke="${color(event,state.entropy)}" stroke-width="1.25" fill="none">${glyphGeometry(type,state.entropy,event.offsets).map(m=>`<path d="${m.d}" ${m.fill?'fill="currentColor"':''} color="${color(event,state.entropy)}" opacity="${m.opacity??1}"/>`).join('')}</g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="A four-bar signal garden: a spine vine carrying pulse, body, air, and grown flowers">${defs}${ticks}${fields}${vine}${marks}</svg>`;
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
  for(const w of washes(width,height,state.entropy,state.seed,bars,page)){
    const grad=g.createRadialGradient(w.cx,w.cy,2,w.cx,w.cy,w.rx);
    grad.addColorStop(0,`rgba(${w.rose?'202,167,160':'168,196,181'},${(.1*w.alpha).toFixed(3)})`);
    grad.addColorStop(1,'rgba(242,240,233,0)');
    g.fillStyle=grad;
    g.beginPath();g.ellipse(w.cx,w.cy,w.rx,height*.12,0,0,Math.PI*2);g.fill();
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
    const {x,y,vine,ax}=position(event,width,height,state.entropy,bars,page,state.seed);
    const delta=step-event.step;
    const strike=!reduced&&state.playing&&delta>=0&&delta<.8;
    const memory = Math.max(.23,1-Math.max(0,delta)/(12+state.memory*8));
    g.save();g.globalAlpha=delta<-.8?.26:delta<0?.45:memory;
    g.strokeStyle=color(event,state.entropy);g.fillStyle=g.strokeStyle;g.lineWidth=strike?1.8:1.25;
    g.globalAlpha*=.32;g.beginPath();g.moveTo(ax,vine);
    g.bezierCurveTo(ax+(x-ax)*.35,vine+(y-vine)*.1*state.entropy,ax+(x-ax)*.72,y-(y-vine)*.18*state.entropy,x,y);g.stroke();g.globalAlpha/=.32;
    g.translate(x-12,y-12);
    const glyph=markType(event);
    for(const mark of glyphGeometry(glyph,state.entropy,event.offsets)){const alpha=g.globalAlpha;g.globalAlpha*=mark.opacity??1;const path=new Path2D(mark.d);mark.fill?g.fill(path):g.stroke(path);g.globalAlpha=alpha;}
    // A grown flower rides alongside its layer mark instead of replacing it.
    const flower=flowerGlyph(event);
    if(flower){g.save();g.translate(0,-13);const gs=.6+state.growth*.2;g.scale(gs,gs);g.globalAlpha*=.85;g.strokeStyle='#6b8a70';g.fillStyle=g.strokeStyle;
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
