export const LOADS=[{name:'open',rho:1},{name:'short',rho:-1},{name:'3× Z₀',rho:.5},{name:'matched',rho:0}];
export const MODES=['direct','proxy','tor'];
export const PRIVACY_ROUTES={
  'dns-query':[[-140,15,25],[-39,-2,12]],
  'dns-resolve':[[-39,-2,12],[41,-2,12],[156,-70,23]],
  'dns-reply':[[156,-70,23],[41,-2,12],[-39,-2,12],[-140,15,25]],
  'dns-block':[[-39,-2,12],[-140,15,25]],
  direct:[[-140,28,25],[-110,96,18],[130,96,18],[156,65,27]],
  proxy:[[-140,28,25],[-39,37,12],[156,65,27]],
  tor:[[-140,28,25],[-39,37,12],[41,37,12],[156,65,27]]
};
// Projected path fractions in Scene's fixed 42°/34° camera; scale/origin cancel.
const privacyMark=(name,index)=>{
  const a=42*Math.PI/180,e=34*Math.PI/180,p=PRIVACY_ROUTES[name].map(([x,y,z])=>[x*Math.sin(a)-y*Math.cos(a),(x*Math.cos(a)+y*Math.sin(a))*Math.sin(e)-z*Math.cos(e)]);
  const lengths=p.slice(1).map((q,i)=>Math.hypot(q[0]-p[i][0],q[1]-p[i][1]));return lengths.slice(0,index).reduce((x,y)=>x+y,0)/lengths.reduce((x,y)=>x+y,0);
};
export const PRIVACY_MARKS={resolver:privacyMark('dns-resolve',1),proxy:privacyMark('proxy',1),torProxy:privacyMark('tor',1),tor:privacyMark('tor',2)};
export const DURATION={cablescope:6,'privacy-pi':7,'slipper-zero':8};
export const CABLE_WINDOW=3.4;
export const PACKETS=[
  {at:1.2,type:'BEACON',source:'02:00:00:00:00:10',destination:'ff:ff:ff:ff:ff:ff',info:'SSID garden-lab · channel 6',fields:[['Frame control','0x0080 · management / beacon'],['BSSID','02:00:00:00:00:10'],['Beacon interval','100 TU · 102.4 ms'],['Tagged parameters','SSID: garden-lab; DS channel: 6'],['Layout','MAC header 24 B | timestamp 8 B | interval 2 B | capabilities 2 B | tagged parameters']]},
  {at:2.5,type:'PROBE REQ',source:'02:00:00:00:00:20',destination:'ff:ff:ff:ff:ff:ff',info:'Client searches for garden-lab',fields:[['Frame control','0x0040 · management / probe request'],['BSSID','ff:ff:ff:ff:ff:ff'],['Tagged parameters','SSID: garden-lab; supported rates'],['Purpose','Discovery only; not handshake key material']]},
  {at:4,type:'EAPOL M1',source:'02:00:00:00:00:10',destination:'02:00:00:00:00:20',info:'AP → client · ANonce · replay 1',fields:[['EAPOL','Version 2 | type 3 (Key) | descriptor 2 (RSN)'],['Key information','0x008a · pairwise=1, ACK=1, MIC=0, descriptor version=2'],['Replay counter','0x0000000000000001 · 64 bits'],['Nonce','ANonce · 32 bytes (synthetic; omitted here)'],['MIC','Not set in M1']]},
  {at:5.5,type:'EAPOL M2',source:'02:00:00:00:00:20',destination:'02:00:00:00:00:10',info:'Client → AP · SNonce + MIC · replay 1',fields:[['EAPOL','Version 2 | type 3 (Key) | descriptor 2 (RSN)'],['Key information','0x010a · pairwise=1, ACK=0, MIC=1, descriptor version=2'],['Replay counter','0x0000000000000001 · matches illustrated M1'],['Nonce','SNonce · 32 bytes (synthetic; omitted here)'],['MIC','16-byte field · cryptographic value not calculated'],['Output gate','Matching AP/client + replay counter + known SSID + both illustrated messages']]}
].map((packet,index)=>({...packet,id:['beacon-001','probe-001','m1-001','m2-001'][index],sender:index===1||index===3?'client':'ap',receiver:index<2?'broadcast':index===2?'client':'ap'}));
const clamp=(v)=>Math.min(1,Math.max(0,v));
export function sourceTrace(time,load=0,distance=.65,component='combined'){
  const rho=LOADS[load].rho,launch=.6,arrival=launch+2*1.4*distance,x=3+86*clamp(time/CABLE_WINDOW);
  const points=[[3,46]];let level=46;
  const steps=component==='incident'?[[launch,30]]:component==='reflected'?(rho?[[arrival,46-16*rho]]:[]):[[launch,30],...(rho?[[arrival,30-16*rho]]:[])];
  for(const [at,next]of steps){
    const sx=3+86*at/CABLE_WINDOW;if(sx>x)break;points.push([sx,level],[sx,next]);level=next;
  }
  points.push([x,level]);return points.map(([px,py],i)=>`${i?'L':'M'}${px.toFixed(2)} ${py.toFixed(2)}`).join('');
}
export function frameFor(id,time,{load=0,distance=.65,mode='direct',query=0,omit=false,selected=null}={}){
  const t=Math.max(0,Math.min(DURATION[id],time));
  if(id==='cablescope'){
    const rho=LOADS[load].rho,launch=.6,travel=1.4*(rho?distance:1),turn=launch+travel,end=turn+travel;
    const outbound=t>=launch&&t<turn,returning=!!rho&&t>=turn&&t<end;
    const position=outbound?(t-launch)/travel:returning?1-(t-turn)/travel:null;
    const stage=t<launch?0:t<3.4?1:t<4.05?2:t<4.55?3:t<5.1?4:5;
    const result=['open circuit','short circuit','resistive load','matched / clean'][load];
    return {trace:sourceTrace(t,load,distance),traces:{incident:sourceTrace(t,load,distance,'incident'),reflected:sourceTrace(t,load,distance,'reflected'),combined:sourceTrace(t,load,distance)},stage,result:stage===5?result:'scan pending',returning,amplitude:returning?Math.abs(rho):1,faultPulse:rho&&Math.abs(t-turn)<.15,labels:{outgoing:returning?`RETURN / Γ ${rho>0?'+':''}${rho}`:'INCIDENT / +1',adc:'ADC samples',uart:'UART samples',result:'scan result'},dots:{...(position===null?{}:{outgoing:position}),...(t>=.6&&t<3.4?{adc:(t-.6)/2.8}:{}),...(stage===2?{uart:(t-3.4)/.65}:{}),...(stage===4?{result:(t-4.55)/.55}:{})},negative:returning&&rho<0,leds:[...(t>=launch?['launch']:[]),...(stage===1?['adc']:[]),...(stage>=3?['gateway']:[]),...(stage>=4?['inference']:[])],status:t<launch?'ready to launch':outbound?'incident pulse → cable':returning?'reflected pulse → source':rho?`return recorded / ${stage===5?result:'acquiring and processing source voltage'}`:`matched load / no reflected arrival / ${stage===5?'clean example':'acquiring and processing'}`};
  }
  if(id==='privacy-pi'){
    return privacyFrame(t,{mode,query});
  }
  return slipperFrame(t,{omit,selected});
}
export function privacyFrame(time,{mode='direct',query=0}={}){
  const t=Math.max(0,Math.min(7,time)),active=MODES.includes(mode)?mode:'direct',blocked=Number(query)===1,name=blocked?'ads.garden.example':'garden.example',replyEnd=blocked?2.2:2.8;
  const dots={};const move=(id,start,end)=>{if(t>=start&&t<end)dots[id]=(t-start)/(end-start);};
  move('dns-query',.4,1.2);
  if(blocked)move('dns-block',1.5,2.2);else{move('dns-resolve',1.5,2.1);move('dns-reply',2.1,2.8);}
  move(active,3.1,5.8);
  const phase=t<.4?'ready':t<1.2?'query':t<1.5?'policy':t<(blocked?1.5:2.1)?'resolve':t<replyEnd?'reply':t<3.1?'dns-complete':t<5.8?'application':'complete';
  const dnsOutcome=t<replyEnd?'DNS reply pending':blocked?'blocked / 0.0.0.0 (NULL example)':'allowed / 203.0.113.42',appOutcome=t<3.1?'separate request pending':t<5.8?'separate request in transit':'separate request complete';
  const answer=t<replyEnd?'ANSWER pending':blocked?'ANSWER / NOERROR / A 0.0.0.0\nPi-hole NULL-mode example; no Unbound lookup':'ANSWER / NOERROR / A 203.0.113.42\nPi-hole → Unbound → DNS infrastructure';
  const dnsRecord=`DNS / UDP / synthetic decoded fields\n192.0.2.10:53000 → 192.0.2.53:53\nid=0x4a21 · RD=1 · QTYPE=A\nQNAME=${name}\n\n${answer}`;
  const route=active==='direct'?'TLS / direct destination :443\nclient → 203.0.113.42:443\nEncrypted application payload':active==='proxy'?'HTTP CONNECT / Privoxy :8118\nCONNECT garden.example:443 HTTP/1.1\nclient → Privoxy → destination :443\nEncrypted TLS tunnel':'HTTP CONNECT + SOCKS / Tor :9050\nCONNECT garden.example:443 HTTP/1.1\nclient → Privoxy → Tor → destination :443\nEncrypted tunnel; proxy-aware request only';
  const appRecord=`INDEPENDENT APPLICATION REQUEST / garden.example\n${route}\n\n${appOutcome}`;
  const paths=['dns-query',...(blocked?['dns-block']:['dns-resolve','dns-reply']),active];
  const web=clamp((t-3.1)/2.7);
  return {blocked,phase,dnsOutcome,appOutcome,dnsRecord,appRecord,paths,dots,labels:{'dns-query':'DNS / '+name,'dns-resolve':'DNS / allowed','dns-reply':'A / 203.0.113.42','dns-block':'A / 0.0.0.0',direct:'TLS / independent',proxy:'CONNECT / independent',tor:'CONNECT → Tor'},leds:[...(t>=1.2?['filter']:[]),...(!blocked&&t>=1.5+.6*PRIVACY_MARKS.resolver?['resolver']:[]),...(active!=='direct'&&web>=(active==='tor'?PRIVACY_MARKS.torProxy:PRIVACY_MARKS.proxy)?['proxy']:[]),...(active==='tor'&&web>=PRIVACY_MARKS.tor?['tor']:[]),...(t>=5.8?['destination']:[])],status:phase==='ready'?'two independent requests / ready':phase==='query'?'DNS query → Pi-hole':phase==='policy'?blocked?'Pi-hole policy: blocked':'Pi-hole policy: permitted':phase==='resolve'?'allowed lookup → Unbound → DNS infrastructure':phase==='reply'?blocked?'blocked DNS reply → client / no resolver lookup':'resolved DNS reply → client':phase==='dns-complete'?'DNS complete / separate application request next':phase==='application'?active==='direct'?'independent TLS request → internet':active==='proxy'?'independent request → Privoxy → internet':'independent request → Privoxy → Tor → internet':`DNS ${blocked?'blocked':'allowed'} / separate application request complete`};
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
