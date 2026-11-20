export const PRESETS = ['trace','phase','memory'] as const;
export type Preset = typeof PRESETS[number];
export interface Settings {
 preset:Preset;orientation:'portrait'|'landscape';title:string;artist:string;
 background:string;ink:string;accent:string;trackText:boolean;technical:boolean;
 sensitivity:number;bpm:number|null;composition:'classic'|'expanded'|'intimate';typography:'editorial'|'technical';
}
export interface FeatureFrame {rms:number;peak:number;low:number;mid:number;high:number;flux:number;correlation:number;spectrum:number[];waveL:number[];waveR:number[];}
export interface AudioView {at:(time:number)=>FeatureFrame;waveformAt?:(endTime:number,duration:number,points:number)=>{left:number[];right:number[]};onsets:number[];bpm:number|null;beatOffset:number;duration:number;demo:boolean;}
export interface RenderInput {time:number;width:number;height:number;settings:Settings;audio:AudioView;}
export function demoSettings(preset:Preset,orientation:Settings['orientation'],background='#FBFBFB'):Settings {
 return {preset,orientation,title:preset[0].toUpperCase()+preset.slice(1),artist:'synthetic demo signal',
 background,ink:'#171714',accent:'#315BD6',trackText:true,technical:false,
 sensitivity:1,bpm:null,composition:'classic',typography:'editorial'};
}
