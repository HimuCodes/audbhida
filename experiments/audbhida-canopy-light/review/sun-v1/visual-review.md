# Canopy light review

Reviewed the refreshed `sun-all.png`, `effects-comparison.png`, six-seed desktop/mobile sheets, and breeze poses against the approved canopy composition. The softened full-resolution source now reads as a warm sun behind the upper-right leaves; its halo stays local and the sky retains its blue field. The aperture streaks are visible at full composition scale, but remain quiet enough to preserve the open center. No material attachment, seed consistency, or mobile framing regression stood out.

The source is still the brightest, most graphic detail, especially against the copper leaves. The halo and bloom are easier to distinguish in the comparison sheet than in the full scene. This is a stylized botanical canopy rather than a photoreal foliage study. The screenshots do not establish physical-phone frame rate or cross-device GPU behavior.

## Verification

The final all-phase Edge WebGL run passed **42/42 checks** at `2026-10-20T14:45:35Z`:

- All six approved seeds retained byte-identical wood and leaf geometry. Zero-wind rendering remained pixel-identical to the approved poster; seeded poses replayed exactly, and nonzero wind moved attached branches and leaves.
- Sun, rays, and lens flare toggled independently and restored the exact baseline. A clear-sky shader fixture measured 632,752 changed-pixel intensity on the eight spoke directions versus 15,471 off-axis; the blocked-source ordinary-wood and fine-wood fixtures each produced zero changed pixels, with the adjacent sky clear.
- The clear-sky fixture records actual toggle bounding boxes, sampled before/after RGB, and source-center RGB in framebuffer coordinates in `checks-all.json`; halo and bloom are compared with the sun source held on.
- Paused time and effective wind stayed fixed while hidden and offscreen; compositor screenshots matched exactly before hiding, while hidden, and after returning onscreen. The paused `A104` seed remount’s first presented screenshot matched an explicit redraw and a reload, pixel for pixel. A fresh 640 × 465 renderer’s first posed WebGL frame also matched its repeated render and differed from an empty-sky fixture by 118,303 pixels, confirming geometry was present on its first draw. Resume matched the smoothstep easing curve.
- Desktop solar, pose, and motion additions were 3,542,010 bytes (3.38 MiB), with estimated total GPU use 57,440,162 bytes (54.78 MiB). At DPR 3, compact output reached 640 × 465; additions were 1,610,010 bytes (1.54 MiB), with estimated total GPU use 20,596,786 bytes (19.65 MiB). Both stay within their 4/2 MiB additions and 64/32 MiB total budgets.
- The verifier recorded no page errors or external requests. Reduced-motion, 30 fps cap, resource disposal, and silent playback checks passed.

Machine-readable results: [`checks-all.json`](checks-all.json) and [`checks-optics.json`](checks-optics.json). The direct-render image is [`first-posed-frame.png`](first-posed-frame.png); the paused remount’s first frame and explicit redraw are [`paused-seed-first-frame.png`](paused-seed-first-frame.png) and [`paused-seed-explicit-redraw.png`](paused-seed-explicit-redraw.png). These are browser-based WebGL and deterministic behavior checks; GPU estimates exclude driver overhead.
