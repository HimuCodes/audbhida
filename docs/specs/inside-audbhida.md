# Inside Audbhida — a botanical music box

25 October 2026. `/lab/inside-audbhida/` is a finite, manually wound specimen
of the shared Audbhida engine. The Lab index shows its server-rendered still.

## The object

One horizontal pinned drum drives four followers: pulse, body, grain and air.
Each follower loads a return spring. Release excites a cantilever tine and
returns the linked ink plunger to the paper. Rollers feed the same sheet over
a flat bed and into a gentle cylindrical curl.

Off-white paper, graphite construction and four-tone Anatomy solids carry the
machine. Darker neutral contact shading supports the motion. All botanical
ink is cobalt blue: branches, leaves, spores and the closing flower. There are
no coloured contact rings, debug markers, instrumentation panels or idle tour.
The only engraving in the drawing is the seed. The four native controls are
wind/pause/resume, new seed, sound and slow.

Construction includes bearing retainers with fitted screws, shaft collars,
forked roller mounts, pivot caps, seated return springs, slotted fasteners,
knurled crank grip, comb clamp, plunger glands and paper guides. Detail belongs
to the mechanism; no extra explanatory modules are added.

## Truth and timing

`model.ts` remains the original deterministic two-phrase specimen window over
`generatePhrase`, composition, material selection and the persistent garden.
Its SignalEvents are unchanged. Garden caps and the closing bloom remain seeded.

The score adapter places one physical pin per original event. Musical position
maps to angle over one revolution. Height follows event velocity; four axial
lanes follow event layer. The pin phase is calibrated to its trailing contact
edge, accounting for the roller/head radii, so release coincides with the
original onset rather than the centre of an arbitrary flash. The follower pose
is solved from circle contact; the four-bar coupler and slider linkage retain
fixed lengths. Sound, tine release and garden feeding read the same clock.

Body/pulse events grow or reinforce branches, grain adds leaves/spores, and air
changes wind. A plunger does not manufacture a branch for an event whose actual
garden consequence is different. The four-tine comb explains event voices; it
is not a claim to reproduce every synthesis stage physically.

Startup retains the 450 ms lead-in. The final event sounds the original finale
voicing without the old route delay. The seeded bloom opens during the existing
2.6-second settle. The finished paper stays visible and the animation stops.

## Interaction and lifecycle

Wind once by native button, crank click or deliberate drag. Activate again to
pause/resume. S toggles half speed while focus is within the artifact; Escape
pauses. Slow mode changes time, not pitch. Winding never grants audio consent.

One checkpointed clock uses Web Audio time while this instrument owns sound,
with a monotonic silent fallback. Consent remains tab-local and shared with
the existing site. Ownership handoff cancels this instrument's voices and tick
sources. The existing grain ticks and closing chord are retained; no recording
bank is downloaded by this artifact.

Reseeding takes 850 ms: disengage, retract, index using the donor Geneva relation,
dwell/install, raise, lock. Controls prevent repeat activation during that action.
The new seed is ready for a new winding; the current URL's seed is replaced in
place without creating an extra history entry.

Offscreen, hidden-tab and immersive-artwork states pause the run. Return resumes
its checkpoint without replaying garden events. Resizing reprojects the same
run. Reduced motion keeps the machine still and reveals discrete event results
without a render loop. Disposal releases all owned resources before Astro swaps.
No JavaScript retains the seeded still and text. The Lab preview has no controller.

## Implementation and sources

The internal modules separate the unchanged specimen model, pure score/clock,
donor motion helpers, physical geometry, SVG figure and mounted controller.
Static geometry is built once. Moving parts update existing path nodes; unchanged
parts are skipped. Ink is reprojected at up to 30 Hz in material coordinates.
Hidden shaft and plunger runs are clipped at their housings, not painted through
front walls. The continuous physical axle is retained by the mechanical audit.

The actual Anatomy `lathe` and `frameAlong` code builds round bodies. Debounce's
pin-medium model, the Geneva kinematics and Polaroid envelopes are adapted for
this instrument. Jukebox's phased sequence and Typewriter/Walkman mechanisms
inform the release and feed. Exact sources, blob revisions, authors and retained
MIT notices are in `src/lib/inside-audbhida/vendor/REFERENCES.md` and `LICENSE`.

The retired tape/module renderer, controller, geometry, order table and tests
have been removed. The shared `src/lib/signal/` engine, Memory, hero, sound session
and site shell are consumed without modification.
