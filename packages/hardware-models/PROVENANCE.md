# Hardware figures

Copied without geometry changes from HimuCodes/projects_svg at
`54e73cdb74ff62b4d2a872fe764af2918311ac10` (26 October 2026).
The three figure modules and their required kit modules retain their source
bytes apart from line endings. Ryan's MIT notice is in `kit/LICENSE`.

The local controller adapts the original `src/scripts/stories.js`: identical
assembly lifts, projection factors, paths, 3.6-second signal cycle and phase
relationships, controlled by native local buttons rather than document scroll.
The original repository remains independent.

CableScope uses the STM32 Nucleo F303RE/custom TDR shield. Its measurement is
illustrative (47.2ns at 2×10⁸m/s gives 4.72m). Privacy Pi illustrates DNS only;
its separate application/proxy routes stay in the technical study. Slipper
Zero uses the supplied ESP32-C6 reference, not a claim that the published
prototype's firmware was tested on C6. All traffic is illustrative.

The build uses these local modules; it requires neither the source repository
nor an installed Anatomy skill. No donor navigation or global page CSS ships.

`scripts/generate-hardware-prints.mjs` creates the checked-in WebP prints and
lazy SVG assets from the same server renderer. These are ordinary site assets,
not a download feature. Metadata is shared through `definitions.mjs`; geometry
generation is confined to authoring, audits and integrity tests. Normal Astro
pages do not import the geometry builders. The asset integrity test detects
stale exports. Regenerate with the installed browser when changing a model.

Final delivery policy: prints first; fetch geometry and import the controller
only on an explicit Structure/Principle choice. Scroll travel defers DOM
insertion, and route disposal aborts pending fetches. The three redundant
secondary simulations no longer render on these project pages; static authored
explanations retain the technical information without another runtime.
