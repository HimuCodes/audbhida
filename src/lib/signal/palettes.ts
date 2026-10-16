import {hash} from './prng.ts';
const families=[
  {name:'mint-rose',base:'#f7f8f5',ink:'#252922',signal:'#658f84',rose:'#b67e8c',mint:'#d2e3d8',amber:'#b5ae88'},
  {name:'moss-cobalt',base:'#f7f8f4',ink:'#222a25',signal:'#446ab3',rose:'#70834e',mint:'#d1ddbd',amber:'#b8a76c'},
  {name:'blue-lavender',base:'#f5f7fa',ink:'#262c37',signal:'#7199b8',rose:'#a38aae',mint:'#d9e8ed',amber:'#b8b0c3'},
  {name:'chlorophyll-pink',base:'#f8f7f4',ink:'#292e26',signal:'#748a57',rose:'#bd8392',mint:'#d6dfc9',amber:'#b4ac88'},
] as const;
export const paletteFor=(seed:string)=>families[hash(`${seed}:palette`)%families.length];
