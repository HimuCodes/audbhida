# Naming notes and restored studies — 27 October 2026

Baseline: 2a97ebd. Initially PR-only; Himu explicitly authorized publication on
28 October 2026 after final refinements and verification. That approval supersedes
the earlier hold.

Nirvanagni is presented as Himu's blend of निर्वाण (quenched/extinguished) and
अग्नि (fire), rather than claiming the coined project name is a dictionary word.
संसार is the cycle of existence/rebirth. औद्भिद carries springing-forth imagery.
गिनती is explicitly Hindi, not labelled Sanskrit. English project names/URLs stay
unchanged. Only relevant words receive language-tagged Devanagari.

Sources consulted:
- [Cologne Digital Sanskrit Dictionaries](https://sanskrit-lexicon.uni-koeln.de/)
- [Monier-Williams, Sanskrit-English Dictionary, Göttingen transcription](https://www.gretil.uni-goettingen.de/gretil/6_sres/2_dict/mwse_u.htm)
- [Lanman's Sanskrit Reader vocabulary, saṃsāra](https://www.sanskrit-lexicon.uni-koeln.de/scans/LANScan/LANScanpdf/lan_295.pdf)
- [Monier-Williams audbhida scan](https://www.sanskrit-lexicon.uni-koeln.de/scans/MWScan/MWScanpdf/mw0238-audbhaTa.pdf)

The locally served Noto subset was expanded to the actual strings. Its official
source, bytes, hash and OFL are recorded in font-sources.json. No runtime Google
request is introduced.

The preserved Reflection Bench, Air → Capture and Privacy Pi route study are
visible between PCB and story. Browser checks passed at 1440, 768, 390 and 320px:
correct controls, finite timelines, primary/secondary ownership, names, no
horizontal overflow, reduced motion and no-JS figures. Astro check: zero errors
and warnings. Production build: 38 pages.

## Static previews and offset Lab

All six primary Made entries have source-based static previews. Nirvanagni and
LoRaPwn prints were captured from their existing drawings (16,362 and 5,570 bytes);
Ginti renders the shared real counting example as HTML. No preview mounts an
instrument or fetches PCB geometry/audio. Additional work remains text-led.

Lab uses left/right/left specimens with 720/640/720px caps, a 48px final inset on
wide screens, and a single full-width sequence on phones. Browser checks passed
at 1440, 768, 390 and 320px plus no-JS Made. Capture images warm lazy content and
omit the fixed optical overlay only while stitching full-page review evidence.

## Playback feedback

Players retain native media and shared sound ownership. They now expose honest
loading/playing/paused/error states, cancellable pending playback and retryable
errors. The playhead follows currentTime with one frame loop for the visible
playing player; bar/time labels remain event-driven. Frames stop offscreen,
paused, ended, hidden, reduced-motion or disposed. Controls crossfade and respond
to presses with the existing 180ms token. No analyser, fake equalizer, eager media
fetch or additional audio engine is introduced.

Browser checks passed at four widths, including real held song responses,
load cancellation, failed-response retry, rapid toggles, seeking, ownership,
offscreen/hidden suspension, reduced motion and native no-JS controls. Type check:
zero errors/warnings. The delayed-media fixture matches songs as well as Oddity
clips, so failure injection actually holds the requested recording.

## Research delivery and PDF quality

CableScope is labelled manuscript; Slipper Zero camera-ready paper; LoRaPwn
research report. Titles and authors come from the supplied PDFs. Summaries explain
questions and approach without adding numerical results or publication claims.
The paper jump appears only when a document exists. Public copies are explicit
/papers/<project-id>.pdf assets; original input files remain untouched.

CableScope: 17,227,536 → 6,933,254 bytes. Only the two 2816×1536 raster figures
were re-encoded, at JPEG quality 98 with no chroma subsampling or downsampling.
This is not a lossless re-encoding. All seven pages retain identical extracted
text and page boxes. Six pages render pixel-identically at both 72 and 144dpi;
only the page with those figures differs, with per-channel whole-page RMS below
0.24. Side-by-side visual inspection at 100%/200% found clear schematic labels,
board markings and captions. See discovery-depth/pdf-quality.json and the two
comparison images. The original source SHA remains unchanged. Slipper Zero and
LoRaPwn public copies are byte-identical to the supplied originals.

Browser checks passed at four widths: meaningful research sections, accurate
sizes/page counts, no PDF requests on initial load/scroll/hover, no embeds,
no-JS links and a retained DOI link. Direct PDF responses have correct MIME,
size and manifest hashes. CI checks bytes/hashes, without requiring Python,
Poppler or the private source folder.

## Final local verification — 28 October 2026

The complete required gate passed: 141 unit tests, zero type errors/warnings
(31 existing/non-blocking hints), production build of 38 pages, and 854 verified
local links/assets. The four focused depth suites passed at 1440, 768, 390 and
320px. The broader ten-project suite passed all four widths, including repeated
mounting, primary/secondary ownership, reduced motion, hidden tabs, no-JS and
injected controller/asset failures. Existing production smoke and UI suites
passed audio/seek/handoff, hidden-tab stop, no prefetch, Memory expansion,
Audbhida entry/return, Back/Forward, touch and eight responsive widths.

The homepage source, optics, moonwater, music-box controller, hosting and CI
workflow are unchanged. The expanded local name font has a new URL query so a
previously cached subset cannot omit the new characters. No browser downloads
or performance tooling were added to CI.

### Loading comparison

Baseline: deployed commit `2a97ebd0697b8ad72c9cc0059737a89d857050bb`, built
locally in an isolated ignored folder. Three alternating cold-cache runs per
variant/route/device in installed Edge. Desktop: 1440×900 unthrottled. Mobile:
390×844, 4× CPU, 100ms latency, 1.6Mbps download. No concurrent browser tests
or builds ran during measurement. Values below are median LCP in milliseconds.

| Route | Desktop baseline → PR | Throttled mobile baseline → PR |
| --- | ---: | ---: |
| `/` | 264 → 268 | 1808 → 1772 |
| `/made/` | 204 → 260 | 1508 → 1576 |
| `/lab/` | 212 → 224 | 1548 → 1672 |
| `/made/cablescope/` | 200 → 260 | 1364 → 1628 |
| `/sound/` | 280 → 272 | 1968 → 1968 |

Made and Lab add no initial JavaScript. CableScope adds 2,553 bytes of initial
JavaScript for the restored causal study; its total initial response bodies
increase by 11,783 bytes, including text and the expanded font. Sound adds 605
bytes of initial JavaScript. The shared name font grows by 6,212 bytes. The two
new stills total 21,932 bytes and remain lazy on Made. PDFs and recordings are
never fetched on initial load; dedicated paper checks also verify no PDF fetch
on scrolling or hovering. Interactive PCB geometry still waits for a state click.

The largest measured mobile change is CableScope (+264ms LCP); this is a visible
tradeoff for restoring the explanation, not a performance improvement claim.
Home and Sound remain essentially unchanged in these runs. Maximum measured
layout shift is 0.00068 on desktop Sound and zero on the other measured routes.
Finite studies and hardware do not render at rest. Player frames run only for
the visible playing recording and stop under the lifecycle conditions above.

These are local laboratory results, not field Core Web Vitals, a Lighthouse
score, or evidence of universal sub-second loading. Browser event timing here
is not a field INP measurement. Native Safari/iOS, Firefox, real low-end hardware
and actual network/CDN cold starts remain untested. Full conditions and samples:
[performance.json](discovery-depth/performance.json).

### Review captures

Before/after captures use the baseline above, warm lazy images, and omit the
fixed optical overlay only for stitched full-page images. Actual viewport
captures retain the optics. The product's optics remain unchanged.

- [Made desktop](discovery-depth/after-made-1440.webp) / [before](discovery-depth/before-made-1440.webp)
- [Made mobile](discovery-depth/after-made-390.webp) / [before](discovery-depth/before-made-390.webp)
- [Lab desktop](discovery-depth/after-lab-1440.webp) / [before](discovery-depth/before-lab-1440.webp)
- [Lab mobile](discovery-depth/after-lab-390.webp) / [before](discovery-depth/before-lab-390.webp)
- [CableScope desktop](discovery-depth/after-made-cablescope-1440.webp) / [before](discovery-depth/before-made-cablescope-1440.webp)
- [CableScope mobile](discovery-depth/after-made-cablescope-390.webp) / [before](discovery-depth/before-made-cablescope-390.webp)
- [Sanskrit name note](discovery-depth/name-nirvanagni.webp)
- [Playing waveform](discovery-depth/sound-playing.webp)

Release approval: Himu cleared the original PR-only hold on 28 October 2026,
authorizing merge and publication after the final verified refinement.

## Slipper Zero publication hierarchy — 28 October 2026

At Himu's request, the closing research section now leads with the published
conference paper and IEEE Xplore/DOI links, then offers a clearly separated
free author copy of that same paper. The supplied local asset remains labelled
as the camera-ready version; its bytes and hash are unchanged. The publication
paragraph was moved out of the earlier story to keep this information together.
Crossref's primary DOI record confirms publisher IEEE, GCWOT 2024 and Málaga,
Spain (conference 25–27 September 2024):
https://api.crossref.org/works/10.1109/GCWOT63882.2024.10805625 .
The PDF browser suite verifies publication-before-copy order, both external
links, no-JS access, no prefetch and all four responsive widths.

## Final preview composition pass — 28 October 2026

This follow-up supersedes the earlier offset-Lab composition above. Lab returns
to two columns, with Inside Audbhida below Audbhida, and stacks below 650px.
Audbhida now uses the existing authored `/images/audbhida-ink.webp` print
(600×450, 2,330 bytes) rather than a live canvas that starts nearly empty.
Its ordinary link works without JavaScript; enhanced keyboard entry, Escape
and return to Lab keep the existing shared immersive experience. Home remains
unchanged. Neither the dedicated artworks nor their controls were modified.

Made retains the editorial rows and original model materials. Consistent
preview space and a modest PCB enlargement balance their visual weight;
Nirvanagni's still was recomposed from the actual camera and head drawing.
Ginti retains its terminal surface and LoRaPwn its layer drawing. No universal
box, new background, running controller or decorative motion was added.

The preview suite passes at 1440, 768, 390 and 320px, including no horizontal
overflow, six static Made previews, a decoded Audbhida image without a live
garden, no-JS links, visible native focus and keyboard immersive entry/return.
Updated desktop/mobile Made and Lab captures are linked in Review captures.
The requested broader phone performance work is deferred until after this
visual pass, per Himu's ordering; no new speed claim is made here.

## Footer contact — 28 October 2026

Removed the duplicate “say hello” links from Home's personal closing and About's
link group. The shared footer retains the original label and approved address.
The personal copy and other links remain. Browser checks at 1440, 768, 390 and
320px confirm exactly one mailto link on each page, located in the footer, and
no horizontal overflow. The production build passes.

## Final phone performance review

The [updated review](mobile-performance-review.md) supersedes the earlier
pre-composition performance numbers for the final page. It includes five-route
comparisons, phone scrolling, network and accessibility evidence, limits and
prioritized follow-ups. No additional visual effects, runtime changes, hosting
configuration or CI browser steps were introduced.

## LoRaPwn final refinement and publication approval — 28 October 2026

The latest review leaves the existing design and content intact. The Made
preview now labels the actual research-access layers and shows the existing
radio sweep, using STACK_LAYERS/symbolRamp server-side. It adds no client
controller, image request or running animation. The older raster remains
preserved as source material. The preview explicitly identifies itself as
a schematic of research access, not a hardware stack.

The interactive study keeps its select, SF controls, research/measurement
qualifications and numeric results. Layer labels make the cutaway readable.
A native Replay symbol button follows the existing sweep once, with SF7/8/9
visual durations in the same 1:2:4 ratio as the actual 1.024/2.048/4.096ms
symbol times at 125kHz. The visible explanation states that replay is slowed.
There is no autoplay or loop. Existing ownership/lifecycle handling settles
the replay offscreen, hidden, immersive, reduced-motion or on disposal.

Browser checks pass at 1440, 768, 390 and 320px: native keyboard selection,
readouts, finite replay, offscreen cancellation, no horizontal overflow,
reduced-motion and no-JS diagrams. [Desktop preview](discovery-depth/lora-preview-1440.webp),
[phone preview](discovery-depth/lora-preview-390.webp),
[desktop study](discovery-depth/lora-study-1440.webp),
[phone study](discovery-depth/lora-study-390.webp).

Himu explicitly authorized publishing after this pass. The PR description and
current SPEC hold are cleared deliberately; merge follows passing checks.
Domains, hosting, analytics and the main-only publication workflow stay unchanged.
