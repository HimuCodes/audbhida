import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFeedback} from '../src/lib/signal/ink/feedback.ts';
import {generatePhrase} from '../src/lib/signal/generator.ts';
import {initialState} from '../src/lib/signal/store.ts';
test('motif feedback revisits a stable position without mutating the score',()=>{
 const feedback=createFeedback(),event=generatePhrase(initialState('73F2')).find(e=>e.layer==='pulse')!,before=structuredClone(event);
 feedback.accept(event,0,{x:20,y:30});feedback.accept({...event,step:event.step+16},1,{x:80,y:90});assert.deepEqual(feedback.visible(1)[0],{x:20,y:30,at:1,visitor:false});assert.deepEqual(event,before);
 const other=createFeedback();other.accept(event,0,{x:20,y:30});other.accept({...event,step:event.step+16},1,{x:80,y:90});assert.deepEqual(feedback.inspect(),other.inspect());
});
test('feedback bounds associations, accents and clears on reset',()=>{
 const f=createFeedback(),event=generatePhrase(initialState('73F2')).find(e=>e.layer==='pulse')!;
 for(let i=0;i<150;i++)f.accept({...event,midi:i},0,{x:i,y:20},true);
 assert.equal(f.inspect().associations.length,128);assert.equal(f.visible(0).length,4);assert.equal(f.visible(.36).length,0);f.clear();assert.equal(f.inspect().associations.length,0);assert.equal(f.visible(0).length,0);
});
test('visitor acknowledgement follows its input anchor; reduced motion is discrete',()=>{
 const f=createFeedback(),event=generatePhrase(initialState('73F2')).find(e=>e.layer==='pulse')!;
 f.accept({...event,plant:true,anchor:{x:44,y:55}},0,{x:1,y:2});assert.equal(f.visible(0,true)[0].x,44);assert.equal(f.visible(20,true)[0].x,44);
});
