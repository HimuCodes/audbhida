# Inside Audbhida — a compact, tactile music box

26 October 2026. The finite music-box specimen lives at `/lab/inside-audbhida/`.
The Lab index keeps a server-rendered, inactive specimen. The implementation
branch is `codex/inside-audbhida-tactile`, based on the pushed music-box branch.

## Object and construction

The horizontal pinned barrel and four axial voice lanes remain. Its axle is
12 world units lower, with larger radius-4 reader rollers, thicker follower arms,
shorter ink stems and a common front guide plate. Stepped cast walls replace
the freestanding posts. One broad opening exposes the readers, return springs,
comb and the split into sound and ink. Bearing pockets, a real lower-roller
channel and a recessed front paper slot give the body thickness.

The left one-way winder has a 24-tooth ratchet and a seated spring pawl. The
ratchet's rim projects beyond its barrel housing so its teeth remain visible.
The crank parks after winding. On the right, one cast three-spoke feed wheel
turns with the feed rollers. A recessed belt connects unequal pulleys at 6:1.
The SVG omits hidden shaft runs and far pulley wraps; their continuous physical
solids remain in the audit. The handwheel is one extrusion with three apertures,
not three independent rods crossing an opaque hub.

Off-white surfaces, fine graphite edges and neutral recess/contact shading
carry the object. All botanical ink is #315bd6. No coloured contact rings,
diagnostic markers, new panels, labels or extra control buttons are added.
The fixed camera remains 50 degrees azimuth and 35 degrees elevation.

## Truth, response and transport

`model.ts`, original SignalEvents, composition, garden, reveal and seeded bloom
remain unchanged. Every event retains one pin. Radius-aware trailing contact
calibrates release to the original onset. Contact and the four-bar/slider solver
keep the roller, follower, rocker and plunger connected; they are not separate
spring simulations. Springs retain six turns and follow their actual mounts.

The pure score pose contains musical position and contact constraints. Kinetics
adds the winding/clutch phases and bounded tine response. Its cursor admits each
timestamped release once. Closed-form damped responses reconstruct identically
across frame rates or skipped frames; musical time is never replaced by capped
frame deltas. Static rendering, live geometry and audits use the same evaluator.

Original events enter sound and the garden at their original scheduled onsets.
Pulse/body grow or reinforce branches, grain adds leaves/spores, and air changes
wind. The nib admits an event into the medium; it does not trace every branch or
fabricate growth for an air event. The comb explains the four voices without
claiming that four metal tines reproduce every synthesis stage.

Radius-3 feed rollers make six turns per complete barrel revolution: total
travel is 36 pi (approximately 113.1) world units. The front starts with an
18-unit blank leader. Garden material coordinates put the root toward the
leading portion, allowing early blue growth to emerge. A 64-unit flat exit run
joins the radius-160 upward curl. Its completed leading edge bends about 24
degrees, keeping the entire print and bloom facing the fixed camera.
Desktop and compact profiles use identical transport geometry and proportions.

## Interaction

The four controls remain wind/pause/resume, new seed, sound and slow. A button
wind makes a 120-degree stroke during the existing 450 ms lead-in. The stroke
finishes at 300 ms; the clutch engages from 300 to 440 ms. First events keep
their original 450 ms offset at normal speed.

While ready or complete, horizontal crank dragging follows input with a 40 ms
response. Ninety CSS pixels maps to 120 degrees; release at or beyond 60 degrees
commits a run. A shorter drag returns without starting the musical clock.
Vertical gestures retain native scrolling. During playback, a crank click toggles
pause/resume; dragging never scrubs the score. Space/Enter activate native
controls, focused S toggles 1x/0.2x, and Escape pauses. Slow changes scheduling
and mechanical progression together without changing pitch.

Winding never grants sound consent. Tab-local consent, single ownership, grain
ticks and finale voicing use the existing shared engine. Muting or changing owners
checkpoints the clock and cancels owned sources. Audio scheduling does not use
animation frames. The final event schedules the original closing chord.

New seed retains the 850 ms disengage/retract/index/install/raise/lock sequence
and replaces the URL seed without a history entry. Repeat activation is blocked.
At completion the drum/feed stop, the seeded flower opens during the original
2.6-second settle, and the finished paper remains with no running frame loop.

Hidden tabs, offscreen placement and immersive artwork pause and resume the
checkpoint. Resizing preserves events and playback. Reduced motion keeps both
machine and paper still, revealing discrete garden updates. Disposal cancels
frames, timers, audio, observers, subscriptions and the current crank's pointer
listeners. No JavaScript retains a seeded printed specimen and ordinary links.

## Reference code and rendering

The original Anatomy lathe remains in use. Actual MIT source adaptations include
Film Projector's tangent/arc and transport code, Enigma's case/deck construction
and ring projection, Debounce's input follower/strike helpers, and Jukebox's
explicit mechanical phases. Donor clocks, tours and dashboards are excluded.
Exact authors, paths, revisions and notices are in the adjacent vendor record.

Static solids are built once. The live figure reuses nodes, translates rigid
joints and updates only changing geometry. Garden paths are projected into sheet
material coordinates at up to 30 Hz. There is one renderer. Mechanical support,
intersections and painter order are checked against actual shapes; every exposed
texture line belongs to its host. Verification evidence and commands are recorded
in [the verification record](../verification/inside-audbhida.md).
