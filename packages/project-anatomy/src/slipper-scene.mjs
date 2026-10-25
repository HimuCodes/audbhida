import {Scene,panel} from './scene.mjs';

export function slipperZero(){
  const s=new Scene('slipper-zero');s.basePlate();
  const ap=s.enclosure('access-point',-170,-87,65,50,23,{label:'AP / CH 6',part:'role-ap'});
  s.round('ap.antenna',-155,-72,2,ap,36,{tone:'mid'});
  for(let i=0;i<3;i++)s.box(`ap.led.${i}`,{x:-139+i*8,y:-79,w:3,d:3,r:.5},ap,.5,{tone:'hi'});

  // An upright, supported screen and an engraved keyboard, not an invented device UI.
  s.box('client.base',{x:20,y:-95,w:140,d:70,r:3},0,4,{tone:'mid',part:'role-client'});
  s.box('client.screen',{x:20,y:-95,w:140,d:4,r:2},4,55,{tone:'mid',part:'role-client'});
  s.box('client.bezel',{x:26,y:-91,w:128,d:.8,r:1},9,44,{tone:'hi'});
  const face=(x,y,z,body)=>{const o=s.at([x,y,z]),u=s.at([x+1,y,z]),v=s.at([x,y,z-1]);return `<g transform="matrix(${u[0]-o[0]} ${u[1]-o[1]} ${v[0]-o[0]} ${v[1]-o[1]} ${o[0]} ${o[1]})">${body}</g>`;};
  s.box('client.display',{x:30,y:-90.2,w:120,d:.2,r:.4},13,36,{tone:'lo',inner:face(36,-90,43,'<text class="engraving" font-size="6">garden-lab</text><text y="10" class="engraving" font-size="4">STATION / 02:…:20</text><path d="M0 18H55M0 23H35" class="printed"/>')});
  for(const x of [28,146])s.box(`client.hinge.${x}`,{x,y:-91,w:6,d:5,r:1},4,3,{tone:'hi'});
  panel(s,'client.keyboard',30,-80,120,36,4,Array.from({length:4},(_,r)=>Array.from({length:10},(_,c)=>`<rect x="${4+c*11}" y="${3+r*8}" width="8" height="5" rx=".6" class="key-engraving"/>`).join('')).join(''));
  panel(s,'client.trackpad',72,-36,37,8,4,'');

  const board={x:-145,y:5,w:100,d:65,r:3};
  for(const [dx,dy]of [[0,0],[84,0],[0,49],[84,49]]){
    s.round(`board.standoff.${dx}.${dy}`,-137+dx,13+dy,3,0,7,{tone:'mid'});
    s.screw(-137+dx,13+dy,9);
  }
  s.box('esp32.board',board,7,2,{tone:'mid',part:'role-observer'});
  for(const y of [9,62])for(let i=0;i<7;i++)s.box(`board.pad.${y}.${i}`,{x:-135+i*12,y,w:4,d:4,r:.7},9,.45,{tone:'hi'});
  s.box('esp32.shield',{x:-111,y:19,w:51,d:31,r:2},9,5,{tone:'hi',inner:s.ink(-106,29,14,'<text class="engraving" font-size="5">ESP32</text><text y="8" class="engraving" font-size="3">RX / MONITOR</text>')});
  s.box('esp32.antenna',{x:-140,y:18,w:22,d:31,r:1},9,.6,{tone:'hi',inner:s.ink(-138,20,9.6,'<path d="M1 1H15V5H4V9H15V13H4V17H15V24H1Z" class="antenna-ink"/>')});
  s.box('usb.shell',{x:-102,y:70,w:24,d:9,r:2},7,6,{tone:'mid'});
  s.box('usb.socket',{x:-98,y:79,w:16,d:1,r:.4},9,2,{tone:'lo',inner:face(-97,80,10.7,'<path d="M1 0V1M4 0V1M7 0V1M10 0V1M13 0V1" class="printed"/>')});
  s.box('reset.switch',{x:-64,y:55,w:8,d:5,r:1},9,2,{tone:'hi'});
  s.box('reset.plunger',{x:-62,y:56,w:4,d:3,r:.5},11,.6,{tone:'lo'});
  s.box('clock.crystal',{x:-115,y:55,w:12,d:5,r:1},9,1.4,{tone:'mid'});
  panel(s,'observer.lamp',-80,55,10,6,9,'<circle data-led="observer" cx="5" cy="3" r="1.5" class="indicator"/>');

  const recorder=s.enclosure('recorder',0,8,160,48,15,{part:'role-recorder'});
  panel(s,'recorder.paper',18,14,115,34,recorder,'<defs><clipPath id="slipper-paper-clip"><rect width="115" height="34"/></clipPath></defs><g clip-path="url(#slipper-paper-clip)"><g data-paper-feed>'+['BEACON / CH 6','PROBE / garden-lab','EAPOL / M1 / replay 1','EAPOL / M2 / replay 1'].map((label,i)=>`<g data-paper-row="${i}"><rect x="3" y="${1+i*7}" width="108" height="7" class="paper-selection"/><text x="7" y="${6+i*7}" class="engraving" font-size="3.8">${label}</text></g>`).join('')+'</g><text data-paper-ghost x="7" y="31" class="paper-ghost" opacity="0"></text></g>');
  for(const x of [8,148]){s.round(`roller.${x}`,x,32,4,recorder,4,{tone:'mid'});s.screw(x,32,recorder+4);}
  const tray=s.enclosure('handshake.tray',34,70,115,30,6,{part:'role-output'});
  panel(s,'handshake.card',45,74,93,22,tray,'<text x="5" y="8" class="engraving" font-size="4">M1 + M2 / HCCAPX</text><path d="M5 14H60" class="printed"/><circle data-led="m1" cx="75" cy="7" r="2" class="indicator"/><circle data-led="m2" cx="75" cy="16" r="2" class="indicator"/><path data-ready d="M83 5V18" class="ready-mark"/>');

  const apPoint=[-137,-50,30],clientPoint=[90,-65,35],observer=[-90,35,18];
  s.signal('radio-ap-client',[apPoint,[-30,-62,46],clientPoint]);
  s.signal('radio-client-ap',[clientPoint,[-30,-62,46],apPoint]);
  s.signal('copy-ap',[apPoint,[-148,-8,30],observer]);
  s.signal('copy-client',[clientPoint,[10,-7,29],observer]);
  s.signal('capture',[[-45,35,12],[-12,35,12],[18,30,recorder+2]]);
  s.signal('extract',[[137,35,recorder+2],[155,62,12],[125,81,tray+3]]);
  for(const [role,point]of [['ap',apPoint],['client',clientPoint]]){
    const p=s.at(point);s.overlay.push(`<g data-radio-ring="${role}" transform="translate(${p})" opacity="0"><ellipse rx="14" ry="7" class="beacon-ring"/><ellipse rx="24" ry="12" class="beacon-ring outer"/></g>`);
  }
  s.label(1,'Wi-Fi access point',[-140,-60,25],8,62,175);
  s.label(2,'Wireless client',[90,-92,45],565,42,180);
  s.label(3,'ESP32 / passive observer',[-90,37,16],5,325,215);
  s.label(4,'PCAP capture recorder',[80,30,17],590,398,200);
  s.label(5,'Matched-pair output',[90,81,8],400,472,200);
  s.overlay.push('<g class="path-key"><text x="200" y="94">··· wireless exchange</text><text x="8" y="435">− − observed copy</text><text x="585" y="441">── recorded file</text></g>');
  const result=s.finish('Slipper Zero: access point and wireless client exchange packets; a passive ESP32 observes copies and records them before matched-pair extraction.');
  return {...result,id:'slipper-zero',title:'Slipper Zero',subtitle:'Watch the exchange. Keep a copy.',caption:'A schematic ESP32 observer listens to a synthetic AP/client exchange. Radio delivery, observed copies and recorded files are distinct. The illustrated M1/M2 pair plus assumed known network metadata permits historical HCCAPX output; this is not a complete four-way handshake or live capture.',legend:['Dotted / wireless exchange','Dashed / observed copy','Solid / recorded file'],controls:'slipper'};
}
