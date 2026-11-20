import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInkGarden, type InkGarden } from '../src/lib/signal/ink/model.ts';
import { generatePhrase, type SignalEvent } from '../src/lib/signal/generator.ts';
import { initialState, type SignalState } from '../src/lib/signal/store.ts';
import { flowerForm } from '../src/lib/signal/ink/pigment.js';
import { growthProgress } from '../src/lib/signal/garden.ts';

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
    assert.ok(Number.isFinite(node.angle));assert.ok(node.born>=0&&node.born<=20);
  }
  assert.equal(model.organs.filter(mark=>mark.kind==='bud').length,3);
  const buds=model.organs.filter(mark=>mark.kind==='bud');
  assert.deepEqual(buds.map(mark=>mark.born).map(Math.round),[20,20,21]);
  for(const bud of buds){
    const node=model.garden.nodes[bud.node],arrival=Math.max(20,node.born+node.duration);
    assert.equal(bud.born,arrival);
    assert.equal(growthProgress({born:bud.born,duration:bud.duration} as Parameters<typeof growthProgress>[0],arrival-.001),0);
    assert.equal(growthProgress({born:bud.born,duration:bud.duration} as Parameters<typeof growthProgress>[0],arrival),0);
    assert.ok(growthProgress({born:bud.born,duration:bud.duration} as Parameters<typeof growthProgress>[0],arrival+bud.duration/2)>.49);
    assert.equal(growthProgress({born:bud.born,duration:bud.duration} as Parameters<typeof growthProgress>[0],arrival+bud.duration,true),1);
    assert.equal(growthProgress({born:bud.born,duration:bud.duration} as Parameters<typeof growthProgress>[0],arrival-.001,true),0);
  }
  assert.equal(model.organs.filter(mark=>mark.kind==='leaf').length,14);
  assert.equal(model.garden.nodes[0].born,0);
  assert.ok(model.garden.nodes.slice(1).some(node=>node.born>0));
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
  for(const [model,entropy]of [[low,0],[high,1]] as const){
    model.feed(note('motif-1',{motif:'M',step:0}),20,{...state,entropy});
    model.feed(note('support',{layer:'body',motif:undefined}),21,state);
    model.feed(note('motif-2',{motif:'M',step:16}),29,{...state,entropy});
    model.feed(note('support-2',{layer:'body',motif:undefined}),30,state);
    model.feed(note('motif-3',{motif:'M',step:32}),37,{...state,entropy});
  }
  assert.deepEqual(geometry(low).slice(0,prefix.length),prefix);
  assert.deepEqual(geometry(high).slice(0,prefix.length),prefix);
  assert.notDeepEqual(geometry(low).slice(prefix.length),geometry(high).slice(prefix.length));
  const slow=createInkGarden('73F2'),fast=createInkGarden('73F2');
  const plant=note('growth-control',{plant:true,gesture:'start',intent:'anchor',anchor:{x:700,y:250}});
  slow.feed(plant,25,{...state,growth:0});fast.feed(plant,25,{...state,growth:4});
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

test('a drag guides exactly three accepted pulses, including the last eligible pulse',()=>{
  const model=createInkGarden('73F2'),state=initialState();
  model.feed(note('drag',{intent:'vector',gesture:'move',anchor:{x:500,y:250}}),0,state);
  const counts=[model.garden.nodes.length];
  for(let index=1;index<=3;index++){
    model.feed(note(`guided:${index}`),index,state);counts.push(model.garden.nodes.length);
  }
  assert.deepEqual(counts,[10,14,18,22]);
});

test('guided steering expires after five seconds and exhausts after three successful shoots',()=>{
  const expired=createInkGarden('73F2'),exhausted=createInkGarden('73F2'),state=initialState();
  expired.feed(note('expired-drag',{intent:'vector',gesture:'move',anchor:{x:500,y:250}}),0,state);
  expired.feed(note('too-late'),5.001,state);assert.equal(expired.garden.nodes.length,10);
  exhausted.feed(note('exhausted-drag',{intent:'vector',gesture:'move',anchor:{x:500,y:250}}),0,state);
  for(let index=1;index<=3;index++)exhausted.feed(note(`exhaust:${index}`),index,state);
  exhausted.feed(note('after-quota'),4,state);assert.equal(exhausted.garden.nodes.length,22);
});

