import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCanopy,createGrass,expandPlant,FIELD,penumbraRadius} from '../src/lib/memory/foliage.ts';
import {birdsAt,createBird} from '../src/lib/memory/birds.ts';

test('the bracketed L-system produces a reproducible bounded 3D canopy',()=>{
  const word=expandPlant();let depth=0;
  for(const symbol of word){if(symbol==='[')depth++;if(symbol===']')depth--;assert.ok(depth>=0);}
  assert.equal(depth,0);assert.throws(()=>expandPlant(7),/bounded/);
  const first=createCanopy();assert.deepEqual(first,createCanopy());assert.notDeepEqual(first.vertices,createCanopy('other-memory').vertices);
  assert.ok(first.leaves>900&&first.leaves<2000);assert.equal(first.plants,7);
  assert.ok(first.vertices.byteLength<2*1024*1024);assert.equal(first.vertices.length%21,0);
  const heights=[];
  for(let i=0;i<first.vertices.length;i+=7){
    assert.ok([...first.vertices.subarray(i,i+7)].every(Number.isFinite));
    const y=first.vertices[i+1];assert.ok(y>.02&&y<FIELD.canopyTop);heights.push(y);
    assert.ok(first.vertices[i+3]>=0&&first.vertices[i+3]<=1);
  }
  assert.ok(Math.max(...heights)-Math.min(...heights)>1,'casters occupy different distances above the receiver');
});

test('grass instances have anchored, seeded positions and mobile bounds',()=>{
  const instances=createGrass(6500);assert.deepEqual(instances,createGrass(6500));assert.equal(instances.length,6500*8);
  for(let i=0;i<instances.length;i+=8){
    assert.ok(Math.abs(instances[i])<FIELD.width/2);assert.ok(Math.abs(instances[i+1])<FIELD.height/2);
    assert.ok(instances[i+2]>0&&instances[i+2]<.04);assert.ok(instances[i+4]>0&&instances[i+4]<.002);
  }
});

test('parallel sunlight penumbra grows with separation and source angular size',()=>{
  assert.equal(penumbraRadius(0,.5,0),0);assert.equal(penumbraRadius(.5,.5,.03),0);
  assert.equal(penumbraRadius(0,1,.03),2*penumbraRadius(0,.5,.03));
  assert.equal(penumbraRadius(0,1,.06),2*penumbraRadius(0,1,.03));
  assert.equal(penumbraRadius(0,1,.03),penumbraRadius(1,2,.03),'translation does not alter shadow softness');
});

test('bird passes stay sparse, deterministic and bounded above the grass',()=>{
  assert.deepEqual(birdsAt(0),[]);assert.deepEqual(birdsAt(5.9),[]);assert.deepEqual(birdsAt(9.2),birdsAt(9.2));
  assert.ok(birdsAt(9.2).length>0);assert.deepEqual(birdsAt(20),[]);
  let occupied=0;
  for(let time=0;time<360;time+=.1) {
    const poses=birdsAt(time);assert.ok(poses.length<=2);if(poses.length)occupied++;
    for(const pose of poses){assert.ok(Object.values(pose).every(Number.isFinite));assert.ok(pose.y>.9&&pose.y+.23<FIELD.canopyTop);}
  }
  assert.ok(occupied<900,'most of each minute is quiet');
  assert.notDeepEqual(birdsAt(8.5),birdsAt(9.5),'a passing bird travels and changes its wing pose');
  const mesh=createBird();assert.equal(mesh.length%12,0);assert.ok(mesh.length<500);assert.ok([...mesh].every(Number.isFinite));
});
