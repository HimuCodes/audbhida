export const LOADS=[{name:'open',rho:1},{name:'short',rho:-1},{name:'3× Z₀',rho:.5},{name:'matched',rho:0}];
export const MODES=['direct','proxy','tor'];
export const DURATION={cablescope:6,'privacy-pi':7,'slipper-zero':8};
const clamp=(v)=>Math.min(1,Math.max(0,v));
export function sourceTrace(time,load=0,distance=.65){
  const rho=LOADS[load].rho,launch=.6,arrival=launch+2*1.4*distance,x=3+86*clamp(time/6);
  const points=[[3,46]];let level=46;
  for(const [at,next]of [[launch,30],...(rho?[[arrival,30-16*rho]]:[])]){
    const sx=3+86*at/6;if(sx>x)break;points.push([sx,level],[sx,next]);level=next;
  }
  points.push([x,level]);return points.map(([px,py],i)=>`${i?'L':'M'}${px.toFixed(2)} ${py.toFixed(2)}`).join('');
}
export function frameFor(id,time,{load=0,distance=.65,mode='direct',omit=false}={}){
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
  const arrivals=[1.2,2.5,4,5.5],rows=arrivals.map((at,i)=>t>=at&&!(omit&&i===3)),count=rows.filter(Boolean).length,ready=rows[2]&&rows[3]&&t>=6.5;
  const air=clamp((t-.4)/1.2),capture=clamp((t-1)/1.2),extract=clamp((t-6)/.8);
  return {rows,count,ready,leds:[...(rows[2]?['m1']:[]),...(rows[3]?['m2']:[])],dots:{...(t>=.4&&air<1?{air}:{}),...(t>=1&&capture<1?{capture}:{}),...(!omit&&t>=6&&extract<1?{extract}:{})},status:ready?'4 frames / matched M1 + M2 / output ready':t>=6.5?'3 frames / M2 absent / no usable output':`${count} of ${omit?3:4} frames captured`};
}
