import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publicSeed,freshSeed} from '../src/lib/signal/public-seed.ts';
test('explicit public seeds remain reproducible; missing/invalid values request fresh seeds',()=>{
  let calls=0;const fresh=()=>['8C31','F00D','006A'][calls++];
  assert.equal(publicSeed('73F2',fresh),'73F2');assert.equal(publicSeed('a19c',fresh),'A19C');assert.equal(calls,0);
  assert.equal(publicSeed(null,fresh),'8C31');assert.equal(publicSeed('nope',fresh),'F00D');assert.equal(publicSeed('12345',fresh),'006A');assert.equal(calls,3);
});
test('browser cryptographic seed source returns four uppercase hex characters',()=>{for(let i=0;i<20;i++)assert.match(freshSeed(),/^[0-9A-F]{4}$/);});
