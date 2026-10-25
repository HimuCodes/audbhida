import { pathToFileURL } from 'node:url';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { WIDE, COMPACT } from '../src/lib/inside-audbhida/machine.ts';
import { PART_CAMERA, transportParts, combParts, combTinePlan, strikerOverComb, linkageParts, leverParts, diaphragmParts, partSvg } from '../src/lib/inside-audbhida/parts.ts';
const home = process.env.ANATOMY_HOME ?? join(process.env.USERPROFILE ?? process.env.HOME, '.agents/skills/anatomy');
const A = await import(pathToFileURL(join(home, 'kit/audit.mjs')));
const orders = {};
for (const [profile, layout] of [['wide', WIDE], ['compact', COMPACT]]) {
  // Chain poses: rest, and the struck extreme (tine swung, striker pressed,
  // follower dipped) with the transport lever thrown. One painter order must
  // satisfy both.
  const poses = [];
  for (const struck of [false, true]) {
    const R = A.recorder(PART_CAMERA, { ground: shape => shape.name === 'host-case' || shape.name === 'host-frontrail' || shape.name === 'lever-detent' });
    const c = layout.case, t = layout.modules.tape, voice = layout.modules.voices[0];
    const tineDy = struck ? 3.8 : 0, followerDy = struck ? 1.5 : 0, strikerDz = struck ? -1.0 : 0;
    // The front rail the lever is bolted to (machine.ts railFront: top face at
    // c.h+36). Modelled flush against the host case rather than overlapping it,
    // so the support chain is real without a sunk host pair: case -> rail ->
    // lever base -> brackets -> arm -> knob/pin. The detent plate stands at
    // base-top height but one unit beside the base with no mount in the kit,
    // so it is grounded here (its two stops chain to it).
    const rail = { name: 'host-frontrail', kind: 'box', x: c.x - 12, y: c.y + c.d, z: 0, w: c.w + 24, d: 18, h: c.h + 36 };
    // The lever throw: the page swings the arm+knob -40° about the pivot pin
    // (lever x, y, railTop+4.2), knob end lifting. The kit records axis-aligned
    // solids only, so the thrown pose moves the arm and knob boxes to their
    // swept-end coordinates: each centre rotated about the pivot in the x/z
    // plane, keeping the x reach of the swing. The z stays as built — the near
    // end stays anchored at the pivot, so the arm keeps its flush seat between
    // the pivot brackets and the pin keeps its seat on the arm top in both
    // poses, and one painter order covers rest and throw.
    const kit = leverParts(c, c.h);
    let leverKit = kit;
    if (struck) {
      const pin = kit.find(p => p.name === 'lever-pivot-pin');
      const swing = 40 * Math.PI / 180; // rotate(-40deg) on the page: the knob end rises
      const sweptX = p => {
        const centreX = p.kind === 'round' ? p.x : p.x + p.w / 2;
        const centreZ = p.z + p.h / 2;
        const rx = (centreX - pin.x) * Math.cos(swing) - (centreZ - pin.z) * Math.sin(swing);
        return pin.x + rx - (p.kind === 'round' ? 0 : p.w / 2);
      };
      leverKit = kit.map(p => p.name === 'lever-arm' || p.name === 'lever-knob' ? { ...p, x: sweptX(p) } : p);
    }
    const parts = [
      { name: 'host-case', kind: 'box', x: c.x, y: c.y, z: 0, w: c.w, d: c.d, h: c.h },
      { name: 'host-cartridge', kind: 'box', x: t.x, y: t.y, z: c.h, w: t.w, d: t.d, h: 6 },
      rail,
        ...transportParts(t, layout.bridge, c.h + 6),
      ...combParts(voice, c.h).map(p => p.name.startsWith('tine-') ? { ...p, y: p.y + tineDy } : p),
      ...strikerOverComb(voice, c.h, combTinePlan(voice, c.h).tines[0].x + 3)
        .map(p => p.motion === 'striker' ? { ...p, z: p.z + strikerDz } : p),
      ...linkageParts(layout.bridge, voice, c.h, c.h + 9.6).map(p => p.name === 'follower-arm' ? { ...p, y: p.y + followerDy } : p),
      ...leverKit,
    ];
    // A tine and its pin are ONE moving item: the pin rides in the tine's item.
    const grouped = new Map();
    for (const p of parts) {
      const shape = p.kind === 'round' ? A.cylinder(p.x, p.y, p.r, p.z, p.h, { name: p.name })
        : A.slab({ x: p.x, y: p.y, w: p.w, d: p.d, r: 0 }, p.z, p.h, { name: p.name });
      R.solid(shape);
      const key = p.name.startsWith('tine-pin-') ? p.name.replace('tine-pin-', 'tine-') : p.name;
      const entry = grouped.get(key) ?? { shapes: [], svg: '' };
      entry.shapes.push(shape);
      entry.svg += partSvg(p);
      grouped.set(key, entry);
    }
    for (const [name, entry] of grouped) R.put({ name, shapes: entry.shapes, svg: entry.svg });
    A.settle(R, PART_CAMERA);
    poses.push(R);
  }
  const overlaps = { ...poses[0].settled.overlaps, pairs: poses.flatMap(r => r.settled.overlaps.pairs) };
  const solved = A.orderKeys(poses[0].items, overlaps);
  for (const [index, R] of poses.entries()) {
    const struck = index === 1;
    R.items.forEach((item, i) => item.key = solved.keys[i]);
    R.settled.solved = solved;
    console.log(profile, struck ? 'struck extreme' : 'rest');
    A.auditOrExit(R, PART_CAMERA, { argv: ['--audit'] });
    orders[profile] = Object.fromEntries(R.items.filter(p => !p.name.startsWith('host-')).map(p => [p.name, p.key]));
  }
  // The diaphragm lives on the bay floor; audited against its own host.
  for (const struck of [false, true]) {
    const R = A.recorder(PART_CAMERA, { ground: shape => shape.name === 'host-bayfloor' });
    const b = layout.modules.bay, floor = layout.case.h - 3, diaDy = struck ? 1.3 : 0;
    const parts = [
      { name: 'host-bayfloor', kind: 'box', x: b.x + 6, y: b.y + 6, z: floor, w: b.w - 12, d: b.d - 12, h: 0 },
      ...diaphragmParts(b, floor).map(p => ({ ...p, y: p.y + diaDy })),
    ];
    for (const p of parts) {
      const shape = p.kind === 'round' ? A.cylinder(p.x, p.y, p.r, p.z, p.h, { name: p.name })
        : A.slab({ x: p.x, y: p.y, w: p.w, d: p.d, r: 0 }, p.z, p.h, { name: p.name });
      R.solid(shape);
      R.put({ name: p.name, shapes: [shape], svg: partSvg(p) });
    }
    A.settle(R, PART_CAMERA);
    console.log(profile, struck ? 'diaphragm struck' : 'diaphragm rest');
    A.auditOrExit(R, PART_CAMERA, { argv: ['--audit'] });
    Object.assign(orders[profile], Object.fromEntries(R.items.filter(p => !p.name.startsWith('host-')).map(p => [p.name, p.key])));
  }
}
if (!process.exitCode && process.argv.includes('--write')) writeFileSync('src/lib/inside-audbhida/mechanical-order.ts',
  '/** Generated by scripts/audit-inside-audbhida-mechanics.mjs; true overlap depth. */\nexport const mechanicalOrder: Record<string, Record<string, number>> = ' + JSON.stringify(orders, null, 2) + ';\n');
