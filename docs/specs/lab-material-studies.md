# Sunprint and Resonance in Lab

Routes: /lab/sunprint/ and /lab/resonance/. The Lab index uses static previews.
Entry links use data-astro-reload and the studies own full documents, so their
canvas and audio resources do not survive navigation into the main site.
Fonts are self-hosted. No framework or package dependency was added.

Sunprint stores dose at 768 x 1024; masks use the exact visible botanical atlas,
with approximate pigment-dependent petal transmission and lifted-object blur.
It supports up to eight specimens, pointer/keyboard placement, rotation, size,
lift, pause, washing and a 1536 x 2048 PNG. Hidden documents pause exposure.
The botanical atlas was generated with OpenAI imagegen for this project: a
transparent 2 x 2 overhead herbarium sprite atlas containing fern, eucalyptus,
white cosmos and red-pink poppy; natural detail, no paper, labels or shadows.
Asset: public/lab-assets/botanical-atlas.png. It is generated imagery, not a
photograph supplied by Himu. The static fern fallback is original vector work.

Resonance is an illustrative Chladni study, not a calibrated plate solver.
Persistent grains respond to blended nodal fields. Frequency sequences,
excitation, local damping, scatter and PNG export share one study. Sine audio
requires explicit consent and is muted on hiding/leaving. Reduced motion uses
settled results. Both studies retain static no-JS/Canvas fallback images.

The existing Audbhida shared audio system remains separate. Full-document
navigation provides single audio ownership between these studies and the site.


## Resonance song mode — 20 November 2026

Choose a local file, then press Play. HTML media playback feeds stereo analysis
through one lazy AudioContext. Separate channel energy avoids cancellation on
opposite-phase recordings; monitor volume/mute follows analysis. No file data
is uploaded, decoded into a whole-track JS buffer, persisted or exported.

Six bands (40–120, 120–300, 300–800, 800–2000, 2000–5000, 5000–12000 Hz)
feed an artistic form selector using band changes, spectral brightness,
energy shifts and onset evidence. Contrasting forms emerge after 3-6 seconds
when musical change accumulates; elapsed time alone never advances them.
Sustained tones settle. Weights follow a one-second time constant; energy uses 40ms attack and 250ms release. Energy,
bass and spectral flux drive bounded displacement, lift and agitation. Fixed
129-square mode caches avoid per-particle trigonometry. Grains retain their
identity across song changes, seeking and field changes. Silence decays force;
pause and track completion preserve the last arrangement. Seeking resets the
transient detector and resumes from the current grains, without historical replay.

Your song is the default source. Tone controls and their existing PNG export
remain secondary; song mode exposes no export action. Source switches stop
playback. Hiding, leaving or scrolling the instrument out of view pauses it;
returning never resumes automatically. Reduced motion plays audio without an
animation loop and offers an explicit Update pattern action during playback.
Unsupported media errors stay inline. Replacement/removal revoke old object URLs;
page disposal stops sources, closes the context and releases the current URL.

Run test:resonance for actual synthetic WAV playback, desktop/mobile layout,
source switching, mute, seek, cancellation, object-URL release, unsupported media,
visibility, offscreen pause, reduced motion and a network upload guard.


### Musical form revision

SongForms is a browser-independent musical response layer between measured
features and the cached six-mode field. It accumulates spectral and rhythmic
change, avoids the current and preceding forms when selecting a contrast, and
releases a short bounded agitation envelope on transitions. No grain buffers
are recreated. Silence freezes the field and decays forces; seeking primes
change detection without introducing a false beat. The band caption reports
measured spectral dominance, independently of the artistic form selection.
Reduced-motion Update pattern settles the explicitly sampled form directly.

A restrained grain-specific slide along nodal lines reduces intersection clumping
after repeated transitions. It stops at zero drive and never respawns grains.

Live Resonance now uses 7,000 grains on desktop and 4,000 on compact screens,
with canvas backing resolution matching device pixel density, capped at 2x.
The manual-tone PNG export stays 1600 square and uses the same current grains.


## Hybrid song drive — 20 November 2026

The song field now combines 55% evolving musical form with 45% normalized
frequency-selective modal response. Six illustrative resonances at 65, 180,
500, 1400, 3500 and 7000Hz use cached Lorentzian power-response kernels and
40ms attack with 120–550ms release. These frequencies are chosen mappings,
not measured eigenfrequencies of the drawn plate. This is a damped envelope
model, not an audio-rate elastic plate or granular collision solver.

Analysis includes the 20–120Hz sub-bass band. Low modal energy gives broader
hops and a longer flight; upper modes add fine agitation with shorter flight.
The six fields are still precomputed once and blended per simulation step.
There is no new per-grain trigonometry or higher simulation/particle budget.
Live rendering remains 7,000/4,000 grains with device density capped at 2x.

Silence freezes the field and lets vibration energy decay; pause freezes both.
Seeking clears old ringing/transient evidence while preserving the same grains.
The volume/mute path stays after analysis. The existing opt-in player, source
switching, reduced-motion updates and visibility suspension remain in force.


## Lab presentation — 20 November 2026

The Lab shelf uses static, representative captures with a shared 4:3 frame,
state captions and consistent open-study links. Memory Study keeps its real
postcard; Inside Audbhida retains the genuine 4C2A wide/compact prints. The
other three captures come from the current renderers: seed73F2 at 180 seconds,
a 28-second Sunprint exposure with a moved fern, and 7,000 grains at 510Hz.
The shelf adds no live canvas or audio. Full-document entry releases previous
artwork resources. Individual studies keep their own material and interactions.

Recreate the generated WebP captures with scripts/capture-lab-previews.mjs
against a development origin. The ink input is the checked real-score capture
in docs/verification/botanical-flowers/garden-desktop.png. No interface controls
or external reference images are included. Existing Memory/Fara credits remain
on its study page; generated botanical attribution remains in Sunprint's note.

StudyLinks is a small semantic related-studies list, shared by the standalone
artwork documents and Base pages. Relationships are light/memory, botanical
form, shared musical events and the site's existing recordings/composition.
Audbhida's info panel links its instrument and Auralis lineage. Home keeps its
two specimens and links to the full Lab without implying a two-entry catalog.


### Shared palette and floating previews

Use TOKENS.css for study chrome: neutral paper/surfaces, graphite, hairline
borders and cobalt focus. Standalone Sunprint/Resonance import those tokens;
Trace and the live ink display read the shared paper colour. Regenerate both
ink poster sizes and Trace posters when this presentation changes. Intrinsic
cyanotype, ink pigments, sand/metal and documentary images keep their material.

All five Lab frames use transparent surrounds and the same 1px hairline border.
Reuse the existing 2px artwork lift with shared motion tokens, respecting reduced
motion. Do not add coloured mats, blurred hover backing or image drop shadows.
