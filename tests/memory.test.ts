import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCanopy,createGrass,CANOPY_STRIDE,FIELD,penumbraRadius} from '../src/lib/memory/foliage.ts';
import {CAMERA,FORWARD,RIGHT,UP,dot,PLANTS} from '../src/lib/memory/scene.ts';
import {birdsAt,createBird} from '../src/lib/memory/birds.ts';

test('the three parametric plant productions produce a reproducible bounded 3D canopy',()=>{
  const first=createCanopy();assert.deepEqual(first,createCanopy());assert.notDeepEqual(first.vertices,createCanopy('other-memory').vertices);
  assert.ok(first.leaves>500&&first.leaves<2500);assert.equal(first.plants,3);
  assert.ok(first.vertices.byteLength<6*1024*1024);assert.equal(first.vertices.length%(CANOPY_STRIDE*3),0);
  const heights=[];
  const masks=new Set();
  for(let i=0;i<first.vertices.length;i+=CANOPY_STRIDE){
    assert.ok([...first.vertices.subarray(i,i+CANOPY_STRIDE)].every(Number.isFinite));
    const y=first.vertices[i+1];assert.ok(y>-.2&&y<FIELD.canopyTop);heights.push(y);
    assert.ok(first.vertices[i+3]>=0&&first.vertices[i+3]<=1);
    masks.add(first.vertices[i+9]);assert.ok(first.vertices[i+7]>=0&&first.vertices[i+7]<=1);assert.ok(first.vertices[i+8]>=0&&first.vertices[i+8]<=1);
  }
  const bounds=heights.reduce(([low,high],height)=>[Math.min(low,height),Math.max(high,height)],[Infinity,-Infinity]);
  assert.ok(bounds[1]-bounds[0]>1,'casters occupy different distances above the receiver');
  assert.deepEqual(masks,new Set([0,1,2]),'stems and both leaf silhouette types enter the depth pass');
  assert.ok(PLANTS.every(plant=>plant.maxLevel<=3),'branch generations remain bounded');
});

test('the reference camera basis remains orthonormal and looks down at the receiver',()=>{
  for(const axis of [FORWARD,RIGHT,UP])assert.ok(Math.abs(dot(axis,axis)-1)<1e-12);
  assert.ok(Math.abs(dot(FORWARD,RIGHT))<1e-12);assert.ok(Math.abs(dot(FORWARD,UP))<1e-12);assert.ok(Math.abs(dot(RIGHT,UP))<1e-12);
  assert.ok(FORWARD[1]<-.99&&CAMERA.eye[1]>4);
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
