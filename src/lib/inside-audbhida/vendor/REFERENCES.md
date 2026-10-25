# Anatomy sources used by Inside Audbhida

All donor material below is MIT licensed. Retain the adjacent LICENSE with
copies of this directory and with substantial adaptations. Copyright (c) 2026 Ryan.
The community authors and original paths are recorded below; their individual
figure.json files were checked for license overrides on 25 October 2026.

## Included code

- Ryan / [Anatomy](https://github.com/wheresryan22/anatomy): `kit/iso-kit.ts`,
  `kit/iso-kit.mjs` and `kit/lathe.mjs`, supplied by the installed Anatomy skill.
  The compiled core and lathe are unmodified copies. The drum, end plates,
  bearings, collars and lane rings use `lathe` and `frameAlong` directly.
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
