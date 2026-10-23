---
title: CableScope
year: 2026
description: A reflected pulse, a cable fault, and a small machine that helps make sense of both.
status: final-year project
artifact: reflectometer
type: system
tags: [embedded, signals, edge inference]
---
A pulse goes down a cable. The reflection comes back with clues about what changed, and how far away it is.

CableScope is an edge-deployed Time Domain Reflectometry system for turning that waveform into a fault classification and a distance estimate. It brings acquisition, signal processing, inference, and a way to inspect the result onto a Raspberry Pi 5, with an STM32F303RE doing the acquisition.

## From the wire to the screen

<figure class="project-flow">
<figcaption>From a reflected pulse to an inspectable result</figcaption>
<ol>
<li><div><strong>Cable waveform</strong><small>The reflected pulse carries clues about a fault.</small></div></li>
<li><div><strong>STM32F303RE</strong><small>Rust / Embassy · ADC acquisition · UART</small></div></li>
<li><div><strong>Go gateway</strong><small>Serial → HTTP / WebSocket · scan history in SQLite</small></div></li>
<li><div><strong>FastAPI / PyTorch</strong><small>Signal processing and inference</small></div></li>
<li><div><strong>Next.js dashboard</strong><small>Waveform · fault classification · distance estimate</small></div></li>
</ol>
<p class="flow-note">The gateway, processing service and dashboard run on Raspberry Pi 5; the STM32 handles acquisition.</p>
</figure>

The Go gateway connects the serial stream to the other services and keeps scan history in SQLite. The Python service handles waveform processing and the model. The dashboard puts the trace beside the classification, estimated distance, and earlier scans so the output can be inspected rather than taken on trust.

The current implementation handles open circuits, short circuits, resistive faults, and clean cables. It also has a simulation mode for working on the system without the acquisition hardware connected.

## The work underneath the work

Before relying on the firmware, I went below the usual runtime and HAL: startup code, memory layout, raw registers, and a [101-entry interrupt vector table](/drawer/#startup).

Learning Go for the serial gateway took a different detour. [Ginti](/made/ginti/) started with counting words and became a way to understand buffering, concurrency, and memory mapping before trusting the language with the gateway.

Those side quests were part of learning how the finished chain behaved. They are also some of the parts I most wanted to keep.
