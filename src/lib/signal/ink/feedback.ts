import type { SignalEvent } from '../generator.ts';
export interface FeedbackMark { x:number; y:number; at:number; visitor:boolean; }
/** Presentation-only associations; musical randomness and topology are untouched. */
export function createFeedback() {
  const associations=new Map<string,{x:number;y:number}>();
  let marks:FeedbackMark[]=[];
  return {
    accept(event:SignalEvent, at:number, node:{x:number;y:number}, compact=false){
      if(event.gesture==='end'||(!event.intent&&event.layer!=='pulse'))return;
      const key=`${event.motif??'visitor'}:${event.step%16}:${event.midi}`;
      let point=event.anchor??associations.get(key);
      if(!point){point={x:node.x,y:node.y};associations.set(key,point);if(associations.size>128)associations.delete(associations.keys().next().value!);}
      marks=marks.filter(mark=>at-mark.at<.35);
      marks.push({...point,at,visitor:!!event.intent||!!event.plant});
      marks=marks.slice(-(compact?4:8));
    },
    visible(at:number,reduced=false){return marks.filter(mark=>reduced?mark.at===marks.at(-1)?.at:at>=mark.at&&at-mark.at<.35);},
    inspect(){return {associations:[...associations],marks:marks.map(mark=>({...mark}))};},
    clearMarks(){marks=[];},
    clear(){associations.clear();marks=[];}
  };
}
