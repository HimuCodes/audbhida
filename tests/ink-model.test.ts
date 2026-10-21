import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInkGarden, type InkGarden } from '../src/lib/signal/ink/model.ts';
import { generatePhrase, type SignalEvent } from '../src/lib/signal/generator.ts';
import { initialState, type SignalState } from '../src/lib/signal/store.ts';
import { flowerForm } from '../src/lib/signal/ink/pigment.js';

const base=generatePhrase(initialState()).find(event=>event.layer==='pulse')!;
const note=(id:string,details:Partial<SignalEvent>={}):SignalEvent=>({...base,id,...details});
const geometry=(model:InkGarden)=>model.garden.nodes.map(({x,y,parent})=>({x,y,parent}));
const snapshot=(model:InkGarden)=>JSON.stringify({garden:model.garden,ecology:model.ecology,runs:model.runs,
  organs:model.organs,afterimages:model.afterimages,accents:model.accents,stats:model.statistics()});
function score(model:InkGarden,state:SignalState,seconds:number){
  const step=60/state.bpm/4;
  for(let cycle=0;cycle*64*step<=seconds;cycle++)for(const event of generatePhrase(state,Math.floor(cycle/3),cycle)){
    const at=(cycle*64+event.step)*step;if(at>seconds)continue;
    model.feed(event,at,state,`score:${cycle*64+event.step}:${event.id}`);
  }
}

test('the authored specimen is a connected seed graph with real offshoot attachments',()=>{
  const model=createInkGarden('73f2');assert.equal(model.seed,'73F2');
  assert.equal(model.garden.nodes.length,10);assert.equal(model.runs.length,3);
  assert.deepEqual(model.garden.nodes.map(node=>node.parent),[null,0,1,2,3,2,5,6,3,8]);
  assert.deepEqual(model.runs.map(run=>run.nodes),[[0,1,2,3,4],[2,5,6,7],[3,8,9]]);
  for(const [index,node]of model.garden.nodes.entries()){
    assert.equal(node.children,model.garden.nodes.filter(other=>other.parent===index).length);
    assert.ok(Number.isFinite(node.angle));assert.ok(node.born<=-60);
  }
  assert.equal(model.organs.filter(mark=>mark.kind==='bud').length,3);
  assert.ok(model.organs.every(mark=>mark.node>=0&&mark.node<10));
});

test('event replay is deterministic while inspection and elapsed presentation do not grow anything',()=>{
  const first=createInkGarden('73F2'),second=createInkGarden('73F2'),state=initialState();
  score(first,state,60);score(second,state,60);assert.equal(snapshot(first),snapshot(second));
  const before=snapshot(first),revision=first.revision;
  for(const at of [0,1,20,300])first.statistics(at);
  assert.equal(snapshot(first),before);assert.equal(first.revision,revision);
});

test('entropy affects future geometry, growth rate works, and existing branch coordinates persist',()=>{
  const low=createInkGarden('73F2'),high=createInkGarden('73F2'),state=initialState();
  const prefix=geometry(low);
  low.feed(note('future'),0,{...state,entropy:0});high.feed(note('future'),0,{...state,entropy:1});
  assert.deepEqual(geometry(low).slice(0,prefix.length),prefix);
  assert.deepEqual(geometry(high).slice(0,prefix.length),prefix);
  assert.notDeepEqual(geometry(low).slice(prefix.length),geometry(high).slice(prefix.length));
  const slow=createInkGarden('73F2'),fast=createInkGarden('73F2'),body=note('body',{layer:'body'});
  slow.feed(body,0,{...state,growth:0});fast.feed(body,0,{...state,growth:4});
  assert.ok(fast.garden.nodes.length>slow.garden.nodes.length);
});

test('drag steers subsequent growth without generating a branch for each pointer move',()=>{
  const left=createInkGarden('73F2'),right=createInkGarden('73F2'),state=initialState();
  const nodes=left.garden.nodes.length;
  left.feed(note('drag',{intent:'vector',gesture:'move',anchor:{x:100,y:70}}),0,state);
  right.feed(note('drag',{intent:'vector',gesture:'move',anchor:{x:900,y:420}}),0,state);
  assert.equal(left.garden.nodes.length,nodes);assert.equal(right.garden.nodes.length,nodes);
  left.feed(note('next'),1,state);right.feed(note('next'),1,state);
  assert.notDeepEqual(geometry(left).slice(nodes),geometry(right).slice(nodes));
  assert.ok(left.ecology.glyphs.some(glyph=>glyph.kind==='vector'));
  const tap=createInkGarden('73F2');
  tap.feed(note('tap',{plant:true,intent:'anchor',gesture:'start',anchor:{x:500,y:250}}),0,state);
  assert.ok(tap.garden.nodes.length>nodes);assert.ok(tap.accents.some(mark=>mark.anchor?.x===500));
});

