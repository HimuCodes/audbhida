# Resonance song review

20 November 2026. Branch: codex/resonance-song, based on the combined Lab work
in PR #24. This pass adds browser-local song playback and spectral sand response.

- Required static gate: 167 unit tests pass; Astro check reports zero errors and
  warnings; production build and 40-page link/content integrity pass.
- Song browser checks: actual synthetic WAV playback on desktop (1280 x 900),
  mobile (390 x 844), and reduced motion. Bass and air passages produce distinct
  responses; opposite-phase stereo remains visible. Selection does not play or
  create an AudioContext; source changes reuse one context. Pause, seek, volume,
  mute, replacement, invalid media, URL revocation, disposal, track completion,
  visibility and offscreen suspension pass. No uploads or external requests.
- Existing Lab checks: Sunprint history/controls and PNG export, secondary tone
  presets/sequence/audio/export, keyboard controls and no-JS fallbacks pass.
- Production site smoke and Memory lifecycle checks also pass.
- Captures show the real Canvas renderer responding to an original synthetic
  frequency passage fixture. Test audio stays in ignored .verification/ only.
- Physical plate accuracy, cross-browser codec parity and physical-device frame
  rates are not claimed. Seeking preserves current grains rather than replaying
  earlier sand history. The static tone fallback remains available without JS.

## Desktop

![Song mode on the metal plate](resonance-song/desktop.png)

## Mobile

![Mobile song chooser, plate and playback controls](resonance-song/mobile.png)
