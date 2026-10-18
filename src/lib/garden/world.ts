import {stream} from '../signal/prng.ts';
import {EnvironmentField} from './fields.ts';
import {Neighbours,plant,grow,type PlantGraph,type Archetype} from './morphology.ts';
import {LIMITS,type SceneRecipe} from './recipe.ts';
import type {Vec3} from './math.ts';
export interface WorldEvent {id:string;tick:number;kind:'plant'|'breeze'|'growth';position:Vec3;energy:number;provenance:'visitor'|'growth';}
export interface GardenSnapshot extends PlantGraph {recipe:SceneRecipe;tick:number;events:number;history:WorldEvent[];queue:WorldEvent[];}
export class GardenWorld {
  readonly state:GardenSnapshot;
  readonly field:EnvironmentField;
  private index=new Neighbours();
  private sequence=0;
  private nextGrowth=75;
  constructor(recipe:SceneRecipe) {
    this.state={recipe:{...recipe},tick:0,events:0,history:[],queue:[],plants:[],nodes:[],leaves:[],flowers:[],revision:0};
    this.field=new EnvironmentField(recipe.seed);
    const r=stream(recipe.seed,'botanical-placement'),kinds:Archetype[]=['sprig','blade','sprig','flower','blade'];
    for(let i=0;i<5;i++)plant(this.state,this.index,recipe,[(i-2)*.33+(r()-.5)*.12,0,(r()-.5)*.65],kinds[i],false,-100);
    this.field.step(0,recipe.environment);
  }
  enqueue(kind:'plant'|'breeze',position:Vec3,energy=.7) {
    if(this.state.queue.length>=32)return false;
    this.state.queue.push({id:`visitor:${this.sequence++}`,kind,position:[...position],energy,tick:this.state.tick+1,provenance:'visitor'});return true;
  }
  private commit(event:WorldEvent) {
    const s=this.state;
    if(event.kind==='plant') {
      const p=event.position;
      if(s.plants.filter(p=>p.visitor).length>=LIMITS.visitors||Math.abs(p[0])>1.35||Math.abs(p[2])>1.1||s.plants.some(q=>Math.hypot(q.root[0]-p[0],q.root[2]-p[2])<.23))return false;
      if(!plant(s,this.index,s.recipe,[p[0],0,p[2]],(['sprig','blade','flower'] as Archetype[])[s.plants.length%3],true,s.tick))return false;
    } else if(event.kind==='breeze')this.field.disturb(event.position,event.energy,s.tick);
    else grow(s,this.index,s.recipe,s.tick,s.events,this.field.sample(event.position)[0]);
    s.events++;s.history.push(event);if(s.history.length>LIMITS.events)s.history.shift();return true;
  }
  step() {
    const s=this.state;s.tick++;
    this.field.step(s.tick,s.recipe.environment);
    const due=s.queue.filter(event=>event.tick<=s.tick);s.queue=s.queue.filter(event=>event.tick>s.tick);for(const event of due)this.commit(event);
    if(s.tick>=this.nextGrowth){this.commit({id:`growth:${s.tick}`,tick:s.tick,kind:'growth',position:[0,1,0],energy:.4,provenance:'growth'});this.nextGrowth=s.tick+Math.round(150-s.recipe.growth*120);}
  }
  /** Reduced motion/fallback commits one input, then exposes settled geometry. */
  flushInput(){const prior=this.state.plants.length;this.step();return this.state.plants.length>prior;}
}
