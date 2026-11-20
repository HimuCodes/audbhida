import {test} from 'node:test';
import assert from 'node:assert/strict';
import {primaryProjectOrder,comparePrimaryProjects} from '../src/lib/project-order.ts';
test('unknown projects follow the curated catalog with a deterministic fallback',()=>{
 const ids=['future-z','auralis','future-a','privacy-pi','cablescope'].map(id=>({id}));
 assert.deepEqual(ids.sort(comparePrimaryProjects).map(p=>p.id),['cablescope','privacy-pi','auralis','future-a','future-z']);
 assert.deepEqual(primaryProjectOrder,['cablescope','nirvanagni','lorapwn','ginti','slipper-zero','privacy-pi']);
});
