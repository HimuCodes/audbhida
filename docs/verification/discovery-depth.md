# Naming notes and restored studies — 27 October 2026

Baseline: 2a97ebd. This iteration stops at a PR; no merge or deployment is authorized.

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
