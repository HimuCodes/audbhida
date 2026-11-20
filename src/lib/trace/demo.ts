/* Original Trace synthetic signals, MIT. See /trace-assets/LICENSE.txt. */
import type {AudioView,FeatureFrame} from './types.ts';
const TAU=Math.PI*2;
const zero:FeatureFrame={rms:0,peak:0,low:0,mid:0,high:0,flux:0,correlation:0,spectrum:Array(64).fill(0),waveL:Array(64).fill(0),waveR:Array(64).fill(0)};
const demoOnsets=Array.from({length:500},(_,i)=>i*60/112);
export function demoAudioView():AudioView {
  const waveformAt=(endTime:number,duration:number,points:number)=>{
    const left:number[]=[],right:number[]=[];
    for(let i=0;i<points;i++){const t=endTime-duration+i/Math.max(1,points-1)*duration,pulse=Math.exp(-((t*112/60)%1)*7),amplitude=t<0?0:(.3+pulse*.45);left.push((Math.sin(t*TAU*110)*.55+Math.sin(t*TAU*263)*.18)*amplitude);right.push((Math.sin(t*TAU*110+.4)*.55+Math.sin(t*TAU*197)*.18)*amplitude);}
    return {left,right};
  };
  return {demo:true,duration:240,bpm:112,beatOffset:0,onsets:demoOnsets,waveformAt,at(t){
    if(t<0)return zero;
    const beat=t*112/60, pulse=Math.exp(-(beat%1)*7),low=.16+.48*pulse,mid=.23+.15*Math.sin(t*.73),high=.1+.14*(1+Math.sin(t*1.41));
    const waveL=Array.from({length:128},(_,i)=>{const x=i/127;return (Math.sin(x*Math.PI*12+t*3)*.55+Math.sin(x*Math.PI*29-t*2)*.18)*(.3+pulse*.45)*(Math.sin(x*Math.PI)**.45);});
    const waveR=Array.from({length:128},(_,i)=>{const x=i/127;return (Math.sin(x*Math.PI*12+t*3+.4)*.55+Math.sin(x*Math.PI*21+t)*.18)*(.3+pulse*.45)*(Math.sin(x*Math.PI)**.45);});
    return {rms:.22+pulse*.12,peak:.46+pulse*.3,low,mid,high,flux:pulse,correlation:.8,spectrum:Array.from({length:64},(_,i)=>Math.max(0,(.15+.44*Math.sin(i*.19+t*.6)**2)*Math.exp(-i/45)*(i<12?.5+pulse:1))),waveL,waveR};
  }};
}
