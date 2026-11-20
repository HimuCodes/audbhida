---
title: LoRaPwn
nameNote: "LoRaWAN meets pwn: a name for looking beneath the radio stack."
year: 2025
description: Going below the vendor radio stack to study LoRaWAN security.
status: research fellowship
artifact: radio
type: research
tags: [radio, embedded, security]
overview:
  - "I spent June and July 2025 at CERI / LIA Lab, Université d'Avignon, as a research fellow and technical lead on LoRaPwn."
  - "The project was a LoRaWAN security and auditing framework. Much of the work meant reaching past the convenient interfaces of a vendor stack and into the behavior of the radio itself."
relatedProjects: ["slipper-zero"]
paper:
  title: "LoRaPwn: An AI-Driven Framework for Advanced LoRaWAN Security Research"
  kind: "research report"
  authors:
    - "Basavakruti Umesh Mantale"
    - "Himanshu Narsingh Tiwari"
    - "Pranav Deepak Karawale"
  summary: "A report from the Avignon research fellowship, covering the LoRaWAN security framework, radio and firmware work, and evaluation. It records the approach and work done during the research stay."
  pdf: /papers/lorapwn.pdf
---
## Below the abstraction

Low-level Rust and C++ work, custom HAL and bare-metal drivers, and direct access to the LoRa physical layer gave us control over parts of the system that are usually hidden. That control mattered for asking security questions about the stack rather than only testing its normal application interface.

The research also involved cryptography for constrained hardware, including ChaCha20-Poly1305 work, and anomaly detection in the radio/network context.


## What came out of it

The research reported a **90% reduction in energy consumption for cryptographic operations** and a **10× execution-speed improvement from the custom firmware work**.

The project received a **20/20 jury evaluation**, and I ranked first in the fellowship cohort of **12**.

It left me more interested in the layers that an SDK makes easy to forget: what a radio is actually doing, which assumptions a protocol makes, and how much an abstraction costs on a small device.

