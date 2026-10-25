# Anatomy sources used by Inside Audbhida

All donor material below is MIT licensed. Retain the adjacent LICENSE with
copies of this directory and with substantial adaptations. Copyright (c) 2026 Ryan.
The community authors and original paths are recorded below; their individual
figure.json files were checked for license overrides on 25 October 2026.

## Included code

- @entity / [Film Projector](https://github.com/wheresryan22/anatomy-community/blob/main/figures/entity/film-projector/src/build.mjs),
  blob `2255e426408bdb6d35aef625a0a2babb1933a3f3`: `left`, `arc` and the
  distance/radius transport relationship are adapted as `pulleyTangents`,
  `circularArc`, the closed belt and the six-to-one paper drive. Only the fixed
  feed-wheel geometry is used; the donor's film model and clock are excluded.
- @lior-pesoa / [Enigma I](https://github.com/wheresryan22/anatomy-community/blob/main/figures/lior-pesoa/enigma-i/src/build.mjs),
  blob `bb7ab0f9adb0a5fe3c789eb8dd5030b22ffa2498`: opaque case/deck segments,
  recessed compartment construction and `ringPoint`/facing projection are
  adapted to the cutaway body and moving drum register. Its exponential key
  response agrees with the Debounce input follower below. No cipher UI is used.

- Ryan / [Anatomy](https://github.com/wheresryan22/anatomy): `kit/iso-kit.ts`,
  `kit/iso-kit.mjs` and `kit/lathe.mjs`, supplied by the installed Anatomy skill.
  The compiled core and lathe are unmodified copies. The drum, end plates,
  bearings, collars and lane rings use `lathe` and `frameAlong` directly.
  Installed-source SHA-256 identities: `iso-kit.mjs`
  `6d3ecc725d30c3b0346da309cf61dfa5a65017c23620bbd4093009d4fb104018`;
  `lathe.mjs`
  `a4e7e974b1a37e603ad2b76363b6f9815cc101dfff0ad277a5d4e8f1dc56fccb`.
- @nader0913 / [Geneva drive](https://github.com/wheresryan22/anatomy-community/blob/main/figures/nader0913/geneva-drive/src/scene.mjs),
  blob `72cef7c5cc129d6fc888a4f7dab8b7099ffc6f36`: the `kinematics` pin/slot
  angular relation is adapted in `donor-motion.ts` for the reseed index.
- @entity / [Polaroid](https://github.com/wheresryan22/anatomy-community/blob/main/figures/entity/polaroid-camera/src/build.mjs),
  blob `f6627211aeaae61b754315e1c6c63d2b5b0ec67d`: `sm` and `env` become the
  bounded interpolation and attack/decay helpers in `donor-motion.ts`.

## Model and choreography adaptations

- Ryan / [Debounce](https://github.com/wheresryan22/anatomy-figures/blob/main/dist/chunks/chunk-B3KIKEHP.js),
  blob `d7029ede09932bd567220e0096ecebba00d1e22d`: time-to-angle recording,
  separate pin stems/heads and front/back occlusion. `score.ts` and `figure.ts`
  extend that circular medium into four lanes around a horizontal barrel.
- @entity / [Jukebox](https://github.com/wheresryan22/anatomy-community/blob/main/figures/entity/jukebox/src/build.mjs),
  blob `f2c29f4225fcfe5b698803ea9b25008be1c09bac`: sequential mechanical phases
  and deferred state installation are adapted for the reseed controller.
- @DanielJ06 / [Typewriter](https://github.com/wheresryan22/anatomy-community/blob/main/figures/danielj06/typewriter/src/live.js):
  anticipated loading, release/strike and incremental paper motion informed the
  event pose. @nader0913's lever escapement informed the locked rest state.
- @entity / [Walkman](https://github.com/wheresryan22/anatomy-community/blob/main/figures/entity/walkman-cassette/src/build.mjs):
  transport-distance/radius coupling is used for the paper rollers.

The donor figures' independent clocks, idle tours, dashboards and generated
pages are not included. Audbhida's original events, sound engine, consent and
garden remain authoritative. Geometry and the physical four-bar mechanism are
specific to this instrument.
