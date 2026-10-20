// Re-extract the supplied branch construction without modifying its source.
// The committed scaffold.js is self-contained; this authoring script is optional.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const source = await readFile(new URL('../../Autumn Canopy.html', import.meta.url), 'utf8');
const digest = createHash('sha256').update(source).digest('hex');
if (digest !== '57cfea99e1fc2699ac35c1efa045573d60d986dc5072626f0ec02dcb64f6000c') throw new Error('Supplied source changed; review before re-extraction.');
let helpers = source.slice(source.indexOf('function mulberry32'), source.indexOf('/* ---------- wind ---------- */'));
helpers = helpers.replace('var rnd = mulberry32(20261019);', 'var rnd = mulberry32(seed >>> 0);');
helpers = helpers.replace('var b = {\n', 'var b = {\n    id: allBranches.length,\n');
// CRLF source is supported without changing the source file's bytes.
helpers = helpers.replace('var b = {\r\n', 'var b = {\r\n    id: allBranches.length,\r\n');
const start = source.indexOf('/* ---------- tree construction ---------- */');
const end = source.indexOf('/* falling leaves */', start);
const tree = source.slice(start, end);
const output = `/* Derived branch geometry from Himu's supplied Autumn Canopy.html.\n * Source SHA-256 ${digest}. Authored large paths retained; seeded fine twigs.\n * Materials, scheduling, seasonal rules and renderer live in separate files. */\n(function(root){'use strict';\nfunction create(seed){\nvar W=900,H=1200;\n${helpers}\n${tree}\nbuildRed();buildGold();\nreturn {groups:groups,branches:allBranches,width:W,height:H};\n}\nroot.SeasonalScaffold=Object.freeze({create:create});\n})(globalThis);\n`;
await writeFile(new URL('scaffold.js', import.meta.url), output);
console.log('Wrote isolated scaffold.js from the unchanged supplied source.');
