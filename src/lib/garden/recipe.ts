import {normalizeSeed} from '../signal/prng.ts';
export const directions = ['air','rain','shade'] as const;
export type Direction = typeof directions[number];
export interface SceneRecipe {version:1;seed:string;direction:Direction;growth:number;environment:number;}
export const LIMITS = {plants:8,visitors:3,nodes:768,leaves:384,flowers:2,events:128} as const;
export function recipeFrom(search='',seed='73F2'):SceneRecipe {
  const params=new URLSearchParams(search),number=(key:string,fallback:number)=>{const value=params.get(key);return value!==null&&Number.isFinite(Number(value))?Math.max(0,Math.min(1,Number(value))):fallback;};
  return {version:1,seed:normalizeSeed(params.get('seed')??seed),direction:directions.includes(params.get('direction') as Direction)?params.get('direction') as Direction:'air',growth:number('rate',.45),environment:number('environment',.35)};
}
export function recipeSearch(recipe:SceneRecipe) {
  return new URLSearchParams({world:'1',seed:recipe.seed,direction:recipe.direction,rate:String(recipe.growth),environment:String(recipe.environment)}).toString();
}
export const palettes = {
  air:{sky:'#c6dce2',paper:'#f3f0dc',leaf:'#6e9b7c',light:'#c8d4a0',stem:'#526c52',petal:'#d68e83',shade:'#7b98aa'},
  rain:{sky:'#b5ccd0',paper:'#deded0',leaf:'#568879',light:'#abc6a2',stem:'#496c60',petal:'#d6a095',shade:'#6f8798'},
  shade:{sky:'#c7c9da',paper:'#ede5dc',leaf:'#6d928b',light:'#c2c6a3',stem:'#576977',petal:'#b7a2c9',shade:'#898ca9'},
};
