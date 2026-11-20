import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderProjectFigure,figureIds} from './src/render.mjs';
import {nativeFigureStyles} from './styles.mjs';
test('Server figures have native headings, no nested document and unique instance IDs',()=>{
  for(const id of figureIds){
    const first=renderProjectFigure(id,{instance:'first'}),second=renderProjectFigure(id,{instance:'second'});
    assert.match(first,/<h2>/);assert.doesNotMatch(first,/<(?:html|body|main|script)[\s>]/);assert.match(first,/data-play[^>]*disabled/);
    const ids=[...first.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);for(const value of ids)assert.ok(value.startsWith('first-'));assert.doesNotMatch(second,/id="first-/);
    assert.equal((first.match(/data-anatomy=/g)||[]).length,1);assert.match(first,/<dialog/);
  }
});
test('Native styles stay root-scoped and use container-aware site typography',async()=>{
  for(const id of figureIds){const css=await nativeFigureStyles(id);assert.doesNotMatch(css,/(?:^|})\s*(?:body|html|\*)\s*\{/);assert.match(css,/@container project-figure \(max-width:719px\)/);assert.match(css,/var\(--font-sans\)/);assert.match(css,/var\(--signal\)/);}
});
