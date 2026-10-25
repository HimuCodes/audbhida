import {test} from 'node:test';
import assert from 'node:assert/strict';
import {frameFor,sourceTrace,LOADS,DURATION,PACKETS,packetWindow,privacyFrame,PRIVACY_MARKS} from './src/model.mjs';
test('CableScope source voltage includes the signed reflection',()=>{
  for(const [load,level] of [[0,14],[1,46],[2,22],[3,30]])assert.ok(sourceTrace(6,load).endsWith(`89.00 ${level}.00`));
  assert.deepEqual(LOADS.map(x=>x.rho),[1,-1,.5,0]);
});
test('CableScope return time is twice relative distance travel',()=>{
  for(const distance of [.3,.65,.9]){
    const turn=.6+1.4*distance,end=.6+2*1.4*distance;
    assert.match(frameFor('cablescope',turn+.01,{distance}).status,/reflected/);
    assert.match(frameFor('cablescope',end+.01,{distance}).status,/recorded/);
    assert.equal(frameFor('cablescope',turn+.01,{distance,load:1}).negative,true);
    const x=-110+228*distance;assert.ok(x-10>=-99&&x+10<=106,'carriage remains over both rails');
  }
  for(const distance of [.3,.9])assert.match(frameFor('cablescope',6,{load:3,distance}).status,/no reflected/);
});
test('Privacy DNS route remains independent of selected application path',()=>{
  for(const mode of ['direct','proxy','tor']){
    const f=frameFor('privacy-pi',4,{mode});assert.deepEqual(f.paths,['dns-query','dns-resolve','dns-reply',mode]);
    assert.ok(f.leds.includes('filter')&&f.leds.includes('resolver'));
    assert.equal(f.dots.dns,undefined);assert.ok(f.dots[mode]>0);
  }
});
test('Slipper requires the illustrated pair before output',()=>{
  assert.equal(frameFor('slipper-zero',5).ready,false);
  assert.equal(frameFor('slipper-zero',8).ready,true);
  const missing=frameFor('slipper-zero',8,{omit:true});assert.equal(missing.count,3);assert.equal(missing.ready,false);assert.match(missing.status,/no usable/);
});
test('All stills have deterministic completed states',()=>{
  for(const [id,duration]of Object.entries(DURATION))assert.deepEqual(frameFor(id,duration),frameFor(id,Infinity));
});
test('Each packet travels before its corresponding capture row appears',()=>{
  for(const [index,packet]of PACKETS.entries()){
    const airborne=frameFor('slipper-zero',packet.at-.7),recording=frameFor('slipper-zero',packet.at-.2),captured=frameFor('slipper-zero',packet.at);
    assert.equal(airborne.packet,index);assert.ok(airborne.dots[`radio-${packet.sender}-${packet.sender==='ap'?'client':'ap'}`]>=0);assert.ok(airborne.dots[`copy-${packet.sender}`]>=0);assert.equal(airborne.radio.sender,packet.sender);assert.equal(airborne.rows[index],false);
    assert.equal(recording.packet,index);assert.ok(recording.dots.capture>=0);assert.equal(recording.rows[index],false);assert.equal(captured.rows[index],true);
  }
  assert.equal(frameFor('slipper-zero',5.2,{omit:true}).packet,-1);
  assert.equal(PACKETS[2].source,PACKETS[3].destination);assert.equal(PACKETS[2].destination,PACKETS[3].source);
  assert.match(PACKETS[0].destination,/^ff(:ff){5}$/);
});
test('Packet identities, senders and receivers describe the actual exchange',()=>{
  assert.equal(new Set(PACKETS.map(p=>p.id)).size,4);
  assert.deepEqual(PACKETS.map(p=>[p.sender,p.receiver]),[['ap','broadcast'],['client','broadcast'],['ap','client'],['client','ap']]);
  for(const p of PACKETS){assert.equal(p.source,p.sender==='ap'?'02:00:00:00:00:10':'02:00:00:00:00:20');assert.ok(!p.source.includes('observer'));}
});
test('Selecting pending or missing packets changes highlighting, not capture state',()=>{
  const initial=frameFor('slipper-zero',.5),chosen=frameFor('slipper-zero',.5,{selected:3});
  for(const key of ['rows','count','ready','paperOffset','dots'])assert.deepEqual(initial[key],chosen[key]);
  assert.deepEqual(chosen.selectedRoles,['client','ap','observer','recorder']);
  assert.ok(chosen.selectedPaths.includes('radio-client-ap'));
  assert.equal(frameFor('slipper-zero',8,{selected:3,omit:true}).ready,false);
});
test('Paper advances and observer acknowledges only as its copy reaches capture',()=>{
  for(const p of PACKETS){assert.equal(frameFor('slipper-zero',p.at-.5).leds.includes('observer'),false);assert.equal(frameFor('slipper-zero',p.at-.2).leds.includes('observer'),true);const before=frameFor('slipper-zero',p.at-.001),after=frameFor('slipper-zero',p.at+.2);assert.equal(after.count,before.count+1);assert.ok(after.paperOffset<before.paperOffset);}
});
test('Individual replay windows stop after capture and honor missing M2',()=>{
  for(const [index,p]of PACKETS.entries()){const interval=packetWindow(index);assert.equal(interval.start,p.at-.9);assert.equal(interval.end,p.at+.2);assert.equal(frameFor('slipper-zero',interval.end).rows[index],true);assert.equal(frameFor('slipper-zero',interval.end).ready,false);}
  assert.equal(packetWindow(3,true),null);assert.equal(packetWindow(8),null);
});
test('Cable voltage decomposition adds up at every illustrated stage',()=>{
  const value=path=>(46-Number(path.match(/ (-?[\d.]+)$/)[1]))/16;
  for(const load of [0,1,2,3])for(const distance of [.3,.65,.9])for(const t of [0,.599,.601,.6+2*1.4*distance-.001,.6+2*1.4*distance+.001,6]){
    const f=frameFor('cablescope',t,{load,distance});assert.equal(value(f.traces.incident)+value(f.traces.reflected),value(f.traces.combined));
  }
});
test('Cable travel uses actual termination fraction and matched mode has no return',()=>{
  for(const distance of [.3,.65,.9]){
    assert.ok(Math.abs(frameFor('cablescope',.6+1.4*distance/2,{distance}).dots.outgoing-.5)<1e-9);
    assert.ok(Math.abs(frameFor('cablescope',.6+1.4*distance*1.5,{distance}).dots.outgoing-.5)<1e-9);
    const end=-110+228*distance;assert.ok(end+2>=-70&&end+28<=150);
  }
  for(const distance of [.3,.9])assert.ok(Math.abs(frameFor('cablescope',1.3,{load:3,distance}).dots.outgoing-.5)<1e-9);
});
test('Cable acquisition, transport and processing follow a single ordered timeline',()=>{
  assert.deepEqual([0,1,3.5,4.2,4.8,5.5].map(t=>frameFor('cablescope',t).stage),[0,1,2,3,4,5]);
  assert.deepEqual(frameFor('cablescope',3.4).traces,frameFor('cablescope',6).traces,'acquired waveform is complete before UART/processing');
  for(const load of [0,1,2,3]){assert.equal(frameFor('cablescope',5,{load}).result,'scan pending');assert.notEqual(frameFor('cablescope',6,{load}).result,'scan pending');}
});
test('Blocked DNS never reaches the resolver and returns the chosen NULL example',()=>{
  for(let t=0;t<=7;t+=.1){const f=privacyFrame(t,{query:1,mode:'tor'});assert.equal(f.paths.includes('dns-resolve'),false);assert.equal(f.paths.includes('dns-reply'),false);assert.equal(f.leds.includes('resolver'),false);assert.equal(f.dots['dns-resolve'],undefined);}
  assert.match(privacyFrame(7,{query:1}).dnsRecord,/NOERROR \/ A 0.0.0.0/);assert.match(privacyFrame(7,{query:1}).dnsRecord,/no Unbound/);
  assert.equal(privacyFrame(7).blocked,false);assert.match(privacyFrame(7).dnsRecord,/203.0.113.42/);
});
test('DNS policy does not invent a universal application block or route change',()=>{
  for(const mode of ['direct','proxy','tor'])for(const t of [0,.8,1.8,2.5,3.5,4.7,7]){
    const allowed=privacyFrame(t,{mode}),blocked=privacyFrame(t,{mode,query:1});assert.equal(allowed.dots[mode],blocked.dots[mode]);assert.equal(allowed.appRecord,blocked.appRecord);assert.equal(allowed.appOutcome,blocked.appOutcome);
  }
  assert.equal(privacyFrame(7,{query:1}).appOutcome,'separate request complete');
});
test('Service indicators agree with their projected packet arrival points',()=>{
  for(const [mode,key,led]of [['proxy','proxy','proxy'],['tor','torProxy','proxy'],['tor','tor','tor']]){
    const at=3.1+2.7*PRIVACY_MARKS[key];assert.equal(privacyFrame(at-.001,{mode}).leds.includes(led),false);assert.equal(privacyFrame(at+.001,{mode}).leds.includes(led),true);
  }
  const at=1.5+.6*PRIVACY_MARKS.resolver;assert.equal(privacyFrame(at-.001).leds.includes('resolver'),false);assert.equal(privacyFrame(at+.001).leds.includes('resolver'),true);
});
test('Privacy replies finish before application playback and unsupported modes fall back',()=>{
  assert.equal(privacyFrame(1.9,{query:1}).phase,'reply');assert.equal(privacyFrame(2.3,{query:1}).phase,'dns-complete');assert.equal(privacyFrame(2.3).phase,'reply');assert.equal(privacyFrame(3).phase,'dns-complete');assert.equal(privacyFrame(4).phase,'application');assert.equal(privacyFrame(7).phase,'complete');
  assert.ok(privacyFrame(7,{mode:'vpn'}).paths.includes('direct'));assert.equal(privacyFrame(7,{mode:'vpn'}).paths.includes('vpn'),false);
});