test('body, air, explicit anchors and duplicate deliveries do not spend guided pulse quota',()=>{
  const model=createInkGarden('73F2'),state=initialState();
  model.feed(note('quota-drag',{intent:'vector',gesture:'move',anchor:{x:500,y:250}}),0,state);
  model.feed(note('quota-body',{layer:'body',motif:undefined}),.2,state);
  model.feed(note('quota-air',{layer:'air',motif:undefined}),.3,state);
  const beforeExplicit=model.garden.nodes.length;
  model.feed(note('explicit-anchor',{plant:true,anchor:{x:760,y:180}}),1,state);
  assert.ok(model.garden.nodes.length>beforeExplicit);
  assert.ok(model.garden.nodes.slice(beforeExplicit).every(node=>node.eventId==='explicit-anchor'));
  const guided=note('guided-duplicate');
  assert.equal(model.feed(guided,1.2,state),true);
  const afterFirst=model.garden.nodes.length;
  assert.equal(model.feed(guided,1.2,state),false);assert.equal(model.garden.nodes.length,afterFirst);
  model.feed(note('guided-after-duplicate-2'),1.4,state);
  model.feed(note('guided-after-duplicate-3'),1.6,state);
  assert.equal(model.garden.nodes.length,beforeExplicit+16);
});

test('a capped guided pulse keeps its quota until three later shoots succeed',()=>{
  const model=createInkGarden('73F2',{cap:10}),state=initialState();
  model.feed(note('capped-drag',{intent:'vector',gesture:'move',anchor:{x:500,y:250}}),0,state);
  for(let index=1;index<=3;index++)model.feed(note(`blocked:${index}`),index,state);
  assert.equal(model.garden.nodes.length,10);
  model.setBudget(40,16);
  for(let index=1;index<=3;index++)model.feed(note(`unblocked:${index}`),4+index*.2,state);
  assert.equal(model.garden.nodes.length,22);
});

test('attachment diagnostics catch corrupt graph and organ links while accepting ghost offsets',()=>{
  const model=createInkGarden('73F2');
  assert.equal(model.statistics().attachmentError,0);
  const child=model.garden.nodes[1];
  child.parent=null;assert.ok(model.statistics().attachmentError>0);child.parent=0;
  child.parent=undefined as unknown as number;assert.ok(model.statistics().attachmentError>0);child.parent=0;
  child.parent=99;assert.ok(model.statistics().attachmentError>0);child.parent=0;
  child.parent=1;assert.ok(model.statistics().attachmentError>0);child.parent=0;
  const originalCurvature=child.curvature;child.curvature=Number.NaN;
  assert.ok(model.statistics().attachmentError>0);child.curvature=originalCurvature;
  const originalX=child.x;child.x=Number.NaN;assert.ok(model.statistics().attachmentError>0);child.x=originalX;
  const leaf=model.organs.find(mark=>mark.kind==='leaf'&&!mark.exposure)!;
  const leafNode=model.garden.nodes[leaf.node],leafParent=leafNode.parent;
  leafNode.parent=999;assert.ok(model.statistics().attachmentError>0);leafNode.parent=leafParent;
  const anchor={...leaf.anchor!};leaf.anchor={x:anchor.x+3,y:anchor.y};
  assert.ok(model.statistics().attachmentError>0);leaf.anchor=anchor;
  leaf.node=100;assert.ok(model.statistics().attachmentError>0);leaf.node=2;
  const bud=model.organs.find(mark=>mark.kind==='bud')!,budNode=model.garden.nodes[bud.node];
  bud.anchor={x:budNode.x+3,y:budNode.y};assert.ok(model.statistics().attachmentError>0);
  bud.anchor={x:budNode.x,y:budNode.y};
  const flower={...bud,id:'test-flower-anchor',kind:'flower' as const,anchor:{x:budNode.x,y:budNode.y+3}};
  model.organs.push(flower);assert.ok(model.statistics().attachmentError>0);model.organs.splice(model.organs.indexOf(flower),1);
  const ghost=model.afterimages;
  ghost.push({...leaf,id:'offset-ghost',exposure:'ghost',anchor:{x:leaf.anchor!.x+2,y:leaf.anchor!.y-3}});
  model.accents.push({...leaf,id:'offset-wet',kind:'wash',anchor:{x:leaf.anchor!.x+5,y:leaf.anchor!.y-4}});
  assert.equal(model.statistics().attachmentError,0);
});

