import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
// Offline renders outlive a normal HMR cycle. Keep this test page stable.
const server=spawn(process.execPath,['--input-type=module','-e',"import {dev} from 'astro'; await dev({server:{host:'127.0.0.1',port:4336},vite:{server:{hmr:false}},devToolbar:{enabled:false}});"],{stdio:'ignore',env:{...process.env,ASTRO_TELEMETRY_DISABLED:'1'}});
let browser;
await mkdir('.verification',{recursive:true});
try{
  for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:4336')).ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,250));}
  browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});
  const page=await browser.newPage({viewport:{width:1100,height:1200}});
  await page.goto('http://127.0.0.1:4336/about/');
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const result=await page.evaluate(async()=>{
    const {SignalAudioRenderer}=await import('/src/lib/signal/audio.ts');
    const {sampleCatalog}=await import('/src/lib/signal/samples.ts');
    const {generatePhrase}=await import('/src/lib/signal/generator.ts');
    const {initialState}=await import('/src/lib/signal/store.ts');
    const decoder=new OfflineAudioContext(2,1,44100);
    const bank=await Promise.all(sampleCatalog.map(async sample=>({sample,buffer:await decoder.decodeAudioData(await(await fetch(sample.file)).arrayBuffer())})));
    const metrics=(buffer,from=0,to=buffer.duration)=>{
      const left=buffer.getChannelData(0),right=buffer.getChannelData(1);let peak=0,energy=0,finite=true,stereo=false;
      const start=Math.floor(from*buffer.sampleRate),end=Math.min(left.length,Math.floor(to*buffer.sampleRate));
      for(let i=start;i<end;i++){peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));energy+=(left[i]**2+right[i]**2)/2;finite&&=Number.isFinite(left[i])&&Number.isFinite(right[i]);stereo||=Math.abs(left[i]-right[i])>.0001;}
      return{peak,rms:Math.sqrt(energy/Math.max(1,end-start)),finite,stereo};
    };
    const wav=buffer=>{
      const bytes=new Uint8Array(44+buffer.length*4),view=new DataView(bytes.buffer),text=(at,s)=>[...s].forEach((c,i)=>view.setUint8(at+i,c.charCodeAt(0)));
      text(0,'RIFF');view.setUint32(4,bytes.length-8,true);text(8,'WAVE');text(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,2,true);view.setUint32(24,44100,true);view.setUint32(28,176400,true);view.setUint16(32,4,true);view.setUint16(34,16,true);text(36,'data');view.setUint32(40,bytes.length-44,true);
      for(let c=0;c<2;c++){const data=buffer.getChannelData(c);for(let i=0;i<data.length;i++)view.setInt16(44+(i*2+c)*2,Math.max(-1,Math.min(1,data[i]))*32767,true);}
      let binary='';for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));return btoa(binary);
    };
    const previews=[];
    for(const seed of ['73F2','A19C','0B77']){
      const state=initialState(seed),ctx=new OfflineAudioContext(2,44100*48,44100),renderer=new SignalAudioRenderer(ctx);
      bank.forEach(({sample,buffer})=>renderer.setSample(sample.id,buffer));renderer.setTempo(state.bpm);renderer.unmute();
      let events=0;const score=[];
      for(let phrase=0;phrase<5;phrase++)for(const event of generatePhrase(state,Math.floor(phrase/3),phrase)){
        const at=.12+(phrase*64+event.step)*60/state.bpm/4+(event.microtiming??0);
        if(at<46){renderer.schedule(event,at);score.push({event,at});events++;}
      }
      const buffer=await ctx.startRendering();
      const stems={};
      for(const role of ['recordings','pulse']){
        const stemContext=new OfflineAudioContext(2,44100*48,44100),stem=new SignalAudioRenderer(stemContext);
        bank.forEach(({sample,buffer})=>stem.setSample(sample.id,buffer));stem.setTempo(state.bpm);stem.unmute();
        for(const {event,at} of score)if(role==='pulse'?event.layer==='pulse':event.sampleRole==='bed'||event.sampleRole==='melody')stem.schedule(event,at);
        const rendered=await stemContext.startRendering();let audible=0,total=0;
        for(let from=2;from<44;from+=.5){total++;if(metrics(rendered,from,from+.5).rms>.003)audible++;}
        stems[role]={...metrics(rendered,2,44),coverage:audible/total};
      }
      previews.push({seed,events,...metrics(buffer),stems,wav:wav(buffer)});
    }
    const ctx=new OfflineAudioContext(2,44100*12,44100),renderer=new SignalAudioRenderer(ctx),melody=bank.find(({sample})=>sample.id==='melody-06');
    renderer.setSample(melody.sample.id,melody.buffer);renderer.unmute();
    renderer.schedule({id:'full-source',step:0,layer:'grain',midi:62,velocity:.4,duration:.05,pan:.3,entropy:.3,bend:0,offsets:[],sampleId:'melody-06',sampleRate:1},.1);
    const full=await ctx.startRendering();
    return{decoded:bank.map(({sample,buffer})=>({id:sample.id,seconds:buffer.duration,expected:sample.seconds,channels:buffer.numberOfChannels})),fullSourceTail:metrics(full,4,6),previews};
  });
  assert.equal(result.decoded.length,10);
  for(const sample of result.decoded){assert.ok(Math.abs(sample.seconds-sample.expected)<.08,`full duration ${sample.id}`);assert.equal(sample.channels,2);}
  assert.ok(result.fullSourceTail.rms>.0001,'sample keeps playing beyond a short event gate');
  assert.ok(result.fullSourceTail.finite&&result.fullSourceTail.peak<.95,'sustained playback stays finite and within the peak limit');
  for(const preview of result.previews){
    assert.ok(preview.finite&&preview.stereo&&preview.peak>.01&&preview.peak<.95&&preview.rms>.002);
    await writeFile(`.verification/preview-${preview.seed}.wav`,Buffer.from(preview.wav,'base64'));delete preview.wav;
  }
  await writeFile('.verification/audio.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result.previews,null,2));
  for(const preview of result.previews){
    for(const [role,stem]of Object.entries(preview.stems)){
      assert.ok(stem.finite&&stem.peak<.95,`${preview.seed}/${role}: stem rendering stays finite and within the peak limit`);
      assert.ok(stem.rms>.00001,`${preview.seed}/${role}: expected stem is not silent`);
    }
  }
  const sheets=await page.evaluate(async()=>{
    const {createGarden,feedGarden}=await import('/src/lib/signal/garden.ts');
    const {generatePhrase}=await import('/src/lib/signal/generator.ts');
    const {initialState}=await import('/src/lib/signal/store.ts');
    const {gardenSVG}=await import('/src/lib/signal/visual.ts');
    return['73F2','A19C','0B77','FFFF'].flatMap(seed=>[.08,.8].map(entropy=>{
      const state={...initialState(seed),entropy},garden=createGarden(seed);
      for(let phrase=0;phrase<6;phrase++)for(const event of generatePhrase(state,phrase,phrase))feedGarden(garden,event,(phrase*64+event.step)*60/state.bpm/4,state);
      return`<figure><figcaption>${seed} / entropy ${entropy} / ${garden.nodes.length-1} segments</figcaption>${gardenSVG(garden)}</figure>`;
    })).join('');
  });
  await page.setContent(`<html><style>body{background:#f2f0e9;color:#171714;font:13px monospace;margin:30px;display:grid;grid-template-columns:1fr 1fr;gap:24px}figure{margin:0}svg{width:100%;height:240px}figcaption{border-bottom:1px solid #17171422;padding:8px}</style><body>${sheets}</body></html>`);
  await page.screenshot({path:'.verification/garden-seeds.png',fullPage:true});
  assert.deepEqual(errors,[]);
  await writeFile('.verification/audio.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
}finally{await browser?.close();server.kill();}
