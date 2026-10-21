import { generatePhrase, type SignalEvent } from './generator.ts';
import type { SignalState } from './store.ts';
export class SignalClock {
  events:SignalEvent[]=[];
  /** Visitor plants. Survive variation bumps; never touch the PRNG stream. */
  plants:SignalEvent[]=[];
  private timer?:ReturnType<typeof setInterval>;
  private startAt=0;
  private nextStep=0;
  private cycle=-1;
  private variation=0;
  private phrase=0;
  private running=false;
  private frozenSteps=0;
  state:SignalState;
  private now:()=>number;
  private dispatch:(event:SignalEvent,at:number,absoluteStep?:number)=>void;
  constructor(state:SignalState,now:()=>number,dispatch:(event:SignalEvent,at:number,absoluteStep?:number)=>void){this.state=state;this.now=now;this.dispatch=dispatch;this.events=generatePhrase(state);}
  private compose(){this.events=[...generatePhrase(this.state,this.variation,this.phrase),...this.plants.filter(event=>this.state.activeLayers[event.layer])].sort((a,b)=>a.step-b.step);}
  addPlant(plant:SignalEvent){if(this.plants.length>=48)return false;this.plants.push(plant);this.compose();return true;}
  clearPlants(){if(!this.plants.length)return;this.plants=[];this.compose();}
  get stepDuration(){return 60/this.state.bpm/4;}
  get step(){return (this.running?Math.max(0,(this.now()-this.startAt)/this.stepDuration):this.frozenSteps)%64;}
  start(){this.stop();this.frozenSteps=0;this.nextStep=0;this.cycle=-1;this.startAt=this.now()+.12;this.running=true;this.tick();this.timer=setInterval(()=>this.tick(),25);}
  stop(){if(this.running)this.frozenSteps=Math.max(0,(this.now()-this.startAt)/this.stepDuration);this.running=false;if(this.timer)clearInterval(this.timer);this.timer=undefined;}
  resume(){if(this.running)return;this.nextStep=Math.ceil(this.frozenSteps);this.startAt=this.now()-this.frozenSteps*this.stepDuration;this.running=true;this.tick();this.timer=setInterval(()=>this.tick(),25);}
  reset(){this.variation=0;this.phrase=0;this.plants=[];this.compose();this.start();}
  get absoluteStep(){return this.running?Math.max(0,(this.now()-this.startAt)/this.stepDuration):this.frozenSteps;}
  /** Scheduled score time, independent of the render cadence or timer lateness. */
  timeAt(at:number){return at-this.startAt;}
  get phraseIndex(){return this.phrase;}
  refresh(){this.compose();}
  /** Enter a running score with whole recordings, also after a delayed decode. */
  joinSamples(ready:(id:string)=>boolean){
    if(!this.running)return;
    const step=this.step,beat=Math.ceil(this.absoluteStep/4)*4;
    for(const role of ['bed','melody'] as const){
      const event=this.events.filter(event=>event.sampleRole===role&&event.step<=step).at(-1);
      if(event?.sampleId&&ready(event.sampleId))this.dispatch({...event,id:`join:${beat}:${event.id}`},Math.max(this.now()+.03,this.startAt+beat*this.stepDuration));
    }
  }
  tick(){
    const now=this.now();
    // Avoid replaying a backlog after the OS sleeps or throttles this tab.
    if(this.startAt+this.nextStep*this.stepDuration<now-.25)this.nextStep=Math.ceil((now-this.startAt)/this.stepDuration);
    while(this.startAt+this.nextStep*this.stepDuration<now+.15){
      const cycle=Math.floor(this.nextStep/64);
      if(cycle!==this.cycle){if(!this.state.held){this.phrase=cycle;if(this.cycle>=0&&this.state.mutation>0&&cycle%Math.max(1,5-this.state.mutation)===0)this.variation++;}this.cycle=cycle;this.refresh();}
      const step=this.nextStep%64,at=this.startAt+this.nextStep*this.stepDuration;
      for(const event of this.events)if(event.step===step)this.dispatch(event,at+(event.microtiming??0),this.nextStep);
      this.nextStep++;
    }
  }
}
