# Resonance — hybrid vibration review

20 November 2026. codex/resonance-hybrid, based on PR #25. The flower still
review remains separate on codex/audbhida-botanical-flowers (PR #26).

The field combines 55% evolving musical form with 45% frequency-selective modal
response. Six cached Lorentzian power kernels feed attack/release envelopes;
low envelopes ring longer than high ones. The lowest analysis band extends to
20Hz. Bass adds broader grain displacement and longer hops; treble contributes
finer disturbance and shorter flight. The same grains survive every transition.

These are illustrative, chosen resonances, not measured eigenfrequencies of
a particular metal plate. Modal envelopes and stochastic grain hopping do not
constitute a full elastic-wave or granular collision solver. Musical shape
variation intentionally remains part of the artwork.

Verification:
- 174 unit tests pass: sub-bass/treble selectivity, ringing decay, bounded and
  normalized hybrid fields, deterministic replay, bass/treble hop differences,
  silence retention, node convergence and continued musical form diversity.
- Type check: zero errors/warnings, 45 existing hints. Production build and
  static integrity pass: 40 pages, 873 local links/assets.
- Actual WAV playback suite passes desktop/mobile/reduced motion, at least four
  forms in a continuous rhythmic passage, opposite-phase stereo, pause/seek,
  mute, source switching, file replacement/disposal, invalid media, visibility,
  offscreen pause and no uploads/external requests. Counts stay 7,000/4,000;
  density-aware rendering remains capped at 2x.
- Desktop DPR2 headless timing, normal CPU speed: p95 RAF callback work 7.9ms,
  versus the earlier 8.6ms result with the same fixture/configuration. Treat the
  small difference as timing noise, not a speedup claim. p95 RAF interval was
  33.3ms; simulation/drawing target 30Hz. Physical-device performance is unverified.
- Actual Canvas captures at seven and nineteen seconds were visually reviewed.

Pause freezes the drive; silence freezes field weights and decays vibration.
Seeking clears old modal ringing/transient detection, preserving particle state.
Volume/mute still affect listening after analysis. Reduced motion retains the
explicit Update pattern action.

![Hybrid field at seven seconds](resonance-hybrid/journey-7s.png)
![Same grains at nineteen seconds](resonance-hybrid/journey-19s.png)
