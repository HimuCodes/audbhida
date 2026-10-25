# Project SVG refinement

Source: flat project figures and pure models from `feat/project-anatomy-svgs`
at `24e78ff`, selectively integrated on main `7e08768`. The standalone Anatomy
kit, PCB, Drawer micro-row, public gallery and unrelated changes are excluded.

The Anatomy skill supplies craft and verification principles. These remain
flat explanations: no arbitrary parts quota, idle tour, shader or audio.

## CableScope

Concept: load changes the return, distance changes its delay.
Parts retained/refined: pulse-generator enclosure and connector, cable jacket,
braid, conductor, load terminal, distance ruler, outgoing/return marks, source
trace, launch grid and reflected-arrival marker. Every visible measurement
comes from `reflection-bench.ts`; no measured scan is implied.

Verification: targeted model tests and `verify-project-svgs.mjs --pilots` pass.
Before/after screenshots at 1440/768/390/320 and a mid-flight capture are in
`.verification/project-svgs/`. Browser checks include keyboard controls,
matched-load disabling, relative return timing, replay, live reduced-motion
changes, hidden-tab settlement, no-JS and no audio requests. Astro check has
zero errors/warnings (six pre-existing audit-script hints).

## Nirvanagni

Concept: detected position becomes a grid offset, a per-axis PLC command and
head motion. Parts: camera field, target, deadband, crosshair, head base,
mounting bolts, pedestal, yoke, pivot, barrel, flange, nozzle, pan dial and
needle. The camera/grid/command chain stays in HTML at readable phone sizes.
The original flat head is refined rather than replaced with a new machine.

`commandedPose` latches each held axis at its displayed position. Visual follow
is a finite 180ms easing, never a claim about hardware latency. Tests exercise
both axes at the deadband threshold, clamping, keyboard and range controls,
held-pose stability, native scrolling outside the draggable target and no-JS.
