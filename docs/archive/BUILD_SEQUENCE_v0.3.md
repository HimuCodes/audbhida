# Build Sequence — v0.3

This sequence is intentionally designed to prevent the generative feature from swallowing the personal website.

## Milestone A — quiet homepage

Build only:
- nav;
- intro;
- lately;
- transmissions;
- two project surfaces;
- one writing interruption;
- lab teaser;
- drawer teaser;
- footer.

No audio. No Canvas.

Acceptance: the homepage already feels like a real person lives there.

## Milestone B — artifacts

Build:
- Ginti terminal;
- Nirvanagni tracker;
- one sound player.

Acceptance: each has a distinct interaction, and none looks like a component-library demo.

## Milestone C — glyph renderer

Implement the first six glyphs in SVG/Canvas:
- Pulse;
- Anchor;
- Packet;
- Gate;
- Body;
- Echo.

Acceptance: they are recognizable at 16, 24, and 64px and still work monochrome.

## Milestone D — Signal Field visual-only

Build deterministic seeded events and score rendering without sound.

Acceptance:
- seed is repeatable;
- entropy smoothly moves score→bloom;
- field is compelling for at least 60 seconds;
- nothing looks like a generic particle background.

## Milestone E — sound

Add Pulse and Body first.
Then Grain and Air.

Acceptance:
- visible event and audible event are clearly the same event;
- audio can run three minutes without feeling like random beeps;
- mute/unmute is flawless.

## Milestone F — homepage trace

Expose only a tiny fragment of the engine on `/`.

Acceptance: homepage still feels 60% quiet even with signal enabled.

## Milestone G — lab + drawer accumulation

Create simple authoring path for new experiments and scraps.

Acceptance: adding a new transmission or drawer item takes minutes, not a redesign.
