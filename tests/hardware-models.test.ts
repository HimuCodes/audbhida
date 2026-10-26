import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {renderHardware,hardwareModels} from '../packages/hardware-models/models.mjs';

test('imported PCB geometry retains the exact donor Git blobs',()=>{
  const files={
    'cablescope-figure.mjs':'173a3454dd6feb0236d19b004fcb2f005cc45901',
    'privacy-pi-figure.mjs':'d6c287a093d67eaf15db8c0a9255335ba3d77d40',
    'slipper-zero-figure.mjs':'265ce74847eedb0bce0c166ed803fb151b1c8f23',
  };
  for(const [file,sha] of Object.entries(files)){
    const bytes=Buffer.from(readFileSync(new URL(`../packages/hardware-models/${file}`,import.meta.url),'utf8').replaceAll('\r\n','\n').replace(/\n+$/,'\n'));
    assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'),sha,file);
  }
});

test('figure instances resolve every filter locally and have independent identifiers',()=>{
  for(const project of Object.keys(hardwareModels)){
    const a=renderHardware(project,'home-'+project),b=renderHardware(project,'made-'+project);
    const ids=[...a.svg.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(new Set(ids).size,ids.length);
    for(const [,id]of a.svg.matchAll(/url\(#([^)]+)\)/g))assert.ok(ids.includes(id));
    for(const id of ids)assert.ok(!b.svg.includes(`id="${id}"`));
    assert.ok(a.svg.includes('class="cable-fx" opacity="0"'));
    assert.ok(!a.css.includes('.iso-plate'));
    assert.ok(a.css.includes(`[data-hardware-project="${project}"] .cs-svg`));
  }
});

test('lazy SVG assets reproduce the pinned server renderer without stale geometry',()=>{
  for(const project of Object.keys(hardwareModels)){
    const asset=renderHardware(project,'asset-'+project);
    const expected=asset.svg.replace(/(<svg\b[^>]*>)/,'$1<style>'+asset.css+'</style>');
    const actual=readFileSync(new URL(`../public/models/${project}.svg`,import.meta.url),'utf8').replaceAll('\r\n','\n');
    assert.equal(actual,expected,project);
  }
});