test('hold release changes glyph state without adding branches and noise has immediate feedback',()=>{
  const model=createInkGarden('73F2'),state=initialState();
  model.feed(note('hold',{layer:'body',intent:'hold',gesture:'start',anchor:{x:500,y:250}}),0,state);
  assert.ok(model.statistics().heldCount>0);const before=geometry(model);
  model.feed(note('release',{layer:'body',intent:'hold',gesture:'end'}),1,state);
  assert.deepEqual(geometry(model),before);assert.equal(model.statistics().heldCount,0);
  model.feed(note('noise',{layer:'air',intent:'noise',gesture:'start',anchor:{x:300,y:150}}),2,state);
  assert.ok(model.ecology.glyphs.some(glyph=>glyph.kind==='noise'));
  assert.ok(model.accents.some(mark=>mark.anchor?.x===300));
});

test('exact retries do nothing while repeated held performances at new times remain distinct',()=>{
  const model=createInkGarden('73F2'),state=initialState(),event=note('held');
  assert.equal(model.feed(event,0,state),true);const before=snapshot(model);
  assert.equal(model.feed(event,0,{...state,entropy:1}),false);assert.equal(snapshot(model),before);
  assert.equal(model.feed(event,1,state),true);assert.equal(model.events,2);
  assert.equal(model.feed(event,2,state,'transport:2'),true);const explicit=snapshot(model);
  assert.equal(model.feed(event,3,state,'transport:2'),false);assert.equal(snapshot(model),explicit);
});

test('occurrence bookkeeping retires old IDs and rejects stale retries without unbounded history',()=>{
  const model=createInkGarden('73F2',{cap:10}),state=initialState();
  for(let i=0;i<1500;i++)model.feed(note(`move:${i}`,{intent:'vector',gesture:'move',anchor:{x:200,y:200}}),i*.1,state);
  assert.ok(model.statistics().seenCount<=512);assert.ok(model.statistics().seenCount>0);
  const before=snapshot(model);
  assert.equal(model.feed(note('move:0'),0,state),false);
  assert.equal(model.feed(note('unseen-but-stale'),0,state),false);
  assert.equal(snapshot(model),before);
});

test('historical warm-up and future music grow from the same scaffold across representative seeds',()=>{
  for(const seed of ['73F2','4C2A','C0DE','BEEF','00A0','FFFF']){
    const model=createInkGarden(seed),state=initialState(seed),step=60/state.bpm/4;
    for(const event of generatePhrase(state))model.feed(event,(event.step-64)*step,state,`warmup:${event.step}:${event.id}`);
    const warmed=model.garden.nodes.length,prefix=geometry(model),runs=model.runs.length;
    assert.ok(warmed>10,`${seed} warm-up grows`);
    score(model,state,30);
    assert.ok(model.garden.nodes.length-warmed>=16,`${seed} grows visibly in thirty seconds`);
    assert.ok(model.runs.length>runs);assert.deepEqual(geometry(model).slice(0,warmed),prefix);
  }
});

test('mature gardens renew more than three flowers over time and keep every material attached',()=>{
  const model=createInkGarden('73F2',{cap:120}),state=initialState();
  for(let i=0;i<250;i++)model.feed(note(`body:${i}`,{layer:i%3===0?'grain':'body'}),i*2,state);
  assert.ok(model.statistics().flowerBirths>3);assert.ok(model.statistics().flowerCount<=4);
  assert.ok(model.afterimages.length>0);
  for(const mark of [...model.organs,...model.afterimages,...model.accents]){
    assert.ok(Number.isInteger(mark.node)&&mark.node>=0&&mark.node<model.garden.nodes.length);
    assert.ok([mark.angle,mark.length,mark.width,mark.opacity].every(Number.isFinite));
    if(mark.anchor)assert.ok(Number.isFinite(mark.anchor.x)&&Number.isFinite(mark.anchor.y));
  }
  assert.ok(model.organs.length<=96);assert.ok(model.afterimages.length<=10);
});

