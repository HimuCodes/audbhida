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


## Musical form revision — 20 November 2026

The first song mapping blended all six bands continuously, often leaving a
similar field throughout a song. The revised response accumulates spectrum,
brightness, energy and onset changes, selects contrasting forms with recent-form
and repetition avoidance, and transitions about 95% in one second. Forms have
at least three seconds to develop; quiet sustained input does not advance them
on a timer. A short release and restrained tangential sliding help persistent
grains redistribute without respawning or changing the particle count.

- All 171 unit tests pass, including steady tone stability, several forms from
  one dominant rhythmic band, within-band spectral change, deterministic replay,
  silence retention and nodal convergence after six successive form changes.
- Astro check: zero errors/warnings (45 existing hints). Production build:
  40 pages. Full static gate and content/link integrity passed before the last
  movement refinement; the production build and all unit tests were rerun after it.
- Final song browser suite passes desktop, mobile and reduced motion, actual
  WAV playback, source switching, stereo analysis, pause/seek, muted visuals,
  replacement/disposal, unsupported media, visibility/offscreen suspension,
  completion, URL release and no uploads/external requests.
- A continuous 24-second original rhythmic fixture stays in the low-mid band
  but produces at least four distinct forms. Captures below are actual Canvas
  output at 3, 11 and 19 seconds; they are not reconstructed previews.
- Desktop/mobile captures were visually reviewed. Physical-device frame rates
  and codec support across every browser are not claimed.

![Rhythmic study at three seconds](resonance-song/journey-3s.png)
![The same grains at eleven seconds](resonance-song/journey-11s.png)
![The same grains at nineteen seconds](resonance-song/journey-19s.png)

Review this phase with personal music before proceeding to botanical growth.
