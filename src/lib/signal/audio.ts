import { random } from './prng.ts';
import type { SignalEvent } from './generator.ts';
// All site sound passes through one context and one bus. Created only after consent.
class AudioEngine {
  context?: AudioContext;
  private master?: GainNode;
  private noise?: AudioBuffer;
  private grain?: AudioBuffer;
  private nodes = new Map<AudioScheduledSourceNode, {gain:GainNode; end:number; cleanup:()=>void}>();
  async enable() {
    if(!this.context) {
      this.context=new AudioContext();
      this.master=this.context.createGain();this.master.gain.value=0;
      const compressor=this.context.createDynamicsCompressor();compressor.threshold.value=-18;compressor.ratio.value=3;
      this.master.connect(compressor);compressor.connect(this.context.destination);
      this.noise=this.context.createBuffer(1,this.context.sampleRate*2,this.context.sampleRate);
      const data=this.noise.getChannelData(0),r=random('himu:air');let last=0;
      for(let i=0;i<data.length;i++){last=.92*last+.08*(r()*2-1);data[i]=last;}
    }
    await this.context.resume();
    this.master!.gain.cancelScheduledValues(this.context.currentTime);
    this.master!.gain.setTargetAtTime(.6,this.context.currentTime,.04);
  }
  mute() {
    if(!this.context)return;
    this.master!.gain.cancelScheduledValues(this.context.currentTime);
    this.master!.gain.setTargetAtTime(0,this.context.currentTime,.015);
    this.cancel();
  }
  cancel(layer?:string) {
    // Silence every queued/active voice, including long pad tails, before reset or unmute.
    for(const [node,voice] of this.nodes){
      if(layer && node !== undefined && nodeChannel.get(node)!==layer)continue;
      try { node.stop(this.context!.currentTime+.025);voice.gain.gain.cancelScheduledValues(this.context!.currentTime);voice.gain.gain.setTargetAtTime(.0001,this.context!.currentTime,.008); } catch { /* Already ended. */ }
    }
  }
  async loadGrain(file:File) {
    if(!this.context)await this.enable();
    this.grain=await this.context!.decodeAudioData(await file.arrayBuffer());
  }
  get hasGrain(){return Boolean(this.grain);}
  schedule(event:SignalEvent,time:number) {
    const ctx=this.context;if(!ctx||!this.master)return;
    if(event.layer==='grain'&&!this.grain)return;
    const at=Math.max(time,ctx.currentTime+.003);
    const duration=event.duration;
    const notes=event.layer==='body'?[event.midi,event.midi+7,event.midi+14]:[event.midi];
    notes.forEach((note,index)=>{
      const gain=ctx.createGain(),pan=ctx.createStereoPanner(),filter=ctx.createBiquadFilter();
      pan.pan.value=event.pan;filter.type=event.layer==='air'?'highpass':'lowpass';filter.frequency.value=event.layer==='body'?1100:event.layer==='air'?2400:3800;
      const source=event.layer==='air'||event.layer==='grain'?ctx.createBufferSource():ctx.createOscillator();
      if(source instanceof OscillatorNode){source.type='sine';source.frequency.value=440*2**((note-69)/12);source.detune.value=index*2;}
      else {source.buffer=event.layer==='grain'?this.grain!:this.noise!;source.loop=event.layer==='air';}
      const peak=event.velocity*(event.layer==='body'?.055:event.layer==='air'?.1:.11);
      gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),at+(event.layer==='body'?.5:.018));gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
      source.connect(filter);filter.connect(gain);gain.connect(pan);pan.connect(this.master!);
      const cleanup=()=>{source.disconnect();filter.disconnect();gain.disconnect();pan.disconnect();this.nodes.delete(source);};
      this.nodes.set(source,{gain,end:at+duration,cleanup});nodeChannel.set(source,event.layer);source.onended=cleanup;
      if(source instanceof AudioBufferSourceNode&&event.layer==='grain'){const offset=Math.max(0,(this.grain!.duration-.4)*(event.bend+.5));source.start(at,offset,.35);}
      else source.start(at);
      source.stop(at+duration+.02);
    });
  }
}
const nodeChannel=new WeakMap<AudioScheduledSourceNode,string>();
export const audio=new AudioEngine();
