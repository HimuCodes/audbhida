import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {compose} from '../src/lib/signal/composition.ts';
import {feedGarden} from '../src/lib/signal/garden.ts';
import {createEcology, feedGlyphs} from '../src/lib/signal/glyph-events.ts';
import {createScene, directScene, feedScene, maturity, sceneKinds, sceneProject, unprojectScene, visibleBranch} from '../src/lib/signal/scene-director.ts';
import {visualReplay} from './support/visual-replay.ts';

const fixtures = JSON.parse(readFileSync(new URL('./fixtures/audbhida-scenes.json', import.meta.url), 'utf8'));
test('three pinned visual worlds use the same tempo, harmonic form and controls', () => {
  assert.deepEqual(fixtures.scenes.map((item: {kind: string}) => item.kind), sceneKinds);
  for (const item of fixtures.scenes) {
    const plan = directScene(item.seed), {state} = visualReplay(item.seed), composition = compose(item.seed);
    assert.equal(plan.kind, item.kind);
    assert.equal(createHash('sha256').update(JSON.stringify(plan)).digest('hex'), item.planSHA256);
    assert.equal(state.bpm, 84); assert.equal(composition.tonic, 48); assert.equal(composition.scale[2], 4); assert.equal(composition.bars, 16);
    assert.equal(plan.ports.length, 8); assert.equal(plan.cloud.length, 5); assert.equal(plan.grasses.length, 18);
    // A deterministic subset of hidden topology, rather than a second growth system.
    const selected = Array.from({length: 1000}, (_, i) => visibleBranch(plan, i)).filter(Boolean).length;
    assert.ok(selected > 280 && selected < 440);
  }
});
test('scene projection and pointer picking are inverse on desktop and portrait', () => {
  for (const item of fixtures.scenes) for (const [w, h] of [[1440, 1000], [390, 844]]) {
    const plan = directScene(item.seed), project = sceneProject(plan, w, h);
    for (const point of [{x: 65, y: 280}, {x: 850, y: 130}, {x: 420, y: 360}]) {
      const roundTrip = unprojectScene(plan, project(point), w, h);
      assert.ok(Math.abs(roundTrip.x - point.x) < 1e-9 && Math.abs(roundTrip.y - point.y) < 1e-9);
    }
  }
});
test('10/30/60 musical-time scene fixtures retain the original topology and rare bloom timing', () => {
  for (const item of fixtures.scenes) {
    const {state, garden, events} = visualReplay(item.seed), ecology = createEcology(item.seed), scene = createScene(item.seed); let index = 0;
    for (const checkpoint of item.checkpoints) {
      while (index < events.length && events[index].at <= checkpoint.at) {
        const {event, at} = events[index++], ordinal = ecology.events;
        feedGarden(garden, event, at, state); feedGlyphs(ecology, garden, event, at, state);
        feedScene(scene, garden, event, at, state, ecology.glyphs.filter(glyph => Number(glyph.id.split(':')[0]) === ordinal));
      }
      assert.deepEqual({at: checkpoint.at, nodes: garden.nodes.length, events: index, flowers: ecology.flowers.length, body: scene.body, panes: scene.panes.filter(p => checkpoint.at - p.born < p.life).length}, checkpoint);
      assert.ok(scene.marks.length <= 32 && scene.panes.length <= 3);
      assert.ok(maturity(scene, checkpoint.at) >= 0 && maturity(scene, checkpoint.at) <= 1);
      assert.ok(ecology.flowers.every(flower => flower.born >= 42));
    }
  }
});
test('visual event history stays bounded beyond maturity and releases held material', () => {
  const {state, garden, events} = visualReplay('10DC', 600), ecology = createEcology('10DC'), scene = createScene('10DC');
  for (const {event, at} of events) {
    const ordinal = ecology.events; feedGarden(garden, event, at, state); feedGlyphs(ecology, garden, event, at, state);
    feedScene(scene, garden, event, at, state, ecology.glyphs.filter(glyph => Number(glyph.id.split(':')[0]) === ordinal));
    assert.ok(scene.marks.length <= 32 && scene.panes.length <= 2 && scene.body <= 80 && scene.air <= 1);
  }
  const event = {...events[0].event, id: 'test-hold', intent: 'hold' as const, gesture: 'start' as const};
  let ordinal = ecology.events; feedGlyphs(ecology, garden, event, 601, state);
  feedScene(scene, garden, event, 601, state, ecology.glyphs.filter(glyph => Number(glyph.id.split(':')[0]) === ordinal));
  assert.ok(scene.marks.some(mark => mark.kind === 'hold' && mark.life === 12));
  feedScene(scene, garden, {...event, gesture: 'end'}, 602, state, []);
  assert.ok(scene.marks.filter(mark => mark.kind === 'hold').every(mark => mark.life <= 1.6));
});
