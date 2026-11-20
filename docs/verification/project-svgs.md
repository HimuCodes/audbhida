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

## Radio and capture

LoRaPwn retains the five research depths in a supported cutaway, with an
independent schematic frequency/time sweep. SF7/8/9 share a 125 kHz bandwidth
and a fixed time axis: 1.024/2.048/4.096 ms. These describe modulation, not
research performance. Semtech AN1200.86, [LoRa and LoRaWAN](https://www.semtech.com/uploads/technology/LoRa/lora-and-lorawan.pdf),
is the primary reference. Reported energy and firmware results remain separate
and correctly scoped in a native disclosure.

Slipper Zero's `attack_handshake.c` at public commit `de490c75` forwards captured
EAPOL-Key data to PCAP and handshake serializers. The figure's synthetic M1/M2
pair models a usable exchange with known network metadata; omitting M2 leaves
extraction unavailable. This is an educational simplification, not a full
serializer. [Hashcat's historical HCCAPX format](https://hashcat.net/wiki/doku.php?id=hccapx)
documents message pairs and both nonces. The figure does not advise use of this
historical format in current tooling.

Five model tests and production browser checks pass for all four projects,
including native depth selection, fixed-bandwidth SF changes and incomplete
versus complete capture. Four-width before/after captures are retained locally.

## Smaller figures and source verification

- Privacy Pi: `privacy-modes.json` and `privacy-mode.sh`, public commit
  `45f1a984a1a9d714cce17d5be22d444dbe647a9c`. Standard already enables Pi-hole
  and Unbound. Enhanced enables Privoxy and WireGuard; paranoid enables Tor
  forwarding for the proxy. DNS and proxy-aware web requests are separate lanes.
  The maximum-mode VPN routing case is a stub, and DNS mode wiring also has
  unresolved implementation details. No default-VPN or universal Tor routing
  guarantee is drawn. Resolver upstream policy stays outside this illustration.
- P&ID: the existing synthetic source sheet now yields named flow connections
  and the instrument's sensing relationship. Both required endpoints must be
  recognized before a relationship appears. Output focus/pointer selection
  highlights the corresponding source symbol or line.
- Samsara: original project stage vocabulary and idempotent behavior retained.
  Reruns keep all seven environment layers while checking them; the run counter
  advances on further reruns. One HTML stage row contains its result.
- Selene: public `bytecode.rs`, `parse.rs` and `vm.rs` at `17105ac9f317152b6f57cd20ac0c243d1fddc117`.
  The supported string-call example uses GetGlobal, LoadConst and Call, not
  invented ADD/STORE instructions. The parser emits bytecode directly; the
  call tree is explicitly explanatory. Indexed slots survive Call, matching
  the checked VM; output text omits its Rust debug wrapper.
- Dirac: the owner's connected private source at `c1108044` was checked, using
  the root implementation rather than its separate helix-assist folder. No
  private code or repository link is published. Completion sends document
  prefix/suffix and language; hover uses the current line; commands use the
  selected range/query and supplied diagnostics. Examples are authored fixtures
  and never call a provider. Unsupported “explain” mode was removed.
- Auralis: the original deterministic cellular study remains an illustration
  inspired by the historical project, not a claim to run its original engine.
  No notes are topped up or truncated. The final rhythm and note onset sets
  agree for every rule and scale. A sparse rule remains sparse. Native selectors
  and numbered step buttons link each onset to its note; there is no audio.

The development gallery is a dynamic Astro route with an empty production
getStaticPaths result. Made/Lab navigation and sitemap are unchanged. Only the
four existing project artifacts and Sound's existing Auralis lineage publish
the new figures; the other five await their own supporting content.

## Final verification

- `pnpm verify`: 114 unit tests pass, Astro reports zero errors/warnings (six
  existing audit-script hints), production builds 31 pages, and static integrity
  verifies 622 local links/assets and the unchanged Signal source baselines.
- `pnpm test:browser`: production smoke passes Home/layout, shared sound
  consent, Audbhida, Memory expansion, mobile and no-JavaScript behavior.
- `pnpm test:svgs`: four project integrations plus Ginti and Sound, at 1440,
  768, 390 and 320px; causal input, native keyboard operation, reduced-motion
  changes, hidden tabs, disposal/re-entry, blocked scripts and no-JS.
- `pnpm test:svgs:gallery`: all ten development figures, including the five
  unpublished smaller projects, paired source/output selection and exact
  Auralis onset agreement. Real touch input verifies target capture and native
  scrolling through the blank Nirvanagni field.
- With `ANATOMY_SKILL` pointing at the installed skill, the gallery command
  runs its `LINE_ENDS` checker over the nine applicable mechanical/connector
  drawings. All report zero unresolved ends. Musical plots, RF sketches and
  intentionally printed marks are outside that physical connector check.

Four-times close-ups were inspected for all ten mechanisms. They caught a
small generator/cable gap and an unintended opaque fill at the P&ID outlet;
both were corrected. Ruler ticks now root at the scale line. Before images
from main and the original SVG branch, normal/mid-flight/phone captures,
line-check images and 4× details live under `.verification/project-svgs/`.
They are local review artifacts, excluded from the build and Git.

The homepage source, Ginti implementation, audio engine, Signal engine,
production navigation and sitemap source have no changes in this branch.
