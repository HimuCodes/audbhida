import {Scene,panel,ruler,knob} from './scene.mjs';
import {tubePieces,tubeSvg} from '../kit/tube.mjs';
export function cablescope(distance=.65,variants=true){
  const s=new Scene('cablescope');s.basePlate();
  const source=s.enclosure('pulse',-170,20,52,40,20,{label:'STEP / +1'});
  panel(s,'pulse.meter',-162,27,34,19,source,'<path d="M3 15H9V6H26" class="printed"/><circle data-led="launch" cx="28" cy="5" r="2" class="indicator"/>');
  s.box('launch.connector',{x:-118,y:34,w:8,d:12,r:1},5,13,{tone:'hi'});
  for(const y of [18,53]){s.box('rail.'+y,{x:-70,y,w:220,d:4,r:1},0,4,{tone:'mid'});for(const x of [-76,150])s.box(`stop.${x}.${y}`,{x,y:y-2,w:6,d:8,r:1},0,7,{tone:'hi'});}
  ruler(s,-65,76,211,0);
  const end=-110+228*distance,part='moving-load';
  s.box('load.carriage',{x:end+2,y:18,w:26,d:39,r:2},4,3,{tone:'hi',part});
  s.box('load.body',{x:end+8,y:30,w:18,d:22,r:1},7,10,{tone:'mid',part});
  s.box('load.lid',{x:end+8,y:30,w:18,d:22,r:1},17,.6,{tone:'hi',part,inner:s.ink(end+10,38,17.6,'<text data-load-name class="engraving" font-size="3.2">OPEN</text>')});
  for(const [dx,dy]of [[11,33],[23,33],[11,49],[23,49]])s.screw(end+dx,dy,17.6,part);
  s.box('load.connector',{x:end,y:35,w:8,d:10,r:1},9,5,{tone:'hi',part});
  s.tube('test.coax',[[-110,40,11.5],[end,40,11.5]],1.5,String(distance));
  if(variants)for(const d of [.3,.65,.9,1].filter(d=>d!==distance)){
    const points=[[-110,40,11.5],[-110+228*d,40,11.5]],markup=tubePieces(points,1.5,s.P,{maxLength:28}).map(p=>tubeSvg(p,{tone:'hi'})).join('');
    s.overlay.push(`<g data-cable-variant="${d}" opacity="0">${markup}</g>`);
  }
  knob(s,'distance',-140,83,0);knob(s,'load',-105,83,0);
  const board=(name,x,y,w,d)=>{for(const [dx,dy]of [[5,5],[w-5,5],[5,d-5],[w-5,d-5]])s.round(`${name}.stand.${dx}.${dy}`,x+dx,y+dy,2,0,5,{tone:'mid'});s.box(name+'.pcb',{x,y,w,d,r:2},5,2,{tone:'mid'});};
  board('stm32',-170,-90,60,48);
  s.box('stm32.chip',{x:-156,y:-78,w:27,d:24,r:1},7,4,{tone:'lo',inner:s.ink(-154,-69,11,'<text class="engraving" font-size="3.6">STM32</text><text y="6" class="engraving" font-size="3">F303RE</text>')});
  for(let i=0;i<5;i++)s.box('stm32.pad.'+i,{x:-164+i*10,y:-47,w:3,d:3,r:.4},7,.5,{tone:'hi'});
  s.box('stm32.usb',{x:-110,y:-69,w:6,d:14,r:1},5,6,{tone:'hi'});
  panel(s,'stm32.rx',-126,-84,10,6,7,'<circle data-led="adc" cx="5" cy="3" r="1.4" class="indicator"/>');
  board('pi',-87,-98,76,58);
  s.box('pi.processor',{x:-70,y:-84,w:24,d:22,r:1},7,3,{tone:'hi'});
  for(let i=0;i<4;i++)s.box('pi.cooler.'+i,{x:-68+i*5,y:-82,w:2.5,d:18,r:.4},10,2,{tone:'mid'});
  for(let i=0;i<2;i++)s.box('pi.usb.'+i,{x:-78+i*23,y:-40,w:17,d:6,r:1},5,9,{tone:'hi'});
  panel(s,'pi.services',-82,-94,61,8,7,'<text x="2" y="6" class="engraving" font-size="3.3">Go / SQLite / FastAPI</text>');
  panel(s,'pi.led',-29,-63,11,7,7,'<circle data-led="gateway" cx="3" cy="3.5" r="1.3" class="indicator"/><circle data-led="inference" cx="8" cy="3.5" r="1.3" class="indicator"/>');
  const dashboard=s.enclosure('dashboard',24,-94,137,78,26,{label:'Next.js / scan view'});
  panel(s,'dashboard.screen',32,-86,110,53,dashboard,'<rect width="110" height="53" rx="1" class="scope-ground"/><path d="M3 14H99M3 30H99M3 46H99M23 3V50M46 3V50M69 3V50" class="screen-grid"/><path data-trace d="M3 46H11V30H60V14H89" class="scope-trace"/><text x="94" y="9" class="engraving" font-size="4">Vsrc</text><text x="100" y="48" class="engraving" font-size="4">t</text>');
  s.round('dashboard.key',151,-49,3,dashboard,2,{tone:'hi'});
  s.signal('outgoing',[[-110,40,13],[end,40,13]]);
  s.signal('adc',[[-145,20,22],[-145,-42,14]]);
  s.signal('uart',[[-104,-62,12],[-87,-62,12]]);
  s.signal('result',[[-11,-60,13],[24,-60,23]]);
  const unit=s.at([1,0,0]),zero=s.at([0,0,0]);s.overlay.push(`<g data-cable-basis data-unit-x="${unit[0]-zero[0]}" data-unit-y="${unit[1]-zero[1]}"></g>`);
  s.label(1,'Pulse / source terminal',[-145,38,22],5,240,205);
  s.label(2,'Adjustable load / rail',[80,55,4],430,472,220);
  s.label(3,'STM32 / ADC + UART',[-140,-65,12],8,60,200);
  s.label(4,'Pi 5 / gateway + model',[-48,-75,12],305,35,210);
  s.label(5,'Next.js / source voltage',[90,-60,28],580,170,210);
  const result=s.finish('CableScope: adjustable terminated cable, pulse source, STM32 ADC, Raspberry Pi services and Next.js source-voltage dashboard. Schematic hardware and illustrative timings.');
  return {...result,id:'cablescope',title:'CableScope',subtitle:'Reflection → acquisition → an inspectable result.',caption:'An idealised single-load TDR experiment connected to CableScope’s project architecture. The STM32 acquires the waveform; Go/SQLite, FastAPI/PyTorch and the dashboard run on Pi 5. Traces, distances and service timings are illustrative; classification below is a rule-based demonstration, not live model inference.',legend:['Coax / incident and reflected voltage','ADC → UART / acquired samples','Pi services → dashboard / illustrative result'],controls:'cable'};
}
