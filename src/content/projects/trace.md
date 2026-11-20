---
title: Trace
description: Sound drawn as a waveform, a stereo relationship, and a fading history.
status: local application
type: tool
artifact: trace
tags: [audio, canvas, signal-studies]
overview:
  - "Trace is a local sound visualizer. It turns an audio file into eight original signal studies, with a shared renderer for preview and synchronized video output."
  - "Try three of the eight studies below."
---
## Eight ways to look at a sound

Trace, Orbit, Phase, Intervals, Field, Memory, Grain and Growth each follow a different part of the signal: waveform, energy, stereo relationship, rhythm, spectrum or transients.

The demo uses generated signals. In the local application, the same studies draw from your recording.

## From a file to a frame

The local application uses FFmpeg to decode audio, then builds waveform and spectral features. Those features feed the same Canvas renderer in the editor and in frame-by-frame video rendering. FFmpeg assembles the final MP4 with its source audio.

Rendering uses exact source timestamps. Projects can be saved locally with their original audio and settings.

## From the local application

Two frames from an existing full-track Trace render, at 00:14 and 02:09. These use actual audio analysis; the interactive preview above uses synthetic signals. Only the still images are included here.

<div class="trace-output-frames">
<figure><img src="/trace-assets/local-render-14s.webp" width="540" height="960" loading="lazy" alt="Trace at fourteen seconds: blue and graphite waveform, band histories and measured audio levels."/><figcaption>00:14 · local render</figcaption></figure>
<figure><img src="/trace-assets/local-render-129s.webp" width="540" height="960" loading="lazy" alt="The same Trace render at two minutes nine seconds, showing a different waveform and band history."/><figcaption>02:09 · local render</figcaption></figure>
</div>

## Around the signal

[Resonance](/lab/resonance/) lets a recording move sand in real time. [Audbhida](/signal/) grows an ink drawing from its own musical score. Trace records that relationship as a sequence of frames.

The preview adapts Trace's original renderer and demo signals. [MIT license](/trace-assets/LICENSE.txt).
