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
