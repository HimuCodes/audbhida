import { pathToFileURL } from 'node:url';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { WIDE, COMPACT } from '../src/lib/inside-audbhida/machine.ts';
import { PART_CAMERA, transportParts, combParts, combTinePlan, pickFrameParts, pickHeadParts, linkageParts, leverParts, diaphragmParts, partSvg } from '../src/lib/inside-audbhida/parts.ts';
import { TINE_BEND_MAX, tineTipRise, PICK_HOVER, pickDipFor } from '../src/lib/inside-audbhida/mechanics.ts';
const home = process.env.ANATOMY_HOME ?? join(process.env.USERPROFILE ?? process.env.HOME, '.agents/skills/anatomy');
const A = await import(pathToFileURL(join(home, 'kit/audit.mjs')));

/**
 * Anatomy audit through the shared pose model. Every moving solid below is
 * placed by the same world-coordinate functions the renderer reads —
 * tineBendProfile for the blades, PICK_HOVER/pickDipFor for the pick — so
 * what the visitor sees is what this audit proves. There are no substitute
 * translations: tine roots and their pins never move, the blades bend, the
 * pick dips.
 *
 * Chain poses (one painter order must satisfy them all):
 *   rest                      bend 0, pick at hover, follower up, lever down
 *   intermediate              half the strike's bend, half its dip
 *   struck contact            strike bend, pick pressed onto the bent tip
 *   pick at half maximum dip  the pick pressed halfway to the resting tip
 *   pick at full dip          the pick pressed onto the resting tip line
 * plus the diaphragm at rest and pressed, audited against its own bay floor.
 */

/** The strike's peak bend: the spring's kick peaks near half the model's max. */
const STRUCK_RISE = tineTipRise(TINE_BEND_MAX) * .5;
const STRUCK_DIP = pickDipFor(STRUCK_RISE);
const STRUCK_FOLLOWER = 1.5; // the dipped follower, as before

/** The bent tine as a slender box: root end mortised in the root block, top
 * face at the free end's risen line (floor + 8.8 + rise) — the surface the
 * pick's contact dip is measured against. */
function bladeBoxes(voice, floor, bentLayer, bend) {
  const { tines } = combTinePlan(voice, floor);
  return tines.map(t => {
    const rise = t.layer === bentLayer ? tineTipRise(bend) : 0;
    return { name: `tine-blade-${t.layer}`, kind: 'box', x: t.x, y: t.y + 5.6, z: floor + 8, w: t.w, d: t.d - 7.6, h: .8 + rise, tone: 'hi' };
  });
}

/** The pick at one pose. The shared model hovers the tip PICK_HOVER above the
 * blade line and dips by `dip` of that hover; the drawn head hangs only .8
 * above the line, so the modelled head is raised to the model's hover and the
 * stem telescopes in its overarm clamp (top flush under the arm, bottom
 * flush on the tip) — contact arithmetic exact, every seat flush. */
function pickPose(voice, floor, tineX, dip) {
  const tipZ = floor + 8.8 + PICK_HOVER - dip;
  const armBottom = floor + 17.5;
  return pickHeadParts(voice, floor, tineX).map(p => p.name === 'striker-stem'
    ? { ...p, z: tipZ + .3, h: armBottom - tipZ - .3 }
    : { ...p, z: tipZ });
}

