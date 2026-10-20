import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compose} from '../src/lib/signal/composition.ts';
import {generatePhrase} from '../src/lib/signal/generator.ts';
import type {SignalEvent} from '../src/lib/signal/generator.ts';
import {stream} from '../src/lib/signal/prng.ts';
import {initialState} from '../src/lib/signal/store.ts';
import {createGrowth, feedGrowth, snapshotGrowth, windAt, type AttachmentSite} from '../src/lib/seasonal/growth.ts';

const sites: AttachmentSite[] = [
  {id:'limb-a/site-20', branchId:'limb-a', node:4, x:120, y:180, angle:-0.4, width:8, depth:0},
  {id:'limb-a/site-80', branchId:'limb-a', node:16, x:255, y:165, angle:0.2, width:4, depth:0},
  {id:'limb-b/site-50', branchId:'limb-b', node:9, x:610, y:240, angle:2.1, width:6, depth:0},
  {id:'limb-c/site-50', branchId:'limb-c', node:7, x:420, y:330, angle:-1.1, width:3, depth:1},
];

function event(id:string, layer:SignalEvent['layer'], midi:number, extra:Partial<SignalEvent>={}):SignalEvent {
  return {id,step:0,layer,midi,velocity:.72,duration:.5,pan:0,entropy:.31,bend:0,offsets:[],...extra};
}

function pulseRun(growth:ReturnType<typeof createGrowth>, state=initialState('A19C'), start=0, groups=4) {
  let at=start;
  for(let group=0;group<groups;group++){
    const midi=60+group*2;
    for(let repeat=0;repeat<3;repeat++){
      feedGrowth(growth,event(`pulse-${group}-${repeat}`,'pulse',midi,{interval:repeat-1}),at,state);
      at+=1;
    }
    at+=2;
  }
  return at;
}

test('same seed, attachment set and scheduled trace produce the same snapshot',()=>{
  const state=initialState('A19C'),a=createGrowth('A19C',sites),b=createGrowth('A19C',[...sites].reverse());
  let at=0;
  for(let phrase=0;phrase<5;phrase++){
    const notes=[60,62,64,60,62,64];
    for(let index=0;index<notes.length;index++){
      const layer=index%3===0?'body':index%3===1?'pulse':'grain';
      const item=event(`${phrase}:${index}:${layer}`,layer,notes[index],{sampleRole:'accent',velocity:.54});
      feedGrowth(a,item,at,state);feedGrowth(b,item,at,state);at+=2.25;
    }
  }
  assert.deepEqual(snapshotGrowth(a),snapshotGrowth(b));
  const copy=snapshotGrowth(a);copy.shoots[0]&&(copy.shoots[0].length=-1);
  assert.notEqual(snapshotGrowth(a).shoots[0]?.length,-1);
});

test('shoots attach to stable scaffold sites, persist across phrases, and respect both caps',()=>{
  const state=initialState('A19C'),growth=createGrowth('A19C',sites);
  pulseRun(growth,state,0,8);
  const before=snapshotGrowth(growth).shoots;
  assert.ok(before.length>0);
  assert.ok(before.every(shoot=>sites.some(site=>site.id===shoot.siteId)));
  const early=before[0];
  pulseRun(growth,state,120,12);
  const after=snapshotGrowth(growth).shoots;
  assert.deepEqual(after[0],early);
  assert.ok(after.length<=96);

  const compact=createGrowth('A19C',sites,true);
  pulseRun(compact,state,0,48);
  assert.equal(snapshotGrowth(compact).shoots.length,48);
  assert.ok(snapshotGrowth(compact).shoots.every(shoot=>shoot.width>=.45&&shoot.width<=3.2));
});

test('planted Pulse events attach to the nearest authored site and expose renderer stats',()=>{
  const state=initialState('A19C'),growth=createGrowth('A19C',sites);
  const anchor={x:120/900*1000,y:180/1200*500};
  for(let index=0;index<3;index++)feedGrowth(growth,event(`planted-${index}`,'pulse',72,{plant:true,anchor}),index*5,state);
  const snapshot=snapshotGrowth(growth);
  assert.equal(snapshot.shoots[0].siteId,'limb-a/site-20');
  assert.deepEqual(snapshot.stats,{events:3,shoots:1,blooms:0,shootCap:96,flowerCap:3,maturity:growth.maturity});
});

