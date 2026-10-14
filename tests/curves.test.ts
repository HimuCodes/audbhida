import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGarden, feedGarden, growthTerritories, type BranchNode } from '../src/lib/signal/garden.ts';
import { branchCurve } from '../src/lib/signal/curves.ts';
import { initialState } from '../src/lib/signal/store.ts';
import { generatePhrase } from '../src/lib/signal/generator.ts';

test('seeded territories leave negative space and define distinct silhouettes',()=>{
  const silhouettes=new Set();
  for(const seed of ['73F2','A19C','0000','FFFF','0B77','1234']){
    const territories=growthTerritories(seed), garden=createGarden(seed);
    assert.ok(territories.length>=3&&territories.length<=5);
    assert.deepEqual(territories,growthTerritories(seed));silhouettes.add(JSON.stringify(territories));
    garden.attractors.forEach((point,i)=>{const area=territories[i%territories.length];assert.ok(((point.x-area.x)/area.rx)**2+((point.y-area.y)/area.ry)**2<=1.001);});
  }
  assert.equal(silhouettes.size,6);
});
test('branch curves meet along the stored tangent and reveal a true curve prefix',()=>{
  const node=(x:number,y:number,angle:number):BranchNode=>({parent:0,x,y,angle,thickness:1,born:0,duration:1,energy:1,layer:'pulse',eventId:'test',children:0,trunk:false,curvature:1});
  const a=node(0,0,0),b=node(20,-10,-.7),c=node(40,-35,-1);
  const first=branchCurve(a,b),second=branchCurve(b,c),half=branchCurve(a,b,.5),zero=branchCurve(a,b,0);
  assert.deepEqual(first.end,second.start);assert.deepEqual(first.end,{x:b.x,y:b.y});assert.deepEqual(zero.end,zero.start);
  const incoming={x:first.end.x-first.c2.x,y:first.end.y-first.c2.y},outgoing={x:second.c1.x-second.start.x,y:second.c1.y-second.start.y};
  assert.ok(Math.abs(incoming.x*outgoing.y-incoming.y*outgoing.x)<1e-9);
  assert.ok(half.end.x>0&&half.end.x<20);assert.notEqual(half.end.y,-5);
});
test('melodic ascent and descent guide growth instead of MIDI parity',()=>{
  const state={...initialState(),entropy:.8,mutation:0,memory:0}, body=generatePhrase(state).find(event=>event.layer==='body')!;
  const base=generatePhrase(state).find(event=>event.layer==='pulse')!;
  const grow=(midi:number,interval:number)=>{const garden=createGarden(state.seed);feedGarden(garden,body,0,state);const before=garden.nodes.length;feedGarden(garden,{...base,id:'same',midi,interval},2,state);return garden.nodes.slice(before);};
  const up=grow(69,7),down=grow(69,-7);
  assert.ok(up.length&&down.length);assert.ok(up[0].y<down[0].y);
  assert.deepEqual(grow(69,0).map(node=>[node.x,node.y]),grow(70,0).map(node=>[node.x,node.y]));
});
test('Body reinforces mature paths within a bounded tapered width',()=>{
  const state=initialState(),garden=createGarden(state.seed,20),body=generatePhrase(state).find(event=>event.layer==='body')!;
  feedGarden(garden,body,0,state);feedGarden(garden,body,2,state);
  feedGarden(garden,body,4,state);
  const count=garden.nodes.length,old=garden.nodes[1].thickness;
  for(let i=0;i<80;i++)feedGarden(garden,body,4+i,state);
  assert.equal(garden.nodes.length,count);assert.ok(garden.nodes[1].thickness>old);
  assert.ok(garden.nodes.every(node=>node.thickness<=3.3));
  assert.ok(garden.nodes[1].thickness>garden.nodes[garden.trunk].thickness);
});
