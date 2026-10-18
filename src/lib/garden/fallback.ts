import {project,view} from './math.ts';
import {leafPoint} from './geometry.ts';
import {palettes,type SceneRecipe} from './recipe.ts';
import {GardenWorld,type GardenSnapshot} from './world.ts';
export function gardenSVG(state:GardenSnapshot,width=1000,height=700) {
  const p=palettes[state.recipe.direction],at=(point:Parameters<typeof project>[0])=>{const q=project(point,width,height,state.recipe.direction);return `${q.x.toFixed(2)},${q.y.toFixed(2)}`;},scale=height/(view(width,height,state.recipe.direction).halfHeight*2);
  const stems=state.nodes.flatMap(node=>node.parent===null?[]:[`<path d="M${at(state.nodes[node.parent].rest)}L${at(node.rest)}" stroke="${p.stem}" stroke-width="${Math.max(.5,node.radius*scale*2).toFixed(2)}" fill="none"/>`]);
  const leaves=state.leaves.map(leaf=>{
    const points=[...Array.from({length:9},(_,i)=>leafPoint(state,leaf,i/8,-1)),...Array.from({length:9},(_,i)=>leafPoint(state,leaf,1-i/8,1))];
    return `<path d="M${points.map(at).join('L')}Z" fill="${p.leaf}"/><path d="M${Array.from({length:9},(_,i)=>at(leafPoint(state,leaf,i/8,0))).join('L')}" fill="none" stroke="${p.light}" stroke-width=".65"/>`;
  });
  const flowers=state.flowers.map(flower=>{const center=project(state.nodes[flower.node].rest,width,height,state.recipe.direction);return `<g fill="${p.petal}">${Array.from({length:5},(_,i)=>`<ellipse cx="${center.x}" cy="${center.y-scale*.06}" rx="${scale*.035}" ry="${scale*.065}" transform="rotate(${i*72} ${center.x} ${center.y})"/>`).join('')}<circle cx="${center.x}" cy="${center.y}" r="${scale*.018}" fill="${p.stem}"/></g>`;});
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Audbhida, seed ${state.recipe.seed}: ${state.plants.length} plants, ${state.nodes.length} connected stem nodes, ${state.leaves.length} leaves"><rect width="${width}" height="${height}" fill="${p.sky}"/>${stems.join('')}${leaves.join('')}${flowers.join('')}</svg>`;
}
export const canonicalSVG=(recipe:SceneRecipe)=>gardenSVG(new GardenWorld(recipe).state);
