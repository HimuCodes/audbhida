import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
test('committed waveforms describe the seven real local sources, not generated equalizer bars',()=>{
  const data=JSON.parse(readFileSync('src/data/waveforms.json','utf8'));
  assert.equal(data.length,7);
  for(const item of data){assert.equal(createHash('sha256').update(readFileSync(`public${item.file}`)).digest('hex'),item.sha256);assert.ok(item.seconds>6);assert.equal(item.peaks.length,64);assert.ok(item.peaks.every((x:number)=>Number.isFinite(x)&&x>=0&&x<=1));assert.equal(Math.max(...item.peaks),1);assert.ok(new Set(item.peaks).size>20);}
});
