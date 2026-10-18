import {LIMITS} from './recipe.ts';
import type {GardenWorld} from './world.ts';
import type {Vec3} from './math.ts';
export class PlantResponse {
  readonly current=new Float32Array(LIMITS.nodes*3);
  readonly previous=new Float32Array(LIMITS.nodes*3);
  private velocity=new Float32Array(LIMITS.nodes*3);
  private count=0;
  step(world:GardenWorld,settled=false) {
    const nodes=world.state.nodes;
    for(let i=this.count;i<nodes.length;i++){this.current.set(nodes[i].rest,i*3);this.previous.set(nodes[i].rest,i*3);}this.count=nodes.length;
    this.previous.set(this.current);
    for(let i=0;i<nodes.length;i++) {
      const node=nodes[i],wind=world.field.sample(node.rest),stiffness=world.state.plants[node.plant].kind==='blade'?.8:.38;
      for(let c=0;c<3;c++) {
        const offset=i*3+c,parent=node.parent===null?0:this.current[node.parent*3+c]-nodes[node.parent].rest[c];
        const force=c===0?wind[0]:c===2?wind[1]:0,target=node.rest[c]+parent*.88+(node.parent===null?0:force*.012*stiffness*(1+node.rest[1]));
        if(settled){this.current[offset]=node.rest[c];this.previous[offset]=node.rest[c];this.velocity[offset]=0;}
        else {this.velocity[offset]=(this.velocity[offset]+(target-this.current[offset])*.14)*.73;this.current[offset]+=this.velocity[offset];}
      }
    }
  }
  at(index:number,alpha=1):Vec3 {const i=index*3;return [0,1,2].map(c=>this.previous[i+c]+(this.current[i+c]-this.previous[i+c])*alpha) as Vec3;}
}
