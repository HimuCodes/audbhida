import {test} from 'node:test';
import assert from 'node:assert/strict';
import {frameFor,sourceTrace,LOADS,DURATION,PACKETS} from './src/model.mjs';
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
    const f=frameFor('privacy-pi',4,{mode});assert.deepEqual(f.paths,['dns',mode]);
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
    assert.equal(airborne.packet,index);assert.ok(airborne.dots.air>=0);assert.equal(airborne.rows[index],false);
    assert.equal(recording.packet,index);assert.ok(recording.dots.capture>=0);assert.equal(recording.rows[index],false);assert.equal(captured.rows[index],true);
  }
  assert.equal(frameFor('slipper-zero',5.2,{omit:true}).packet,-1);
  assert.equal(PACKETS[2].source,PACKETS[3].destination);assert.equal(PACKETS[2].destination,PACKETS[3].source);
  assert.match(PACKETS[0].destination,/^ff(:ff){5}$/);
});
