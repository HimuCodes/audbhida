export const LOADS=[{name:'open',rho:1},{name:'short',rho:-1},{name:'3× Z₀',rho:.5},{name:'matched',rho:0}];
export const MODES=['direct','proxy','tor'];
export const DURATION={cablescope:6,'privacy-pi':7,'slipper-zero':8};
export const PACKETS=[
  {at:1.2,type:'BEACON',source:'02:00:00:00:00:10',destination:'ff:ff:ff:ff:ff:ff',info:'SSID garden-lab · channel 6',fields:[['Frame control','0x0080 · management / beacon'],['BSSID','02:00:00:00:00:10'],['Beacon interval','100 TU · 102.4 ms'],['Tagged parameters','SSID: garden-lab; DS channel: 6'],['Layout','MAC header 24 B | timestamp 8 B | interval 2 B | capabilities 2 B | tagged parameters']]},
  {at:2.5,type:'PROBE REQ',source:'02:00:00:00:00:20',destination:'ff:ff:ff:ff:ff:ff',info:'Client searches for garden-lab',fields:[['Frame control','0x0040 · management / probe request'],['BSSID','ff:ff:ff:ff:ff:ff'],['Tagged parameters','SSID: garden-lab; supported rates'],['Purpose','Discovery only; not handshake key material']]},
  {at:4,type:'EAPOL M1',source:'02:00:00:00:00:10',destination:'02:00:00:00:00:20',info:'AP → client · ANonce · replay 1',fields:[['EAPOL','Version 2 | type 3 (Key) | descriptor 2 (RSN)'],['Key information','0x008a · pairwise=1, ACK=1, MIC=0, descriptor version=2'],['Replay counter','0x0000000000000001 · 64 bits'],['Nonce','ANonce · 32 bytes (synthetic; omitted here)'],['MIC','Not set in M1']]},
  {at:5.5,type:'EAPOL M2',source:'02:00:00:00:00:20',destination:'02:00:00:00:00:10',info:'Client → AP · SNonce + MIC · replay 1',fields:[['EAPOL','Version 2 | type 3 (Key) | descriptor 2 (RSN)'],['Key information','0x010a · pairwise=1, ACK=0, MIC=1, descriptor version=2'],['Replay counter','0x0000000000000001 · matches illustrated M1'],['Nonce','SNonce · 32 bytes (synthetic; omitted here)'],['MIC','16-byte field · cryptographic value not calculated'],['Output gate','Matching AP/client + replay counter + known SSID + both illustrated messages']]}
].map((packet,index)=>({...packet,id:['beacon-001','probe-001','m1-001','m2-001'][index],sender:index===1||index===3?'client':'ap',receiver:index<2?'broadcast':index===2?'client':'ap'}));
const clamp=(v)=>Math.min(1,Math.max(0,v));
export function sourceTrace(time,load=0,distance=.65){
  const rho=LOADS[load].rho,launch=.6,arrival=launch+2*1.4*distance,x=3+86*clamp(time/6);
  const points=[[3,46]];let level=46;
  for(const [at,next]of [[launch,30],...(rho?[[arrival,30-16*rho]]:[])]){
    const sx=3+86*at/6;if(sx>x)break;points.push([sx,level],[sx,next]);level=next;
  }
  points.push([x,level]);return points.map(([px,py],i)=>`${i?'L':'M'}${px.toFixed(2)} ${py.toFixed(2)}`).join('');
}
export function frameFor(id,time,{load=0,distance=.65,mode='direct',omit=false,selected=null}={}){
  const t=Math.max(0,Math.min(DURATION[id],time));
  if(id==='cablescope'){
    const rho=LOADS[load].rho,launch=.6,travel=1.4*(rho?distance:1),turn=launch+travel,end=turn+travel;
    const outbound=t>=launch&&t<turn,returning=!!rho&&t>=turn&&t<end;
    const position=outbound?(t-launch)/travel*(rho?distance:1):returning?distance*(1-(t-turn)/travel):null;
    return {trace:sourceTrace(t,load,distance),dots:position===null?{}:{outgoing:position},negative:returning&&rho<0,leds:t>=launch?['launch']:[],status:t<launch?'ready to launch':outbound?'incident pulse → cable':returning?'reflected pulse → source':rho?'return recorded / source voltage = incident + reflection':'matched load / no reflected arrival'};
  }
  if(id==='privacy-pi'){
    const dns=clamp((t-.4)/1.8),web=clamp((t-2.8)/2.2),active=MODES.includes(mode)?mode:'direct';
    return {paths:['dns',active],dots:{...(t>=.4&&dns<1?{dns}:{}),...(t>=2.8&&web<1?{[active]:web}:{})},leds:[...(dns>.3?['filter']:[]),...(dns>.65?['resolver']:[]),...(web>.25&&active!=='direct'?['proxy']:[]),...(web>.65&&active==='tor'?['tor']:[])],status:t<.4?'two independent lanes':dns<1?'DNS query → Pi-hole → Unbound':t<2.8?'DNS response available':web<1?active==='tor'?'proxy-aware request → Privoxy → Tor':active==='proxy'?'proxy-aware request → Privoxy → internet':'application request → internet':'DNS and application request complete'};
  }
  return slipperFrame(t,{omit,selected});
}
export function packetWindow(index,omit=false){
  const packet=PACKETS[index];return !packet||(omit&&index===3)?null:{start:packet.at-.9,end:packet.at+.2};
}
export function slipperFrame(t,{omit=false,selected=null}={}){
  const rows=PACKETS.map(({at},i)=>t>=at&&!(omit&&i===3)),count=rows.filter(Boolean).length,ready=rows[2]&&rows[3]&&t>=6.8;
  const packet=PACKETS.findIndex(({at},i)=>!(omit&&i===3)&&t>=at-.9&&t<at);
  const event=PACKETS[packet],phase=event?(t-event.at+.9)/.9:null;
  const chosen=PACKETS[selected],radioKey=event?`radio-${event.sender}-${event.sender==='ap'?'client':'ap'}`:null;
  const dots={};
  if(event&&phase<.45)dots[radioKey]=phase/.45;
  if(event&&phase<.55)dots[`copy-${event.sender}`]=phase/.55;
  if(event&&phase>=.55)dots.capture=(phase-.55)/.45;
  if(!omit&&t>=6&&t<6.8)dots.extract=(t-6)/.8;
  const focused=chosen||event,role=focused?.sender||'ap',radio=`radio-${role}-${role==='ap'?'client':'ap'}`;
  const selectedPaths=chosen?[radio,`copy-${role}`,'capture']:[];
  const paths=[radio,...(focused?[`copy-${role}`]:['copy-ap','copy-client']),'capture',...(!omit?['extract']:[])];
  const selectedRoles=chosen?[chosen.sender,chosen.receiver==='broadcast'?(chosen.sender==='ap'?'client':'ap'):chosen.receiver,'observer','recorder']:[];
  const last=count?PACKETS[rows.lastIndexOf(true)].at:0,settle=count?clamp((t-last)/.18):1,ease=settle*settle*(3-2*settle);
  return {rows,count,ready,packet,paths,selectedPaths,selectedRoles,radio:event?{sender:event.sender,phase:Math.min(1,phase/.55)}:null,paperOffset:(4-count)*7+(count?7*(1-ease):0),leds:[...(event&&phase>=.55&&phase<.85?['observer']:[]),...(rows[2]?['m1']:[]),...(rows[3]?['m2']:[])],dots,status:ready?'4 frames / matched M1 + M2 / output ready':t>=6.8?'3 frames / M2 absent / no usable output':event?`${event.type} / ${event.sender==='ap'?'AP':'client'} → ${event.receiver==='broadcast'?'broadcast':event.receiver==='ap'?'AP':'client'} / observer records a copy`:`${count} of ${omit?3:4} frames captured`};
}