test('motif return memory stays bounded, deterministic, and protects attached sites',()=>{
  const state=initialState(),first=createInkGarden('73F2'),second=createInkGarden('73F2');
  const feed=(model:InkGarden)=>{
    for(let index=0;index<2000;index++){
      const event=note(`motif:${index}`,{motif:`M${index}`});
      model.feed(event,30,state,`input:${index}:${event.id}`);
    }
    model.feed(note('protected-bud-support',{layer:'body',motif:undefined}),30,state,'input:2000:support');
    const returning=note('motif:1999-return',{motif:'M1999'});
    model.feed(returning,30,state,'score:176:return');
  };
  feed(first);feed(second);
  assert.ok(first.statistics().motifReturnCount<=128);
  assert.ok(first.statistics().protectedMotifReturnCount>0);
  assert.equal(first.statistics().protectedMotifReturnCount,first.statistics().siteMotifCount);
  assert.equal(first.statistics().motifReturnCount,second.statistics().motifReturnCount);
  assert.deepEqual(first.organs,second.organs);
  assert.ok(first.statistics().flowerBirths>0,'a motif chosen before history saturation still returns to bloom its attached bud');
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

test('negative historical prefeed does not pre-grow the timed scaffold; later recurrence adds sparse shoots',()=>{
  for(const seed of ['73F2','4C2A','C0DE','BEEF','00A0','FFFF']){
    const model=createInkGarden(seed),state=initialState(seed),step=60/state.bpm/4;
    for(const event of generatePhrase(state))model.feed(event,(event.step-64)*step,state,`warmup:${event.step}:${event.id}`);
    assert.equal(model.garden.nodes.length,10,`${seed} negative prefeed leaves the scaffold intact`);
    const prefix=geometry(model),runs=model.runs.length;
    score(model,state,19);
    assert.equal(model.garden.nodes.length,10,`${seed} scaffold is still revealing`);
    score(model,state,120);
    assert.ok(model.garden.nodes.length>10,`${seed} eventually responds to repeated motifs`);
    assert.ok(model.garden.nodes.length<60,`${seed} remains a quiet garden`);
    assert.ok(model.runs.length>runs);assert.deepEqual(geometry(model).slice(0,10),prefix);
  }
});

test('recurrence and body support gradually flower established sites while leaves remain distinct',()=>{
  const model=createInkGarden('73F2'),state=initialState();
  const leaves=model.organs.filter(mark=>mark.kind==='leaf');
  score(model,state,130);
  assert.ok(model.statistics().flowerBirths>=3);assert.ok(model.statistics().flowerCount>0);assert.ok(model.statistics().flowerCount<=9);
  assert.ok(model.afterimages.length>0);
  assert.ok(model.organs.filter(mark=>mark.kind==='flower').every(mark=>mark.role&&mark.flowerKind&&!mark.life));
  for(const leaf of leaves)assert.deepEqual(model.organs.find(mark=>mark.id===leaf.id),leaf,'foliage keeps its original pigment and birth through flowering');
  assert.ok(model.organs.filter(mark=>mark.kind==='leaf').length>0);
  for(const mark of [...model.organs,...model.afterimages,...model.accents]){
    assert.ok(Number.isInteger(mark.node)&&mark.node>=0&&mark.node<model.garden.nodes.length);
    assert.ok([mark.angle,mark.length,mark.width,mark.opacity].every(Number.isFinite));
    if(mark.anchor)assert.ok(Number.isFinite(mark.anchor.x)&&Number.isFinite(mark.anchor.y));
  }
  assert.ok(model.organs.length<=96);assert.ok(model.afterimages.length<=10);assert.ok(model.echoes.length<=3);
});

test('long sessions and lower budgets retain existing branches with bounded living resources',()=>{
  const model=createInkGarden('73F2',{cap:1000}),state=initialState();score(model,state,240);
  const prefix=geometry(model),before=model.garden.nodes.length;
  model.setBudget(before,24);assert.deepEqual(geometry(model),prefix);assert.ok(model.garden.cap>=before);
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
  const model=createInkGarden('73F2'),state=initialState();score(model,state,130);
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
  const model=createInkGarden('73F2',{cap:120}),state=initialState();
  const donors=new Map<string,ReturnType<typeof flowerForm>>();let remembered=0;
  const step=60/state.bpm/4;
  for(let cycle=0;cycle*64*step<=240;cycle++)for(const event of generatePhrase(state,Math.floor(cycle/3),cycle)){
    const at=(cycle*64+event.step)*step;if(at>240)continue;
    for(const memory of model.afterimages){
      assert.ok(memory.sourceId);assert.ok(donors.has(memory.sourceId));
      assert.deepEqual(flowerForm(memory),donors.get(memory.sourceId));remembered++;
    }
    for(const organ of model.organs)if(organ.kind==='flower'){
      const sourceId=organ.sourceId??`${model.seed}:${organ.id}`;
      donors.set(sourceId,flowerForm({...organ,sourceId}));
    }
    model.feed(event,at,state,`score:${cycle*64+event.step}:${event.id}`);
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

test('elapsed support alone cannot bloom; related returns make a modest multicolour flowering garden',()=>{
  const quiet=createInkGarden('73F2'),state=initialState();
  for(let at=0;at<180;at+=3)quiet.feed(note('support:'+at,{layer:'body',motif:undefined}),at,state);
  assert.equal(quiet.statistics().flowerBirths,0);
  for(const seed of ['73F2','19BD','4F09']){
    const model=createInkGarden(seed),music=initialState(seed),step=60/music.bpm/4;
    const colours=new Set<string>();let firstBloom=Infinity,peak=0,memories=0;
    for(let cycle=0;cycle*64*step<180;cycle++)for(const event of generatePhrase(music,Math.floor(cycle/3),cycle)){
      const at=(cycle*64+event.step)*step;if(at>180)continue;
      model.feed(event,at,music,`score:${cycle*64+event.step}:${event.id}`);
      const flowers=model.organs.filter(mark=>mark.kind==='flower');
      if(flowers.length)firstBloom=Math.min(firstBloom,at);
      flowers.forEach(mark=>colours.add(mark.color));peak=Math.max(peak,flowers.length);
      memories=Math.max(memories,model.afterimages.length);
      if(at<20)assert.equal(flowers.length,0);
      assert.ok(flowers.filter(mark=>mark.role==='anchor').length<=1);
    }
    assert.ok(firstBloom>=25&&firstBloom<60,seed+' rewards watching the first minute');
    assert.ok(peak>3&&peak<=9,seed+' supports small flowers beyond the original three');
    for(const colour of ['#c67e8e','#7896b2','#c9b66c'])assert.ok(colours.has(colour),seed+' includes pink, blue and yellow flowers');
    assert.ok(memories>0&&memories<=4);
  }
});


test('a bloom captures musical passage energy once, with richer faster opening on stronger notes',()=>{
  function firstBloom(velocity:number){
    const state=initialState('73F2'),model=createInkGarden(state.seed),step=60/state.bpm/4;
    for(let cycle=0;cycle<12;cycle++)for(const original of generatePhrase(state,Math.floor(cycle/3),cycle)){
      const at=(cycle*64+original.step)*step;
      model.feed({...original,velocity},at,state,`score:${cycle*64+original.step}:${original.id}`);
      const flower=model.organs.find(o=>o.kind==='flower'&&o.node===4);
      if(flower)return{model,state,flower:{...flower},at};
    }
    throw new Error('Expected the primary flower to open');
  }
  const quiet=firstBloom(.1),strong=firstBloom(.9);
  assert.equal(quiet.flower.born,strong.flower.born,'musical strength must not accelerate flowering readiness');
  assert.equal(quiet.flower.length,strong.flower.length);
  assert.ok(strong.flower.musicalEnergy!>quiet.flower.musicalEnergy!);
  assert.ok(strong.flower.opening!>quiet.flower.opening!);
  assert.ok(strong.flower.opacity>quiet.flower.opacity);
  assert.ok(strong.flower.duration<quiet.flower.duration);
  for(let i=0;i<20;i++)strong.model.feed(note(`late-body-${i}`,{layer:'body',motif:undefined,velocity:.1}),strong.at+.1+i*.15,strong.state,`input:${10000+i}:body`);
  assert.deepEqual(strong.model.organs.find(o=>o.id===strong.flower.id),strong.flower,'later notes must not repaint an opened flower');
});
