# Homepage Wireframe — `hey.himu.me`

Status: **v0.3 / layout lock candidate**

The homepage is a living document, not a portfolio index. It must work as plain HTML before any signal effects are enabled.

## Global frame

Desktop target:
- page max width: `1280px`;
- main reading column: `620–700px`;
- optional instrumentation rail: `160–220px`;
- outer padding: `clamp(24px, 5vw, 72px)`;
- default background: warm ivory;
- default text: graphite;
- no full-bleed hero media;
- no sticky side navigation on first version.

Mobile target:
- one primary column;
- 20–24px outer padding;
- instrumentation collapses below or disappears;
- all hover-only information has a tap/focus equivalent.

---

# 0. Navigation

Keep navigation almost invisible.

```text
himu                                  made   notes   sound   lab   •
```

Rules:
- `himu` returns home;
- `•` opens a small utility popover with `drawer`, `about`, `github`, `email`;
- no pill-shaped nav container;
- no animated dock;
- active state is typographic or a tiny mark, not a filled tab.

---

# 1. First viewport — person first, system second

Approximate composition:

```text
himu                                  made   notes   sound   lab   •



I build systems, write things down,
and make a little noise.


lately
learning     embedded rust
making       small generative loops
listening    [current record]
thinking     mystery might be a feature


                                             ───────•──╮
                                             73.42 hz  ╰──
                                             signal muted


                                              scroll ↓
```

The signal trace is deliberately secondary. It should be possible to miss it.

### First interaction

Hover/focus/tap the trace:

```text
73.42 hz
listen ↗
```

Clicking `listen` enables audio and produces one gentle event. Do not launch the full instrument here.

### First viewport acceptance test

A screenshot with JavaScript disabled should still look complete.

---

# 2. Recent transmissions — evidence of current life

Not cards. A loose chronological stream.

```text
transmissions                                      09 oct 2026

trying to make a generative system repeat itself
long enough that the mutation actually matters.
                                                    note →

                          [real desk photograph]
                          patch cables / minilab / notebook

made this last night
Ginti
$ ginti notes.txt
words       2814
lines        422
                                                    open →
```

Use dates sparingly. The intent is to make the site feel recently inhabited.

Transmission types may include:
- one paragraph;
- photo;
- short sound;
- tiny code result;
- current obsession;
- one link;
- unfinished artifact.

---

# 3. Made — two substantial things, not a project wall

First home page visit should show **at most two major projects**.

## Nirvanagni artifact

Copy surface:

```text
Nirvanagni                                             2025

We taught a camera to see fire and tell a machine
where to point water.

vision / controls / plc
```

Interactive artifact beside/under it:

```text
┌─────────────────────────┐
│       +                 │
│                 🔥      │
│ x +03       y -01       │
│ PLC → RIGHT             │
└─────────────────────────┘
```

The flame should be draggable in the finished version. The output changes as the target crosses zones.

## Ginti artifact

```text
Ginti                                                  2026

a tiny word counter I wrote while learning Go.

$ ginti thoughts.txt
words       2814
lines        422
chars      15902
```

Allow text input in the finished artifact.

Do **not** place both inside identical rounded cards.

---

# 4. Writing interruption

No section container.

Use a large amount of whitespace, then one thought:

```text
Maybe the internet became less interesting
when every place started behaving like a product.

why I like interfaces that keep a little mystery →
```

This should feel like finding a sentence while walking, not reaching the `BLOG SECTION`.

---

# 5. Signal transmission — first unmistakable generative object

This is where a visitor finally understands the site has a system underneath it.

```text
signal / 73f2                                    muted ○

01            02            03            04
│             │             │             │

     □────•             ···
          ╰────○
                   ×───────╮
                           ●

pulse ●   body ●   grain ○   air ●

listen                 open instrument ↗
```

On audio enable, a small playhead appears and visual events correspond to sound events.

This object must remain visually smaller than a conventional full-width hero.

---

# 6. Sound — one playable fragment

Use one current track/sketch, not an embedded streaming-service rectangle.

```text
sound

little signal 03                                  00:17

○────○────●────────○──────────────

texture   pulse   chord   noise
   ●        ●       ○       ○

play ↗
```

The player may use the same underlying audio vocabulary as Signal Field, but should present a real musical fragment.

---

# 7. From the lab — three specimens

This section introduces `/lab` without duplicating its whole grid.

```text
from the lab                                      all 12 →

┌────────────────────────────┐   ┌───────────────────┐
│ signal field               │   │ ginti             │
│       ·──●──╮              │   │ $ ginti hello.txt │
│             ╰──○           │   │ words  2          │
└────────────────────────────┘   └───────────────────┘

               ┌─────────────────────────────┐
               │ flame tracker               │
               │             +      🔥       │
               │             PLC ←           │
               └─────────────────────────────┘
```

The layout can be asymmetric. Each specimen is allowed to define its own internal visual world.

---

# 8. Drawer teaser — lower fidelity on purpose

```text
drawer/

IMG_4821.jpg
patch-03.wav
esp32-c6-notes.txt
why-old-ui.md
portfolio-final-final-7.png

                               open drawer →
```

Do not beautify this into polished project tiles. The loss of polish is the point.

---

# 9. About fragment + guestbook

The homepage needs enough biography to orient someone without a separate corporate About section.

```text
hey, i'm himu.

engineer by profession, musician when my brain cooperates,
and a writer mostly because I forget things.

I like systems, strange interfaces, sound, films,
and going too far down research rabbit holes.
```

Then optionally:

```text
guestbook

58 signals received

"73f2 was lovely." — someone
"how did you build the fire thing?" — a visitor

leave a signal →
```

Guestbook is phase-later; the homepage does not depend on it.

---

# 10. Footer

Almost nothing:

```text
himu.me                                      2026
email   github   rss

life is just dreams, stuttering into entropy.
```

The quotation should be treated as personal texture, not a giant brand slogan.

A quiet signal line may terminate here.

---

# Vertical rhythm

The page should not be evenly sectioned.

Suggested spacing behavior:
- intro → transmissions: `18–24vh`;
- within transmission stream: irregular `48–140px`;
- after major project: `14–20vh`;
- writing interruption: large whitespace;
- signal transmission: enough isolation to feel discoverable;
- lab and drawer become slightly denser toward the bottom.

The site should feel composed, not templated.

---

# Homepage behavior states

## Default
- sound off;
- signal trace moving minimally;
- no giant motion;
- neutral palette dominates.

## Audio enabled
- tiny `● listening` state;
- trace begins producing visible events corresponding to audio;
- sound persists only during current session unless user explicitly re-enables later.

## Reduced motion
- trace becomes a static generated SVG;
- Signal Field still exposes controls but does not continuously animate;
- audio can remain available independently.

## Mobile
- intro trace sits below `lately`;
- project artifacts become full-width;
- signal score renders fewer columns/events;
- `/lab` becomes 1–2 columns depending on width;
- drawer remains text-first.