test('long sessions and lower budgets retain existing branches with bounded living resources',()=>{
  const model=createInkGarden('73F2',{cap:1000}),state=initialState();score(model,state,240);
  const prefix=geometry(model),before=model.garden.nodes.length;
  model.setBudget(220,24);assert.deepEqual(geometry(model),prefix);assert.ok(model.garden.cap>=before);
  for(let i=0;i<600;i++)model.feed(note(`late:${i}`,{layer:i%3===0?'grain':i%4===0?'air':'body'}),300+i,state);
  assert.equal(model.garden.nodes.length,before);assert.deepEqual(geometry(model),prefix);
  assert.ok(model.ecology.glyphs.length<=24);assert.ok(model.garden.leaves.length<=96);
  assert.ok(model.organs.length<=96);assert.ok(model.afterimages.length<=10);assert.ok(model.accents.length<=24);
  assert.ok(model.runs.length<=model.garden.nodes.length);assert.ok(model.statistics().seenCount<=512);
  const tapped=note('at-cap',{plant:true,intent:'anchor',gesture:'start',anchor:{x:230,y:380}});
  model.feed(tapped,950,state);assert.equal(model.garden.nodes.length,before);
  assert.ok(model.accents.some(mark=>mark.anchor?.x===230));
  const pulse=model.ecology.glyphs.findLast(glyph=>glyph.eventId==='at-cap'&&glyph.kind==='pulse')!;
  const target=model.garden.nodes[pulse.path.at(-1)!];
  const nearest=Math.min(...model.garden.nodes.map(node=>Math.hypot(node.x-230,node.y-380)));
  assert.ok(Math.abs(Math.hypot(target.x-230,target.y-380)-nearest)<1e-9);
});

test('budget changes preserve all existing organ sites and afterimages for orientation reprojection',()=>{
  const model=createInkGarden('73F2'),state=initialState();score(model,state,90);
  const nodes=geometry(model),organs=JSON.stringify(model.organs),memories=JSON.stringify(model.afterimages);
  assert.ok(model.organs.length>0);assert.ok(model.afterimages.length>0);
  model.setBudget(220,24);
  assert.deepEqual(geometry(model),nodes);assert.equal(JSON.stringify(model.organs),organs);
  assert.equal(JSON.stringify(model.afterimages),memories);
  assert.equal(model.statistics().nodeCount,model.garden.nodes.length);
  model.setBudget(1000,40);
  assert.equal(JSON.stringify(model.organs),organs);assert.equal(JSON.stringify(model.afterimages),memories);
});


test('remembered flowers retain the exact seeded morphology of their live donor',()=>{
  const model=createInkGarden('73F2',{cap:10}),state=initialState();
  const donors=new Map<string,ReturnType<typeof flowerForm>>();let remembered=0;
  for(let at=0;at<80;at++){
    for(const organ of model.organs)if(organ.kind==='flower'){
      const sourceId=organ.sourceId??`${model.seed}:${organ.id}`;
      donors.set(sourceId,flowerForm({...organ,sourceId}));
    }
    model.feed(note(`life:${at}`,{layer:'body'}),at,state);
    for(const memory of model.afterimages){
      assert.ok(memory.sourceId);assert.ok(donors.has(memory.sourceId));
      assert.deepEqual(flowerForm(memory),donors.get(memory.sourceId));remembered++;
    }
  }
  assert.ok(remembered>0);
});

test('a paused score accepts fresh inputs beyond the recent window and still releases held glyphs',()=>{
  const model=createInkGarden('73F2',{cap:10}),state=initialState(),pausedAt=10;
  for(let sequence=0;sequence<700;sequence++){
    const event=note(`drag:${sequence}`,{intent:'vector',gesture:'move',anchor:{x:300,y:200}});
    assert.equal(model.feed(event,pausedAt,state,`input:${sequence}:${event.id}`),true);
  }
  assert.ok(model.statistics().seenCount<=512);
  const before=snapshot(model);
  assert.equal(model.feed(note('drag:0'),pausedAt,state,'input:0:drag:0'),false);
  assert.equal(snapshot(model),before);
  assert.equal(model.feed(note('hold',{layer:'body',intent:'hold',gesture:'start'}),pausedAt,state,'input:700:hold'),true);
  assert.ok(model.statistics().heldCount>0);
  assert.equal(model.feed(note('release',{layer:'body',intent:'hold',gesture:'end'}),pausedAt,state,'input:701:release'),true);
  assert.equal(model.statistics().heldCount,0);
  // Non-sequential caller IDs retain bounded recent dedupe without locking a
  // whole paused timestamp after older arbitrary identities are discarded.
  const unordered=createInkGarden('73F2',{cap:10});
  for(let i=0;i<700;i++)assert.equal(unordered.feed(note(`arbitrary:${i}`),pausedAt,state),true);
  assert.equal(unordered.feed(note('arbitrary:699'),pausedAt,state),false);
});
