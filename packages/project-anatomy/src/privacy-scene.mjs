import {Scene,panel} from './scene.mjs';
import {PRIVACY_ROUTES} from './model.mjs';
export function privacyPi(){
  const s=new Scene('privacy-pi');s.basePlate();
  const client=s.enclosure('client',-177,-10,52,55,20,{label:'CLIENT'});
  panel(s,'client.screen',-170,-3,38,27,client,'<path d="M3 6H35V23H3ZM3 10H35" class="printed"/><text x="6" y="18" class="engraving" font-size="3.7">garden.example</text>');
  s.box('pi.case.base',{x:-100,y:-75,w:220,d:160,r:5},0,3,{tone:'mid'});
  s.box('pi.case.back',{x:-100,y:-75,w:220,d:5,r:1},3,13,{tone:'hi'});
  s.box('pi.case.left',{x:-100,y:-70,w:5,d:150,r:1},3,9,{tone:'hi'});
  s.box('pi.case.front',{x:-100,y:80,w:220,d:5,r:1},3,9,{tone:'hi'});
  s.box('pi.case.rim',{x:-100,y:-75,w:220,d:5,r:1},16,1.2,{tone:'mid'});
  for(const [x,y]of [[-84,-59],[104,-59],[-84,69],[104,69]]){s.round(`pi.stand.${x}.${y}`,x,y,2,3,4,{tone:'mid'});s.screw(x,y,9);}
  s.box('pi.pcb',{x:-90,y:-65,w:200,d:140,r:3},7,2,{tone:'mid'});
  s.box('pi.cpu',{x:-73,y:-56,w:29,d:25,r:1},9,3,{tone:'hi'});
  for(let i=0;i<4;i++)s.box('pi.cooler.'+i,{x:-71+i*6,y:-54,w:3,d:21,r:.5},12,3,{tone:'mid'});
  panel(s,'pi.gpio',-28,-59,120,10,9,Array.from({length:40},(_,i)=>`<circle cx="${5+(i%20)*5.6}" cy="${i<20?3:7}" r=".65" class="gpio-contact"/>`).join(''));
  s.box('pi.power',{x:110,y:-62,w:10,d:12,r:1},7,4,{tone:'hi'});
  s.box('pi.ethernet',{x:110,y:-43,w:18,d:20,r:1},7,11,{tone:'hi',inner:s.ink(112,-39,18,'<path d="M2 3H12V13H2Z" class="printed"/>')});
  for(let i=0;i<2;i++)s.box('pi.usb.'+i,{x:110,y:-14+i*26,w:16,d:20,r:1},7,10,{tone:'hi'});
  s.box('pi.storage',{x:-84,y:56,w:25,d:12,r:1},9,1,{tone:'lo',inner:s.ink(-81,59,10,'<text class="engraving" font-size="3.2">STORAGE</text>')});
  panel(s,'pi.identity',-48,60,131,10,9,'<text x="3" y="6" class="engraving" font-size="3.4">SERVICES / SCHEMATIC OVERLAY</text>');
  for(const [x,y,name,title]of [[-70,-15,'filter','PI-HOLE'],[10,-15,'resolver','UNBOUND'],[-70,24,'proxy','PRIVOXY'],[10,24,'tor','TOR']]){
    panel(s,'service.'+name,x,y,62,26,9,`<text x="5" y="10" class="engraving" font-size="5">${title}</text><path d="M5 18H45M5 22H30" class="printed"/><circle data-led="${name}" cx="54" cy="9" r="2" class="indicator"/>`);
  }
  const dns=s.enclosure('dns.network',142,-90,30,40,18,{label:'DNS'});
  panel(s,'dns.slots',147,-83,20,16,dns,'<path d="M3 5H17M3 10H17" class="printed"/>');
  const web=s.enclosure('web.network',142,45,30,45,22,{label:'HTTPS'});
  panel(s,'web.slots',147,51,20,17,web,'<path d="M3 5H17M3 11H17" class="printed"/><circle data-led="destination" cx="15" cy="14" r="1.5" class="indicator"/>');
  const filter=PRIVACY_ROUTES['dns-query'].at(-1),resolver=PRIVACY_ROUTES['dns-resolve'][1],www=PRIVACY_ROUTES.direct.at(-1);
  for(const [name,points]of Object.entries(PRIVACY_ROUTES))s.signal(name,points);
  const p=s.at(filter);s.overlay.push(`<g data-block-stop opacity="0" transform="translate(${p[0]} ${p[1]-15})"><rect x="-24" y="-10" width="48" height="20" rx="3" class="block-badge"/><text text-anchor="middle" y="3" class="block-word">BLOCK</text></g>`);
  s.label(1,'Client / two requests',[-150,10,22],5,230,200);
  s.label(2,'Raspberry Pi / host',[-58,-43,16],250,35,210);
  s.label(3,'Pi-hole / DNS policy',filter,5,135,190);
  s.label(4,'Unbound / resolution',resolver,590,135,200);
  s.label(5,'Privoxy + optional Tor',[0,37,12],5,435,220);
  s.label(6,'DNS / web destinations',www,590,398,200);
  const result=s.finish('Privacy Pi cutaway: one Raspberry Pi hosts Pi-hole, Unbound, Privoxy and Tor. DNS filtering and a separate permitted application request follow independent routes.');
  return {...result,id:'privacy-pi',title:'Privacy Pi',subtitle:'One host. Two different paths.',caption:'A schematic Pi cutaway with software overlays, not an exact PCB layout. DNS policy/resolution and the separate allowed application request are independent. Blocked DNS uses an illustrative NULL-mode reply; the project’s exact blocking mode is not asserted. Privoxy/Tor apply only to proxy-aware requests. No universal VPN routing is implied.',legend:['DNS / query, policy and answer','Application / direct, Privoxy or Tor','Pi-hole, Unbound, Privoxy and Tor run on the same Pi'],controls:'privacy'};
}