const orders = {};
for (const [profile, layout] of [['wide', WIDE], ['compact', COMPACT]]) {
  const c = layout.case, t = layout.modules.tape, voice = layout.modules.voices[0];
  const tineX = combTinePlan(voice, c.h).tines[0].x + 3;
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
  const thrownKit = (() => {
    const pin = kit.find(p => p.name === 'lever-pivot-pin');
    const swing = 40 * Math.PI / 180; // rotate(-40deg) on the page: the knob end rises
    const sweptX = p => {
      const centreX = p.kind === 'round' ? p.x : p.x + p.w / 2;
      const centreZ = p.z + p.h / 2;
      const rx = (centreX - pin.x) * Math.cos(swing) - (centreZ - pin.z) * Math.sin(swing);
      return pin.x + rx - (p.kind === 'round' ? 0 : p.w / 2);
    };
    return kit.map(p => p.name === 'lever-arm' || p.name === 'lever-knob' ? { ...p, x: sweptX(p) } : p);
  })();

  const poses = [
    { label: 'rest', bend: 0, dip: 0, follower: 0, thrown: false },
    { label: 'intermediate — half bend, half dip', bend: STRUCK_RISE / 2, dip: STRUCK_DIP / 2, follower: STRUCK_FOLLOWER / 2, thrown: false },
    { label: 'struck contact', bend: STRUCK_RISE, dip: STRUCK_DIP, follower: STRUCK_FOLLOWER, thrown: true },
    { label: 'pick contact at half the maximum dip', bend: PICK_HOVER / 2, dip: PICK_HOVER / 2, follower: 0, thrown: false },
    { label: 'pick contact at full dip', bend: 0, dip: PICK_HOVER, follower: 0, thrown: false },
  ];
  const recorders = [];
  for (const pose of poses) {
    const R = A.recorder(PART_CAMERA, { ground: shape => shape.name === 'host-case' || shape.name === 'host-frontrail' || shape.name === 'lever-detent' });
    const parts = [
      { name: 'host-case', kind: 'box', x: c.x, y: c.y, z: 0, w: c.w, d: c.d, h: c.h },
      { name: 'host-cartridge', kind: 'box', x: t.x, y: t.y, z: c.h, w: t.w, d: t.d, h: 6 },
      rail,
        ...transportParts(t, layout.bridge, c.h + 6),
      // Roots and pins are the tine's fixed end — they never move, in any pose.
      ...combParts(voice, c.h),
      ...bladeBoxes(voice, c.h, 'pulse', pose.bend),
      ...pickFrameParts(voice, c.h),
      ...pickPose(voice, c.h, tineX, pose.dip),
      ...linkageParts(layout.bridge, voice, c.h, c.h + 9.6).map(p => p.name === 'follower-arm' ? { ...p, y: p.y + pose.follower } : p),
      ...(pose.thrown ? thrownKit : kit),
    ];
    for (const p of parts) {
      const shape = p.kind === 'round' ? A.cylinder(p.x, p.y, p.r, p.z, p.h, { name: p.name })
        : A.slab({ x: p.x, y: p.y, w: p.w, d: p.d, r: 0 }, p.z, p.h, { name: p.name });
      R.solid(shape);
      R.put({ name: p.name, shapes: [shape], svg: partSvg(p) });
    }
    A.settle(R, PART_CAMERA);
    recorders.push({ R, pose });
  }
  const overlaps = { ...recorders[0].R.settled.overlaps, pairs: recorders.flatMap(({ R }) => R.settled.overlaps.pairs) };
  const solved = A.orderKeys(recorders[0].R.items, overlaps);
  for (const { R, pose } of recorders) {
    R.items.forEach((item, i) => item.key = solved.keys[i]);
    R.settled.solved = solved;
    console.log(profile, pose.label);
    A.auditOrExit(R, PART_CAMERA, { argv: ['--audit'] });
    if (process.exitCode) process.exit(process.exitCode);
    Object.assign(orders[profile] ??= {}, Object.fromEntries(R.items.filter(p => !p.name.startsWith('host-')).map(p => [p.name, p.key])));
  }
  // The diaphragm lives on the bay floor; audited against its own host.
  for (const pressed of [false, true]) {
    const R = A.recorder(PART_CAMERA, { ground: shape => shape.name === 'host-bayfloor' });
    const b = layout.modules.bay, floor = layout.case.h - 3, diaDy = pressed ? 1.3 : 0;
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
    console.log(profile, pressed ? 'diaphragm pressed' : 'diaphragm rest');
    A.auditOrExit(R, PART_CAMERA, { argv: ['--audit'] });
    if (process.exitCode) process.exit(process.exitCode);
    Object.assign(orders[profile], Object.fromEntries(R.items.filter(p => !p.name.startsWith('host-')).map(p => [p.name, p.key])));
  }
}
if (!process.exitCode && process.argv.includes('--write')) writeFileSync('src/lib/inside-audbhida/mechanical-order.ts',
  '/** Generated by scripts/audit-inside-audbhida-mechanics.mjs; true overlap depth. */\nexport const mechanicalOrder: Record<string, Record<string, number>> = ' + JSON.stringify(orders, null, 2) + ';\n');
