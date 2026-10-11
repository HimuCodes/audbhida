import { glyphGeometry } from './glyphs.ts';
import type { SignalEvent } from './generator.ts';
import type { SignalState } from './store.ts';
const color = (event: SignalEvent, entropy: number) => event.layer==='body' && entropy>.35 ? '#a67f82' : event.layer==='grain' && entropy>.55 ? '#6b8a70' : event.layer==='pulse' ? '#315bd6' : '#171714';
const flowerGlyph = (event: SignalEvent): 'bloom' | 'sprout' | undefined => event.flower;
const markType = (event: SignalEvent) => flowerGlyph(event) ?? (event.layer==='grain'?'packet':event.layer==='air'?'noise':event.layer);
export function position(event: SignalEvent, width:number, height:number, entropy:number, bars=4, page=0) {
  const step = event.step-page*bars*16;
  const x = 24+(step+.5)/(bars*16)*(width-56);
  const lane = event.layer==='pulse' ? .4+(event.midi-66)*-.018 : event.layer==='body' ? .69 : event.layer==='grain' ? .3 : .81;
  const y = height*lane+event.bend*entropy*height*.27;
  return {x,y};
}
export function scoreSVG(events:SignalEvent[], state:SignalState, width=900,height=320) {
  const guides=Array.from({length:4},(_,i)=>`<path d="M${24+i*(width-48)/4} 25V${height-20}" stroke="#171714" opacity=".08"/><text x="${24+i*(width-48)/4}" y="15" font-family="monospace" font-size="10" fill="#5f5d56">0${i+1}</text>`).join('');
  const marks=events.map(event=>{
    const {x,y}=position(event,width,height,state.entropy);
    const type=markType(event);
    return `<g transform="translate(${x-12} ${y-12})" stroke="${color(event,state.entropy)}" stroke-width="1.25" fill="none">${glyphGeometry(type,state.entropy,event.offsets).map(m=>`<path d="${m.d}" ${m.fill?'fill="currentColor"':''} color="${color(event,state.entropy)}" opacity="${m.opacity??1}"/>`).join('')}</g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="A sparse four-bar score of pulse, body, air, and grown flowers">${guides}${marks}</svg>`;
}
export function drawScore(canvas:HTMLCanvasElement, events:SignalEvent[], state:SignalState, step:number, selected=-1, reduced=false) {
  const g=canvas.getContext('2d'); if(!g)return;
  const {width,height}=canvas.getBoundingClientRect();
  const dpr=Math.min(devicePixelRatio||1,width<600?1.5:2);
  if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);}
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,width,height);
  const bars=width<600?2:4, page=bars===2?Math.floor(step/32):0;
  for(let i=0;i<bars;i++){
    const x=24+i*(width-48)/bars;
    g.strokeStyle=`rgba(23,23,20,${.12-state.entropy*.07})`;g.lineWidth=1;g.beginPath();g.moveTo(x,26);g.lineTo(x,height-20);g.stroke();
    g.fillStyle='#5f5d56';g.font='10px Consolas,monospace';g.fillText(`0${i+page*2+1}`,x,15);
  }
  let previous: {x:number;y:number}|undefined;
  events.forEach((event,index)=>{
    if(event.step<page*bars*16||event.step>=(page+1)*bars*16)return;
    const {x,y}=position(event,width,height,state.entropy,bars,page);
    const delta=step-event.step;
    const strike=!reduced&&state.playing&&delta>=0&&delta<.8;
    const memory = Math.max(.23,1-Math.max(0,delta)/(12+state.memory*8));
    g.save();g.globalAlpha=delta<-.8?.26:delta<0?.45:memory;
    g.strokeStyle=color(event,state.entropy);g.fillStyle=g.strokeStyle;g.lineWidth=strike?1.8:1.25;
    if(previous&&event.layer==='pulse'){
      g.globalAlpha*=.4;g.beginPath();g.moveTo(previous.x+10,previous.y);g.bezierCurveTo(x-35,previous.y,x-30,y+state.entropy*30,x-7,y);g.stroke();g.globalAlpha/= .4;
    }
    if(event.layer==='pulse')previous={x,y};
    if(state.entropy>.5&&event.layer==='body'){
      const gradient=g.createRadialGradient(x,y,2,x,y,35+state.entropy*30);gradient.addColorStop(0,'#c6a4a640');gradient.addColorStop(1,'#c6a4a600');g.fillStyle=gradient;g.fillRect(x-70,y-70,140,140);g.fillStyle=g.strokeStyle;
    }
    g.translate(x-12,y-12);
    const glyph=markType(event);
    if(event.flower==='bloom'){
      g.globalAlpha*=.32;g.beginPath();g.moveTo(12,20);g.bezierCurveTo(12+event.bend*14,28,12-event.bend*10,34,12+event.bend*8,44);g.stroke();g.globalAlpha/=.32;
    }
    if(event.flower==='sprout'){
      g.globalAlpha*=.3;g.beginPath();g.moveTo(12,22);g.lineTo(12+event.bend*10,32);g.stroke();g.globalAlpha/=.3;
    }
    for(const mark of glyphGeometry(glyph,state.entropy,event.offsets)){const alpha=g.globalAlpha;g.globalAlpha*=mark.opacity??1;const path=new Path2D(mark.d);mark.fill?g.fill(path):g.stroke(path);g.globalAlpha=alpha;}
    if(strike||index===selected){g.beginPath();g.arc(12,12,index===selected?19:15,0,Math.PI*2);g.stroke();}
    if(state.memory>3&&delta>1&&delta<state.memory*5){g.globalAlpha*=.18;g.translate(8+state.entropy*10,6);g.stroke(new Path2D(glyphGeometry('echo',state.entropy)[0].d));}
    g.restore();
  });
  if(!reduced&&state.playing){g.fillStyle='#171714';g.beginPath();g.arc(24+(step-page*bars*16)/(bars*16)*(width-56),height-12,2.5,0,Math.PI*2);g.fill();}
}
