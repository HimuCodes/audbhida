import { createFeedback } from './feedback.ts';
import { createInkGarden } from './model.ts';
import { createInkGardenRenderer } from './garden-renderer.ts';
import { inkProjection } from './projection.ts';
import { blueSpring } from './palettes.js';
import type { SignalEvent } from '../generator.ts';
import type { SignalState } from '../store.ts';
import type { InstrumentArtwork } from '../runtime.ts';

/** One musical organism, rendered with the reviewed ink materials. The private
 * graph is shared by pigment, spatial gestures, and travelling glyphs. */
export function createInkArtwork(seed: string, root: HTMLElement): InstrumentArtwork {
  const painting = document.createElement('canvas');
  const feedback=createFeedback();
  const clearFeedback=()=>feedback.clearMarks();
  root.addEventListener('signal:suspend',clearFeedback);
  let model: ReturnType<typeof createInkGarden> | undefined;
  let renderer: ReturnType<typeof createInkGardenRenderer> | undefined;
  let disposed = false, currentSeed = seed, frames = 0, lastAt = 0, lastReduced = false;
  let lastCanvas: HTMLCanvasElement | undefined;
  let acceptedAt = 0;
  const cpu: number[] = [];
  const compact = () => matchMedia('(max-width: 600px)').matches;
  const budget = () => ({ cap: root.dataset.preview === 'true' ? 220 : compact() ? 420 : 1000, glyphCap: compact() ? 10 : 16 });
  const updateBudget = () => { const limits = budget(); model?.setBudget(limits.cap, limits.glyphCap); };
  const feed = (event: SignalEvent, at: number, state: SignalState, occurrenceId?: string) => {
    if (disposed || !model) return;
    updateBudget(); if (model.feed(event, at, state, occurrenceId)) { acceptedAt = Math.max(acceptedAt, at); feedback.accept(event,at,model.garden.nodes.at(-1)!,compact()); }
  };
  return {
    ownsTopology: true, fps: 30,
    reset(next) {
      feedback.clear(); renderer?.dispose(); currentSeed = next; disposed = false;
      model = createInkGarden(next, budget());
      renderer = createInkGardenRenderer(painting, model);
      frames = 0; lastAt = 0; acceptedAt = 0; lastReduced = false; cpu.length = 0;
      root.dataset.scene = 'living-ink'; root.dataset.palette = 'blue-spring';
    },
    feed(event, _garden, at, state, occurrenceId) { feed(event, at, state, occurrenceId); },
    prefeed(events, timeOf, state) {
      // This is a historical phrase, not an early delivery of the live score.
      // A retry has the same identity; step zero is a new performance.
      const rows = events.map(event => ({ event, at: timeOf(event) }))
        .filter(row => Number.isFinite(row.at)).sort((a, b) => a.at - b.at);
      for (const { event, at } of rows) feed(event, at, state, 'warmup:' + event.step + ':' + event.id);
    },
    statistics() { return { segments: model ? model.garden.nodes.length - 1 : 0 }; },
    inspect() {
      const sorted = cpu.slice().sort((a, b) => a - b);
      const material = renderer?.statistics();
      return {
        feedback:feedback.inspect(), seed: currentSeed, scene: 'living-ink', frames, at: lastAt, reduced: lastReduced,
        projection: compact() ? 'mobile' : 'desktop', segments: model ? model.garden.nodes.length - 1 : 0,
        inkStats: model ? { ...model.statistics(lastAt), committedMarkCount: material?.marks ?? 0,
          canvasWidth: painting.width, canvasHeight: painting.height } : undefined,
        graph: model ? structuredClone(model.garden) : undefined,
        ecology: model ? structuredClone(model.ecology) : undefined,
        runs: model ? structuredClone(model.runs) : [], organs: model ? structuredClone(model.organs) : [],
        afterimages: model ? structuredClone(model.afterimages) : [], echoes: model ? structuredClone(model.echoes) : [], accents: model ? structuredClone(model.accents) : [],
        renderer: material, cpuP50: sorted[Math.floor(sorted.length * .5)] ?? 0,
        cpuP95: sorted[Math.floor(sorted.length * .95)] ?? 0,
        displayBytes: (lastCanvas?.width ?? 0) * (lastCanvas?.height ?? 0) * 4,
        rasterBytes: material?.rasterBytes ?? 0,
      };
    },
    draw(canvas, _garden, at, reduced, aim) {
      if (disposed || !model || !renderer) return;
      const started = performance.now(), ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;
      updateBudget();
      const box = canvas.getBoundingClientRect(), small = compact();
      const scale = Math.min(1.5, devicePixelRatio || 1, (small ? 720 : 1200) / Math.max(1, box.width));
      const width = Math.max(1, Math.round(box.width * scale)), height = Math.max(1, Math.round(box.height * scale));
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      const view = inkProjection(width, height, small);
      const pw = Math.max(1, Math.round(view.width)), ph = Math.max(1, Math.round(view.height));
      if (painting.width !== pw || painting.height !== ph) { painting.width = pw; painting.height = ph; }
      // Look-ahead delivery may precede its timestamp by up to 3ms. A settled
      // update must include that accepted event because reduced motion has no RAF.
      const presentationAt = reduced ? Math.max(at, acceptedAt) : at;
      renderer.draw(presentationAt, reduced, small);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
      ctx.fillStyle = blueSpring.paper; ctx.fillRect(0, 0, width, height);
      ctx.drawImage(painting, view.left, view.top, view.width, view.height);
      for(const mark of feedback.visible(presentationAt,reduced)){
        const point=view.point(mark),progress=reduced?0:Math.max(0,(presentationAt-mark.at)/.35);
        ctx.globalAlpha=reduced?1:1-progress;ctx.strokeStyle=blueSpring.blue;ctx.lineWidth=2*Math.max(.6,scale);
        ctx.beginPath();ctx.arc(point.x,point.y,(mark.visitor?9:6)*Math.max(.6,scale)*(1+progress),0,Math.PI*2);ctx.stroke();
        ctx.globalAlpha=1;
      }
      if (aim) {
        const point = view.point({ x: 65 + aim.step / 63 * 850, y: 280 - (aim.midi - 72) * 8 });
        ctx.strokeStyle = blueSpring.blue; ctx.lineWidth = 1.5 * Math.max(.6, scale);
        ctx.beginPath(); ctx.arc(point.x, point.y, 7 * Math.max(.6, scale), 0, Math.PI * 2); ctx.stroke();
      }
      const stats = model.statistics(presentationAt), material = renderer.statistics();
      root.dataset.scene = 'living-ink'; root.dataset.palette = 'blue-spring';
      root.dataset.strokes = String(material.marks); root.dataset.shoots = String(stats.runCount);
      root.dataset.flowers = String(stats.flowerCount); root.dataset.semanticEvents = String(stats.eventCount);
      root.dataset.glyphs = String(stats.glyphCount); root.dataset.holding = String(stats.heldCount);
      root.dataset.renderCount = String(++frames); lastCanvas = canvas; lastAt = presentationAt; lastReduced = reduced;
      cpu.push(performance.now() - started); if (cpu.length > 180) cpu.shift();
    },
    exportPrint() { return { dataURL: painting.toDataURL('image/png'), extension: 'png' }; },
    input(x, y, width, height) {
      const point = inkProjection(width, height, compact()).inverse({ x, y });
      return { x: Math.max(0, Math.min(1000, point.x)), y: Math.max(0, Math.min(500, point.y)) };
    },
    dispose() {
      disposed = true; root.removeEventListener('signal:suspend',clearFeedback); feedback.clear(); renderer?.dispose(); renderer = undefined; model = undefined;
      painting.width = painting.height = 0; cpu.length = 0;
      if (lastCanvas) { lastCanvas.width = lastCanvas.height = 0; lastCanvas = undefined; }
    },
  };
}
