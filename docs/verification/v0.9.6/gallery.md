# v0.9.6 screenshot gallery

Captured in installed Edge/Chromium on Windows. All imagery is existing verified
site material. No accelerated clock or forced bloom was used. Transition timings
are approximate wall-clock targets from activation, including screenshot overhead.
The final timing sequence reuses the originally fresh Home seed 20EB after the
title-deadline fix. Performance/seed diagnostics are in [metrics](after/metrics.json).

## Before and after

| Merged v0.9.5 | v0.9.6 |
| --- | --- |
| ![Before hero](before/hero.png) | ![After hero](after/hero.png) |
| [Sound before](before/sound-desktop.png) | [Sound after](after/sound-desktop.png) |
| [Lab before](before/lab-desktop.png) | [Lab after](after/lab-desktop.png) |
| [Audbhida before](before/signal-desktop.png) | [Mature Audbhida after](after/entry-60000ms.png) |

## Normal site

![Normal route sheet](after/normal-sheet.jpg)

| Required state | Capture |
| --- | --- |
| Home desktop | [Home desktop](after/home-desktop.png) |
| Home mobile | [Home mobile](after/home-mobile.png) |
| Hero glyph signature | [Hero glyph signature](after/hero.png) |
| Home Lab section | [Home Lab section](after/home-lab.png) |
| About desktop | [About desktop](after/about-desktop.png) |
| Notes desktop | [Notes desktop](after/notes-desktop.png) |
| Made desktop | [Made desktop](after/made-desktop.png) |
| Sound desktop | [Sound desktop](after/sound-desktop.png) |
| Sound mobile | [Sound mobile](after/sound-mobile.png) |
| Track stopped | [Track stopped](after/track-stopped.png) |
| Track playing | [Track playing](after/track-playing.png) |
| Drawer default | [Drawer default](after/drawer-desktop.png) |
| Drawer deep link / open recording | [Drawer deep link / open recording](after/drawer-deeplink.png) |
| Lab desktop | [Lab desktop](after/lab-desktop.png) |
| Lab mobile | [Lab mobile](after/lab-mobile.png) |
| Afterimage initial | [Afterimage initial](after/afterimage-initial.png) |
| Afterimage after interaction | [Afterimage after interaction](after/afterimage-interaction.png) |
| Afterimage no-JavaScript | [Afterimage no-JavaScript](after/afterimage-no-js.png) |
| Afterimage reduced motion | [Afterimage reduced motion](after/afterimage-reduced.png) |

## Canvas handoff and artwork

| Before activation | ~150 ms |
| --- | --- |
| ![Live portal](after/portal.png) | ![150 ms](after/entry-150ms.png) |

| ~500 ms | ~900 ms / identity |
| --- | --- |
| ![500 ms](after/entry-500ms.png) | ![900 ms](after/entry-900ms.png) |

| ~1800 ms / title completely gone | 60 seconds |
| --- | --- |
| ![1800 ms](after/entry-1800ms.png) | ![60 seconds](after/entry-60000ms.png) |

| Additional state | Capture |
| --- | --- |
| 10 seconds | [10 seconds](after/entry-10000ms.png) |
| Tune open | [Tune open](after/tune.png) |
| Info open | [Info open](after/info.png) |
| Mobile initial | [Mobile initial](after/mobile-initial.png) |
| Mobile 30 seconds | [Mobile 30 seconds](after/mobile-30s.png) |
| Reduced motion | [Reduced motion](after/reduced-motion.png) |
| Authored Sound 73F2 portal | [Authored Sound 73F2 portal](after/sound-73F2-portal.png) |
| Authored Sound 73F2 entered / 10s | [Authored Sound 73F2 entered / 10s](after/sound-73F2-10s.png) |

## Seeds

Four ordinary random routes are shown without reselection. Dense/sparse settings
are explicit comparison cases, not a changed public default. The Home seed 20EB
is another ordinary fresh seed; Sound remains authored 73F2.

![Seed comparison](after/seed-sheet.jpg)

| Case | Seed / palette | 10s | 60s |
| --- | --- | --- | --- |
| random-1 | 79AC / mint-rose | [10s](after/random-1-10s.png) | [60s](after/random-1-60s.png) |
| random-2 | C381 / moss-cobalt | [10s](after/random-2-10s.png) | [60s](after/random-2-60s.png) |
| random-3 | 60D3 / chlorophyll-pink | [10s](after/random-3-10s.png) | [60s](after/random-3-60s.png) |
| random-4 | 1734 / chlorophyll-pink | [10s](after/random-4-10s.png) | [60s](after/random-4-60s.png) |
| dense / density 5, growth 3, entropy .85 | 8C31 / moss-cobalt | [10s](after/dense-10s.png) | [60s](after/dense-60s.png) |
| sparse / density 1, growth 1, entropy .15 | A19C / blue-lavender | [10s](after/sparse-10s.png) | [60s](after/sparse-60s.png) |

## Eight responsive sizes

![Home responsive](after/responsive-home.jpg)

![Sound responsive](after/responsive-sound.jpg)

![Artwork responsive](after/responsive-art.jpg)

| Viewport | Home | Sound | Lab | Drawer | Audbhida |
| --- | --- | --- | --- | --- | --- |
| 320x568 | [home](after/responsive-home-320.png) | [sound](after/responsive-sound-320.png) | [lab](after/responsive-lab-320.png) | [drawer](after/responsive-drawer-320.png) | [art](after/responsive-art-320.png) |
| 360x800 | [home](after/responsive-home-360.png) | [sound](after/responsive-sound-360.png) | [lab](after/responsive-lab-360.png) | [drawer](after/responsive-drawer-360.png) | [art](after/responsive-art-360.png) |
| 390x844 | [home](after/responsive-home-390.png) | [sound](after/responsive-sound-390.png) | [lab](after/responsive-lab-390.png) | [drawer](after/responsive-drawer-390.png) | [art](after/responsive-art-390.png) |
| 430x932 | [home](after/responsive-home-430.png) | [sound](after/responsive-sound-430.png) | [lab](after/responsive-lab-430.png) | [drawer](after/responsive-drawer-430.png) | [art](after/responsive-art-430.png) |
| 768x1024 | [home](after/responsive-home-768.png) | [sound](after/responsive-sound-768.png) | [lab](after/responsive-lab-768.png) | [drawer](after/responsive-drawer-768.png) | [art](after/responsive-art-768.png) |
| 1280x800 | [home](after/responsive-home-1280.png) | [sound](after/responsive-sound-1280.png) | [lab](after/responsive-lab-1280.png) | [drawer](after/responsive-drawer-1280.png) | [art](after/responsive-art-1280.png) |
| 1440x900 | [home](after/responsive-home-1440.png) | [sound](after/responsive-sound-1440.png) | [lab](after/responsive-lab-1440.png) | [drawer](after/responsive-drawer-1440.png) | [art](after/responsive-art-1440.png) |
| 1920x1080 | [home](after/responsive-home-1920.png) | [sound](after/responsive-sound-1920.png) | [lab](after/responsive-lab-1920.png) | [drawer](after/responsive-drawer-1920.png) | [art](after/responsive-art-1920.png) |

Full-size images are linked above. All overflow checks are false; UI verification
also tests popup geometry, native no-JS audio, focus targets and touch input.
Safari and physical-device sound/visual review remain manual.
