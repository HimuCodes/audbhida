import {Scene,ruler,panel,knob} from './scene.mjs';

export {cablescope} from './cable-scene.mjs';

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
