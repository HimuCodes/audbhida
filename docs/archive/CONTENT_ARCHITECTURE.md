# Content Architecture — A Site That Can Accumulate

Status: **v0.1**

The content model should make the website easy to feed.

If adding a thought requires designing a new section, the site will freeze.

---

## 1. Content types

### `project`
A meaningful built thing.

Fields:
- title;
- slug;
- year;
- status;
- one-sentence human description;
- technical summary;
- artifact type;
- media;
- related notes;
- related sound;
- source link;
- live link.

### `note`
A piece of writing.

Can range from:
- 100-word thought;
- research rabbit hole;
- full essay;
- project retrospective;
- technical note.

### `transmission`
A tiny current event.

Examples:
- "trying to understand async rust"
- a 17-second audio loop;
- one photograph;
- a new tool;
- a sentence;
- one screenshot.

This powers the homepage.

### `sound`
A track, loop, patch, sketch, field recording, or generative seed.

### `drawer`
Anything that does not deserve a taxonomy.

Possible file-like presentation:
- image;
- `.wav`;
- `.md`;
- link;
- code experiment;
- screenshot;
- folder.

### `now`
A single small document updated frequently.

Fields:
- learning;
- making;
- reading;
- listening;
- thinking.

---

## 2. Homepage

The homepage is not a table of contents.

It is a curated stream of:
- current status;
- recent transmissions;
- one or two selected projects;
- one note;
- one sound object;
- one photograph;
- the small signal trace.

The exact stream can change without redesigning the page.

---

## 3. Lately

A tiny block near the top.

Example:

```text
lately

learning      embedded rust
making        little loops
reading       ...
listening     ...
thinking      mystery might be a UX feature
```

This should be trivial to edit.

---

## 4. Project voice

Short version:
> We taught a camera to see fire and tell a machine where to point water.

Long technical version can include:
- architecture;
- model;
- control loop;
- PLC;
- Modbus;
- hardware;
- diagrams;
- failures;
- lessons.

Use human voice on the surface, rigor underneath.

---

## 5. Drawer

The drawer is the escape hatch that prevents over-curation.

Suggested structure:

```text
drawer/
  2026/
    10/
      minilab-patch-03.wav
      desk-at-1am.jpg
      why-old-ui.md
      weird-gradient.html
```

Not every item needs a description.

Some things are allowed to just exist.

---

## 6. Unfinished work

Unfinished is a valid status.

Example:

```text
tiny polyphonic sequencer
status      receiving...
last touch  3 nights ago
problem     everything sounds too pretty
```

Later the same object can evolve to:
`released`.

This creates continuity over time.

---

## 7. Cross-links

The site becomes personal when categories bleed together.

Examples:
- project → related note;
- note → related sound;
- sound → source experiment;
- drawer item → project;
- transmission → archived project later.

Do not rely only on top navigation.

---

## 8. Archive over time

Never overwrite all evidence of earlier states.

Keep:
- dated transmissions;
- old seeds;
- finished versions;
- occasional failed experiments;
- selected redesign history.

Over several years, the site should become an archive of becoming.

---

## 9. Tone

Writing should be:
- concise;
- specific;
- curious;
- occasionally funny;
- technically precise when needed;
- not polished into corporate voice.

The visitor should feel they are hearing Himu, not "personal brand copy".
