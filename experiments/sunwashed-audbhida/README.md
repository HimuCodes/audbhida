# Under the canopy — passive local study

Run from the isolated worktree with `npm run dev -- --port 4385`, then open
http://127.0.0.1:4385/experiments/sunwashed/index.html.

This revision follows Himu's request for a passive scene closer to Farayan's
Dappled Light / Garden presentation. Original generated foliage and grass,
three soft canopy-shadow planes, warm sunlight and cool ambient light.
No pointer, touch, or keyboard reactions; no visible playback/seed controls.
The canvas does not take focus or intercept touch scrolling. Slow wind runs
continuously, with no 90-second stop. Reduced motion displays a still; hidden
tabs suspend rendering. No sound or external runtime requests.

The renderer uses dependency-free WebGL soft-shadow approximation, not ray
tracing. Canvas2D generates the local materials at startup. No reference code
or media is embedded. A local poster covers no-JavaScript/no-WebGL cases and
context loss. Installed dependencies are shared with the original checkout.

This remains an isolated experiment, excluded from production builds. PR #4,
production signal/audio/topology, dependencies and deployment are untouched.
Legacy input/botany/optics/fixture modules remain in the folder but are not
loaded by this passive page. The inspection-only window.sunwashedStudy hooks
support reproducible captures, and are not bound to visitor input.

Validation:
- `node experiments/sunwashed-audbhida/tools/capture.mjs`: offline captures,
  seed/time repeatability, mobile layout, reduced motion, hidden tabs, no sound,
  and no-JavaScript fallback. Fixture metadata is historical, not visible nodes.
- `node experiments/sunwashed-audbhida/tools/check-light.mjs`: visible wind,
  no mouse/key response, no scene controls, GL errors and context-loss fallback.
Set BROWSER_PATH to a local Chromium/Edge executable if required.

Review images are in review/. Visual approval remains open.

Motion revision: stronger multi-frequency canopy sway and subtle grass movement. Removed the pale foreground silhouette overlay, reduced flower density and highlights, and lowered grain contrast.

Palette revision: neutral whitish sunlight, lifted sage shadows, restrained saturation and milky highlights following Himu's supplied reference. Wind remains unchanged.

Final small refinement: removed clover and flower specks, slowed wind to 72% of its prior speed, and restored more green to the grass while retaining soft whitish sunlight.
