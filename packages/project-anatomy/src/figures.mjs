import {Scene,ruler,panel,knob} from './scene.mjs';

export function cablescope(){
  const s=new Scene('cablescope');s.basePlate();
  const launch=s.enclosure('launch',-170,-88,78,64,24,{label:'CableScope'});
  panel(s,'launch.meter',-160,-78,43,28,launch,'<path d="M4 20H12V9H25V20H39" class="screen-grid"/><circle data-led="launch" cx="36" cy="6" r="2" class="indicator"/>');
  knob(s,'load',-106,-39,launch);
  const scope=s.enclosure('scope',20,-90,140,84,29);
  panel(s,'scope.bezel',29,-81,100,63,scope,'');
  panel(s,'scope.screen',33,-77,92,55,scope+.4,`<rect width="92" height="55" rx="1" class="scope-ground"/><path d="M0 14H92M0 28H92M0 42H92M23 0V55M46 0V55M69 0V55" class="screen-grid"/><path data-trace d="M3 46H11V30H60V14H88" class="scope-trace"/>`);
  knob(s,'scope',144,-47,scope);
  for(let i=0;i<4;i++)s.box(`scope.key.${i}`,{x:137+i*5,y:-26,w:3.2,d:8,r:.6},scope,1.4,{tone:'mid'});
  // A real straight coax terminates on the facing connector surfaces.
  s.enclosure('input.port',-154,20,35,30,13);
  s.box('input.connector',{x:-119,y:28,w:9,d:14,r:1},4,8,{tone:'hi'});
  s.enclosure('load.port',127,20,35,30,13);
  s.box('load.connector',{x:118,y:28,w:9,d:14,r:1},4,8,{tone:'hi'});
  s.tube('test.coax',[[-110,35,8],[118,35,8]],2);
  for(const y of [65,87]){
    s.box(`rail.${y}`,{x:-99,y,w:205,d:5,r:1},0,4,{tone:'mid'});
    for(const x of [-105,106])s.box(`stop.${x}.${y}`,{x,y:y-2,w:6,d:9,r:1},0,7,{tone:'hi'});
  }
  ruler(s,-92,96,192,0);
  const faultX=-110+228*.65;
  s.box('distance.carriage',{x:faultX-10,y:65,w:20,d:27,r:2},4,4,{tone:'hi',part:'fault-carriage'});
  const shift=s.at([1,0,0]),origin=s.at([0,0,0]);
  const faultTop=s.at([faultX,35,11]),faultBottom=s.at([faultX,78,9]);
  s.overlay.push(`<g data-fault data-unit-x="${shift[0]-origin[0]}" data-unit-y="${shift[1]-origin[1]}"><path d="M${faultTop}L${faultBottom}" class="fault-guide"/><circle cx="${faultTop[0]}" cy="${faultTop[1]}" r="5" class="fault-mark"/></g>`);
  knob(s,'distance',145,78,0);
  s.box('selector.legend',{x:126,y:90,w:39,d:9,r:1},0,.6,{tone:'hi'});
  s.signal('outgoing',[[-110,35,11],[118,35,11]]);
  s.signal('return',[[118,35,11],[-110,35,11]]);
  s.label(1,'Pulse generator',[-140,-58,25],30,62);
  s.label(2,'Launch terminal',[-140,35,15],5,219);
  s.label(3,'Relative fault / rail',[0,87,4],210,472,180);
  s.label(4,'Load termination',[143,35,15],620,411,170);
  s.label(5,'Source-voltage scope',[85,-45,31],600,172,190);
  const result=s.finish('CableScope isometric reflection bench: pulse generator, test cable, relative distance rail and source-voltage scope.');
  return {...result,id:'cablescope',title:'CableScope',subtitle:'The cable answers back.',caption:'An idealised reflection bench. Load determines reflection polarity and amplitude; relative distance determines return time. The scope writes incident voltage plus reflection. No measured scan is implied.',legend:['Pulse console','Coax / relative fault position','Source-voltage trace'],controls:'cable'};
}

export function privacyPi(){
  const s=new Scene('privacy-pi');s.basePlate();
  const pi=s.enclosure('pi',82,-92,83,65,18,{label:'Privacy Pi'});
  // Physical enclosure fittings; software stations below are an explicit metaphor.
  for(let i=0;i<6;i++)s.box(`pi.vent.${i}`,{x:91+i*9,y:-84,w:4,d:15,r:1},pi,.5,{tone:'lo'});
  for(let i=0;i<3;i++)s.box(`pi.socket.${i}`,{x:90+i*23,y:-27,w:17,d:5,r:1},6,8,{tone:'hi'});
  const stations=[[-130,-70,'filter'],[-45,-70,'resolver'],[-130,33,'proxy'],[-45,33,'tor']];
  for(const [x,y,name]of stations){
    const z=s.enclosure(name,x,y,55,44,15);
    const stationName={filter:'PI-HOLE',resolver:'UNBOUND',proxy:'PRIVOXY',tor:'TOR'}[name];
    panel(s,name+'.window',x+9,y+9,37,20,z,`<text x="3" y="8" class="engraving" font-size="4.3">${stationName}</text><path d="M4 15H33M4 11H21" class="printed"/><circle data-led="${name}" cx="31" cy="5" r="2" class="indicator"/>`);
  }
  for(const [x,y]of [[-170,-52],[42,-52],[-170,52],[42,52]]){
    s.box(`jack.${x}.${y}`,{x,y,w:12,d:14,r:1},0,7,{tone:'mid'});
    s.round(`jack.cap.${x}.${y}`,x+6,y+7,2,7,.6,{tone:'hi'});
  }
  knob(s,'route',131,50,0);ruler(s,83,89,77,0);
  s.signal('dns',[[-164,-45,10],[-103,-45,18],[-18,-45,18],[48,-45,10]]);
  s.signal('direct',[[-164,59,10],[48,59,10]]);
  s.signal('proxy',[[-164,59,10],[-103,59,18],[48,59,10]]);
  s.signal('tor',[[-164,59,10],[-103,59,18],[-18,59,18],[48,59,10]]);
  s.label(1,'Pi-hole / DNS filter',[-103,-48,17],5,150,180);
  s.label(2,'Unbound / resolver',[-18,-48,17],285,62,180);
  s.label(3,'Privoxy / web proxy',[-103,55,17],5,332,180);
  s.label(4,'Tor / optional exit',[-18,55,17],275,472,180);
  s.label(5,'Raspberry Pi host',[123,-59,19],620,285,170);
  const result=s.finish('Privacy Pi isometric switchboard, with independent DNS and application/proxy lanes.');
  return {...result,id:'privacy-pi',title:'Privacy Pi',subtitle:'Two lanes. Different jobs.',caption:'Software routes drawn as a physical switchboard. DNS filtering/resolution is independent of application traffic. Privoxy can forward proxy-aware requests directly or through Tor. This does not claim a working default VPN route.',legend:['Pi-hole → Unbound / DNS','Privoxy → optional Tor / proxy-aware requests','Pi enclosure / routing selector'],controls:'privacy'};
}

export {slipperZero} from './slipper-scene.mjs';
