# Audbhida botanical environment

This branch implements Himu's approved botanical architecture study, based on
`codex/sunwashed-memory-study` at `0cddaf1`. This contract supersedes the
immersive Audbhida sections of SPEC.md for this milestone. The rest of the site,
including Memory, retains its existing contract.

## World

Audbhida is a silent, fixed orthographic botanical environment. A CPU-owned
persistent graph supports sprigs, arching blades and sparse flowering stems.
One seeded event queue and a 30 Hz simulation supply growth and a shared wind
field. Visible geometry and sun shadows consume identical deformed positions.
Rendering never advances topology or randomness. Existing growth survives
changes to environment settings. Limits are 8 plants (3 visitor slots), 768
stem nodes, 384 leaves and 2 open flowers. LOD changes meshes, never topology.

Air Garden is the default. Rainlight Margin and Lilac Understory are explicit
recipe choices, without automatic cycling. No optical history, free particles,
or audio is added before Himu reviews the visual core. Rainlight's damp ground
is a material approximation, not a water simulation.

## Lifecycle and accessibility

Home/Lab portals keep the same Canvas, controller and world through promotion
and return. Cached GPU colour is presented during transitions; simulation is
frozen. Entry never unlocks or imports audio. The 73F2 musical workbench remains
on Sound, with its existing composition, synthesis, recordings and consent.

Tap/Enter plants; drag and the visible breeze control disturb the same field.
Arrow keys aim. Space pauses, N changes seed, R resets, and Escape leaves.
Text controls suspend shortcuts. Garden controls expose seed/share, pause,
reset, growth rate and environment. Links reconstruct the starting recipe,
not elapsed growth. Historical musical query settings are not reinterpreted.

Reduced motion and unavailable WebGL use settled, discrete updates without a
continuous loop. No JavaScript keeps a canonical SVG and meaningful text.
Hidden/offscreen scenes pause without catch-up. Context restoration rebuilds
resources from CPU state. Memory's route, renderer, assets, credits and print
remain independent and unchanged.

## Verification and review boundary

Commit completed verified units. Test deterministic replay at different frame
cadences, 30-minute bounds, attachment continuity, shared shadow geometry,
keyboard/touch, twenty portal cycles, history/focus/scroll, interruption,
context loss, no-JS and reduced motion. Retain existing content/music gates.

Target 1.5M/0.75M render pixels, 30k/12k triangles, 64/32 MiB owned GPU resources,
and desktop/mobile p95 intervals of 20/40 ms at 60/30 fps. These are targets,
not measurements. Report full CPU submission and optional asynchronous GPU
timings separately. Physical Android/iPhone and thermal results require real
devices; viewport emulation is not equivalent. Stop at an unmerged review PR.

The reference's shared causality informed the architecture, not its visuals:
https://lab.anishfn.ink/axolotl-pond . Original plants and materials belong to
Audbhida; Memory's reference-derived silhouettes and finish stay in Memory.