test('growth rate budgets only future qualifying shoots; entropy changes only new geometry',()=>{
  const budgets=[1,1,2,2,3];
  for(let level=0;level<=4;level++){
    const state={...initialState('A19C'),growth:level,entropy:0},growth=createGrowth('A19C',sites);
    for(let index=0;index<3;index++)feedGrowth(growth,event(`budget-${level}-${index}`,'pulse',60),index*5,state);
    assert.equal(growth.shoots.length,budgets[level]);
  }

  const fixedState={...initialState('A19C'),growth:0,entropy:0},fixed=createGrowth('A19C',sites);
  const mutableState={...fixedState},mutable=createGrowth('A19C',sites);
  for(let index=0;index<3;index++){
    const item=event(`same-first-${index}`,'pulse',60);
    feedGrowth(fixed,item,index*5,fixedState);feedGrowth(mutable,item,index*5,mutableState);
  }
  const retained=snapshotGrowth(mutable).shoots[0];
  mutableState.growth=4;mutableState.entropy=1;
  const scoreBefore=generatePhrase(mutableState);
  for(let index=0;index<3;index++)feedGrowth(mutable,event(`same-next-${index}`,'pulse',60),20+index*5,mutableState);
  assert.deepEqual(snapshotGrowth(mutable).shoots[0],retained);
  assert.ok(snapshotGrowth(mutable).shoots.length>1);
  assert.deepEqual(generatePhrase(mutableState),scoreBefore);

  const low=createGrowth('A19C',sites),high=createGrowth('A19C',sites),lowState={...initialState('A19C'),entropy:0},highState={...initialState('A19C'),entropy:1};
  for(let index=0;index<3;index++){
    const item=event(`entropy-${index}`,'pulse',64,{interval:2});
    feedGrowth(low,item,index*5,lowState);feedGrowth(high,item,index*5,highState);
  }
  const still=low.shoots[0],organic=high.shoots[0];
  assert.equal(still.curvature,0);
  assert.ok(Math.abs(organic.curvature)>0);
  assert.ok(still.angle!==organic.angle||still.length!==organic.length||still.curvature!==organic.curvature);
});

test('grain only adds bounded detail to existing shoots and join replays do nothing',()=>{
  const state=initialState('A19C'),growth=createGrowth('A19C',sites);
  feedGrowth(growth,event('grain-before','grain',72,{sampleRole:'accent'}),1,state);
  assert.equal(growth.events,1);
  assert.equal(growth.shoots.length,0);
  pulseRun(growth,state,2,1);
  const shoot=growth.shoots[0];assert.ok(shoot);
  for(let index=0;index<10;index++)feedGrowth(growth,event(`grain-${index}`,'grain',72,{sampleRole:'accent'}),20+index,state);
  assert.ok(growth.shoots[0].detailCount<=4);
  const before=snapshotGrowth(growth);
  feedGrowth(growth,event('join:1:bed','grain',72,{sampleRole:'bed'}),50,state);
  assert.deepEqual(snapshotGrowth(growth),before);
});

