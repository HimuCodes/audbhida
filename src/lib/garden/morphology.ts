import {stream} from '../signal/prng.ts';
import {LIMITS,type SceneRecipe} from './recipe.ts';
import {add,mul,unit,type Vec3} from './math.ts';
export type Archetype = 'sprig'|'blade'|'flower';
export interface StemNode {plant:number;parent:number|null;rest:Vec3;radius:number;born:number;}
export interface Leaf {node:number;angle:number;length:number;width:number;tilt:number;born:number;blade:boolean;}
export interface Flower {node:number;born:number;angle:number;}
export interface Plant {id:number;kind:Archetype;root:Vec3;tips:number[];nodes:number;visitor:boolean;}
export interface PlantGraph {nodes:StemNode[];leaves:Leaf[];flowers:Flower[];plants:Plant[];revision:number;}

/** A small spatial hash bounds neighbour queries independently of session age. */
export class Neighbours {
  private cells=new Map<string,number[]>();
  private key(p:Vec3){return `${Math.floor(p[0]/.18)},${Math.floor(p[1]/.18)},${Math.floor(p[2]/.18)}`;}
  insert(p:Vec3,index:number){const key=this.key(p),cell=this.cells.get(key)??[];cell.push(index);this.cells.set(key,cell);}
  near(p:Vec3){const [x,y,z]=this.key(p).split(',').map(Number),result:number[]=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++)result.push(...this.cells.get(`${x+a},${y+b},${z+c}`)??[]);return result;}
}
export function addNode(graph:PlantGraph,index:Neighbours,plant:Plant,parent:number|null,rest:Vec3,radius:number,born:number) {
  if(graph.nodes.length>=LIMITS.nodes)return -1;
  const id=graph.nodes.length;graph.nodes.push({plant:plant.id,parent,rest,radius,born});index.insert(rest,id);plant.nodes++;graph.revision++;return id;
}
export function attachLeaf(graph:PlantGraph,node:number,seed:string,born:number,blade=false) {
  if(graph.leaves.length>=LIMITS.leaves)return;
  const r=stream(seed,'botanical-leaf',node),side=node%2?1:-1;
  graph.leaves.push({node,angle:(side>0?.15:Math.PI+.15)+(r()-.5)*1.2,length:blade?.48+r()*.3:.24+r()*.2,width:blade?.018+r()*.012:.065+r()*.035,tilt:.2+r()*.7,born,blade});
}
export function plant(graph:PlantGraph,index:Neighbours,recipe:SceneRecipe,root:Vec3,kind:Archetype,visitor:boolean,tick:number) {
  if(graph.plants.length>=LIMITS.plants)return false;
  const id=graph.plants.length,r=stream(recipe.seed,'botanical-plant',id),p:Plant={id,kind,root,tips:[],nodes:0,visitor};graph.plants.push(p);
  const base=addNode(graph,index,p,null,[...root],.018,tick),height=visitor?.38:kind==='blade'?.68:1.5+r()*.75;
  const count=visitor?4:kind==='blade'?7:15,lean=(r()-.5)*.7;
  let parent=base;
  for(let i=1;i<=count;i++) {
    const t=i/count,pos=add(root,[lean*t*t+Math.sin(t*3)*.06,height*t,(r()-.5)*.025+t*t*.08]);
    parent=addNode(graph,index,p,parent,pos,.014*(1-t*.8),tick+(visitor?i*3:-100));
    if(i>2&&i%2===0)attachLeaf(graph,parent,recipe.seed,tick+(visitor?i*3:-100),kind==='blade');
    if(!visitor&&kind!=='blade'&&[5,8,11].includes(i)) {
      const side=i%2?1:-1,angle=(r()-.5)*.6;
      let branch=parent;
      for(let j=1;j<=4;j++) {
        branch=addNode(graph,index,p,branch,add(pos,[side*j*.105,Math.sin(j/4*1.4)*.24,j*.025+angle*.1]),.006*(1-j/6),tick-100);
        if(j>1)attachLeaf(graph,branch,recipe.seed,tick-100);
      }
      p.tips.push(branch);
    }
  }
  p.tips.push(parent);
  if(kind==='flower'&&!visitor&&graph.flowers.length<LIMITS.flowers)graph.flowers.push({node:parent,born:tick-100,angle:r()*6.28});
  return true;
}
export function grow(graph:PlantGraph,index:Neighbours,recipe:SceneRecipe,tick:number,ordinal:number,wind:number) {
  const eligible=graph.plants.filter(p=>p.nodes<(p.kind==='blade'?30:74));if(!eligible.length)return;
  const r=stream(recipe.seed,'botanical-growth',ordinal),p=eligible[Math.floor(r()*eligible.length)],tip=p.tips[Math.floor(r()*p.tips.length)],from=graph.nodes[tip];
  const parent=from.parent===null?from:graph.nodes[from.parent],direction=unit([from.rest[0]-parent.rest[0]+(r()-.5)*.18*recipe.environment+wind*.08,.07+r()*.1,from.rest[2]-parent.rest[2]+(r()-.5)*.1]);
  let target=add(from.rest,mul(direction,.085));
  for(const n of index.near(target)){if(n===tip||n===from.parent)continue;const other=graph.nodes[n].rest,d=Math.hypot(target[0]-other[0],target[1]-other[1],target[2]-other[2]);if(d<.1)target=add(target,mul(unit([target[0]-other[0],.04,target[2]-other[2]]),(.1-d)*.25));}
  if(target[1]>3||Math.abs(target[0])>1.45||Math.abs(target[2])>1.4)return;
  const next=addNode(graph,index,p,tip,target,Math.max(.0025,from.radius*.96),tick);if(next<0)return;
  p.tips[p.tips.indexOf(tip)]=next;if(p.nodes%2===0)attachLeaf(graph,next,recipe.seed,tick,p.kind==='blade');
  if(p.kind==='flower'&&p.nodes>32&&graph.flowers.length<LIMITS.flowers&&!graph.flowers.some(f=>graph.nodes[f.node].plant===p.id))graph.flowers.push({node:next,born:tick,angle:r()*6.28});
}
