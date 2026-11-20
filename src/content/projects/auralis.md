---
title: Auralis
year: 2024
description: Musical rules becoming a phrase you can inspect.
status: procedural composition experiment
type: experiment
artifact: auralis
tags: [rust, music-theory, generative-systems]
overview:
  - "Pranav Karawale and I built Auralis during Buildspace S5 in 2024. I worked on the procedural generator; Pranav worked on the cellular-automata side."
  - "It began with Rust, music theory and the question of how rules and patterns could become musical material."
relatedProjects: [selene]
---
## Rules with something to produce

The engine's work includes chord progressions, rhythm patterns and sheets, with theory types for chords, keys, intervals, notes, scales, modes, tempo and time signatures. Its Rust implementation also includes envelopes, playback and WAV output.

Those responsibilities connect musical structure to events. A rhythm is not just a visual pattern: its onsets need to agree with the notes that the phrase actually contains.

## A silent specimen

The browser study uses one final phrase to derive its visible rhythm cells and note onsets. Choosing an onset highlights its corresponding note. There are no additional hidden events added just to make the picture busier.

This specimen stays silent. It explains the phrase model in the browser; the original engine's playback and WAV output are separate parts of the project.

## The question continued

The [Sound lineage](/sound/#auralis) connects this work to [Audbhida](/signal/), the later browser instrument. The implementation and medium changed, while the interest in musical rules, repetition and variation continued.

[Selene](/made/selene/) is another Rust experiment elsewhere in this collection; it shares the language, not Auralis's musical lineage.
