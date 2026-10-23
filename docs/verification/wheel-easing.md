# Subtle mouse-wheel easing

Branch: `codex/subtle-wheel-easing`, based on merged main `bd60e34`.

Only recognizable coarse wheel steps receive a short, time-based easing.
Movement starts in the input handler; the remainder resolves in display-timed
frames, with a 240ms maximum tail after the final event. Pixel-mode distances
are preserved; integer line-mode distances use the document line height.
Direction reversal discards the remaining movement in the old direction.
The page uses real window scrolling, so links, focus, browser history and the
existing dynamic lens observe actual scroll positions. There is no wrapper
transform, scroll library, renderer change or persistent animation loop.

Fine and ambiguous pixel gestures stay native. WheelEvent does not reliably
identify mouse versus trackpad: this conservative heuristic recognises 100/120px
multiples and integer line steps, so unusual mice may keep native behavior and
some hardware can produce indistinguishable inputs. See the
[MDN wheel-event reference](https://developer.mozilla.org/en-US/docs/Web/API/Element/wheel_event).
Touch, keyboard, modified gestures, nested scrolling, form controls and immersive
views retain normal behavior. Reduced motion removes the non-passive wheel
listener. Lifecycle changes cancel unfinished easing at the actual position.

`pnpm test:wheel` exercises intermediate/terminal positions, monotonic movement,
line steps, fine input bypass, modifiers, nested scrollers, cancellation,
programmatic jumps, reverse input, repeated route mounts, Back, immersive route
exclusion, preference changes, coarse-pointer mobile, no-JS and idle cleanup.
The final check observes zero new requestAnimationFrame calls while Notes rests.

A short real-wheel sequence over the live homepage recorded 72 frame intervals,
with p95 16.7ms on installed headless Edge. This is a small main-thread pacing
sample on this host, not proof of 120Hz rendering or physical-device performance.
Detailed local output: `.verification/wheel/results.json`.

The static gate and existing immersive-experience regression are run separately.
The local preview is the place to judge the subjective feel with the owner's
actual mouse; synthetic events cannot establish that judgment.

Validation completed: `pnpm verify` passes (102 tests, zero Astro errors/warnings,
31 pages and 619 links/assets). The immersive experience regression passes
Canvas/garden continuity, trusted sound, interruption, repeated entry,
Back/Forward history, mobile, reduced motion and no-JS identity.