test('Body support is bounded and rare blooms obey recurrence, maturity, age, cooldown and caps',()=>{
  const seed='A19C',state=initialState(seed),tonic=compose(seed).tonic;
  const gate=42+78+Math.floor(stream(seed,'canopy-growth','bloom-seed-gate')()*61);
  for(const compact of [false,true]){
    const growth=createGrowth(seed,sites,compact);
    pulseRun(growth,state,0,6);
    assert.ok(growth.shoots.length>=3);
    assert.ok(growth.maturity>=.25);
    const oldShoot=growth.shoots[0];
    // Early repeated tonic chords cannot flower before this seed's wait gate.
    for(let index=0;index<8;index++)feedGrowth(growth,event(`${compact}:body-early-${index}`,'body',tonic),Math.max(0,gate-9)+index*.3,state);
    assert.ok(growth.support.every(item=>item.reinforcement<=1));
    assert.ok(growth.shoots.every(shoot=>shoot.bloomAt===undefined));

    let at=gate+1;
    for(let index=0;index<6;index++){feedGrowth(growth,event(`${compact}:body-first-${index}`,'body',tonic),at,state);at+=1;}
    const first=snapshotGrowth(growth).shoots.find(shoot=>shoot.bloomAt!==undefined);
    assert.ok(first);
    assert.ok(first.budBorn!==undefined);
    assert.ok(first.bloomAt!-first.born>8);
    assert.ok(first.bloomAt!>=gate&&first.bloomAt!<at);
    assert.equal(oldShoot.id,growth.shoots[0].id);

    const beforeCooldown=snapshotGrowth(growth).shoots.filter(shoot=>shoot.bloomAt!==undefined).length;
    feedGrowth(growth,event(`${compact}:body-cooldown-49`,'body',tonic),first.bloomAt!+49,state);
    assert.equal(growth.shoots.filter(shoot=>shoot.bloomAt!==undefined).length,beforeCooldown);
    for(const offset of [74,75,77])feedGrowth(growth,event(`${compact}:body-after-first-${offset}`,'body',tonic),first.bloomAt!+offset,state);
    const second=snapshotGrowth(growth).shoots.find(shoot=>shoot.bloomAt!==undefined&&shoot.id!==first.id);
    assert.ok(second);
    assert.ok(second.bloomAt!-first.bloomAt!>=50&&second.bloomAt!-first.bloomAt!<=77);
    for(const offset of [49,74,75,77])feedGrowth(growth,event(`${compact}:body-after-second-${offset}`,'body',tonic),second.bloomAt!+offset,state);
    const count=growth.shoots.filter(shoot=>shoot.bloomAt!==undefined).length;
    assert.equal(count,compact?2:3);
    assert.equal(oldShoot.id,growth.shoots[0].id);
  }
});

test('the unchanged score can start attached growth early and reserve its first flower for maturity',()=>{
  for(const seed of ['A19C','0000','FFFF']){
    const state=initialState(seed),growth=createGrowth(seed,sites),step=60/state.bpm/4;
    let firstShoot:number|undefined,firstBloom:number|undefined;
    for(let cycle=0;cycle<24;cycle++){
      const variation=Math.floor(cycle/Math.max(1,5-state.mutation));
      for(const item of generatePhrase(state,variation,cycle)){
        const at=(cycle*64+item.step)*step+(item.microtiming??0);
        if(at>180)continue;
        feedGrowth(growth,item,at,state);
        firstShoot??=growth.shoots[0]?.born;
        firstBloom??=growth.shoots.find(shoot=>shoot.bloomAt!==undefined)?.bloomAt;
      }
    }
    assert.ok(firstShoot!==undefined&&firstShoot<30,`${seed} should produce attached growth in the opening half-minute`);
    assert.ok(firstBloom!==undefined&&firstBloom>=120&&firstBloom<=180,`${seed} first flower should be a later musical maturity`);
  }
});

test('gentle and gust Air envelopes stay within bounds, decay, and do not change shoots',()=>{
  const state=initialState('A19C'),growth=createGrowth('A19C',sites);
  const before=snapshotGrowth(growth);
  feedGrowth(growth,event('air-soft','air',72,{velocity:.12,duration:2}),10,state);
  const soft=Array.from({length:40},(_,index)=>windAt(growth,10+index*.5));
  assert.equal(windAt(growth,10),0);
  assert.ok(Math.abs(windAt(growth,10.1))<.1);
  assert.ok(Math.abs(windAt(growth,10.35))<.35);
  assert.ok(Math.abs(windAt(growth,17.8))<.05);
  assert.ok(soft.every(value=>Math.abs(value)<=.3500001));
  assert.ok(soft.some(value=>Math.abs(value)>.02));
  assert.equal(windAt(growth,100),0);

  feedGrowth(growth,event('air-gust','air',72,{velocity:.8,duration:2}),110,state);
  const gust=Array.from({length:40},(_,index)=>windAt(growth,110+index*.5));
  assert.ok(gust.every(value=>Math.abs(value)<=.5500001));
  assert.equal(snapshotGrowth(growth).shoots.length,before.shoots.length);
  assert.equal(snapshotGrowth(growth).events,2);
});
