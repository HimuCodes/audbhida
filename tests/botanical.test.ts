import test from 'node:test';
import assert from 'node:assert/strict';
import {GardenWorld} from '../src/lib/garden/world.ts';
import {recipeFrom,recipeSearch,LIMITS,directions} from '../src/lib/garden/recipe.ts';
import {PlantResponse} from '../src/lib/garden/response.ts';
import {createMesh} from '../src/lib/garden/geometry.ts';
import {gardenSVG} from '../src/lib/garden/fallback.ts';
import {project,pick} from '../src/lib/garden/math.ts';

test('botanical recipe roundtrips without reinterpreting musical parameters',()=>{
  const recipe=recipeFrom('?seed=a19c&direction=shade&rate=.7&environment=.2&growth=4&entropy=.9');
  assert.deepEqual(recipeFrom(recipeSearch(recipe)),recipe);assert.equal(recipe.growth,.7);assert.equal(recipe.environment,.2);
  assert.equal(recipeFrom('?growth=4&entropy=.9').growth,.45);assert.equal(recipeFrom('?rate=NaN&direction=x').direction,'air');
});
test('six seeded worlds replay identically independently of rendering and LOD',()=>{
  for(const seed of ['73F2','A19C','0B77','8C31','FFFF','0000']){
    const a=new GardenWorld(recipeFrom('',seed)),b=new GardenWorld(recipeFrom('',seed));
    for(let tick=0;tick<900;tick++){
      if(tick===100){a.enqueue('plant',[-1.1,0,.7]);b.enqueue('plant',[-1.1,0,.7]);}
      if(tick===200){a.enqueue('breeze',[.2,0,.4]);b.enqueue('breeze',[.2,0,.4]);}
      a.step();b.step();if(tick%300===0){createMesh(a.state,false);createMesh(b.state,true);}
    }
    assert.deepEqual(a.state,b.state);
  }
});
test('thirty minutes of growth and input stay bounded, connected and finite',()=>{
  const world=new GardenWorld(recipeFrom('?rate=1')),response=new PlantResponse();
  for(let tick=0;tick<54000;tick++){
    if(tick%4000===0){world.enqueue('plant',[tick/54000*2-1,0,.8]);world.enqueue('breeze',[0,0,0]);}
    world.step();if(tick%30===0)response.step(world);
  }
  const s=world.state;assert.ok(s.nodes.length<=LIMITS.nodes);assert.ok(s.leaves.length<=LIMITS.leaves);assert.ok(s.flowers.length<=2);assert.ok(s.plants.length<=8);assert.ok(s.history.length<=128);assert.ok(world.field.impulses.length<=8);
  s.nodes.forEach((node,i)=>{assert.ok(node.parent===null||node.parent<i);assert.ok(node.rest.every(Number.isFinite));if(node.parent!==null)assert.equal(s.nodes[node.parent].plant,node.plant);});
  assert.ok(response.current.every(Number.isFinite));assert.ok(createMesh(s).triangles<=30000);assert.ok(createMesh(s,true).triangles<=12000);
});
test('environment changes future growth, not committed rest positions; wind moves attached joints',()=>{
  const world=new GardenWorld(recipeFrom()),before=structuredClone(world.state.nodes),response=new PlantResponse();response.step(world,true);
  world.state.recipe.environment=1;world.enqueue('breeze',[0,0,0]);for(let i=0;i<60;i++){world.step();response.step(world);}
  assert.deepEqual(world.state.nodes.slice(0,before.length),before);assert.notDeepEqual(response.current.slice(0,before.length*3),new Float32Array(before.flatMap(n=>n.rest)));
  world.state.nodes.forEach((node,i)=>{if(node.parent===null)assert.deepEqual(response.at(i),node.rest.map(Math.fround));});
});
test('planting enforces spacing and three visitor slots; input-only updates are settled SVGs',()=>{
  const w=new GardenWorld(recipeFrom());for(const x of [-1.1,0,1.1]){w.enqueue('plant',[x,0,1]);assert.ok(w.flushInput());}
  w.enqueue('plant',[0,0,1]);assert.equal(w.flushInput(),false);assert.equal(w.state.plants.filter(p=>p.visitor).length,3);
  const svg=gardenSVG(w.state);assert.ok(svg.includes('8 plants'));assert.ok(!svg.includes('NaN'));
});
test('soil picking is reversible in every direction and viewport',()=>{
  for(const direction of directions)for(const [width,height]of [[1440,1000],[390,844]]){
    const point:[number,number,number]=[.8,0,.7],screen=project(point,width,height,direction),result=pick(screen.x,screen.y,width,height,direction);
    result.forEach((v,i)=>assert.ok(Math.abs(v-point[i])<1e-10));
  }
});
