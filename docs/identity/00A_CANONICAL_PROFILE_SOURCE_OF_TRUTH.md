# himu.me — canonical profile & source-of-truth registry

**Status:** repository-safe authoritative identity/content reference for the `audbhida` → `himu.me` rebuild
**Snapshot date:** 2026-10-15
**Current implementation baseline:** merged and verified `HimuCodes/audbhida` `main` at `cb64853746b146f9a8610e3f00f472c5156b7fe9` (`v0.9.0`)
**Purpose:** give humans and coding agents one grounded document that answers **who Himu is, what he has actually done, which claims are source-backed, where each piece belongs on the site, and what must not be invented.**

**Repository-safe edition:** 2026-10-16, derived from the supplied 2026-10-15 registry.

The supplied original remains untouched and untracked. This edition omits private
operational evidence, client/site details, internal counts, private contacts and
private account data. It preserves source precedence, confidence labels, timeline,
project and creative facts, conflicts and editorial placement rules. Named
professional archives are references from the supplied registry; they are not
claimed to be present or independently reverified in this checkout. Technical
source verification is recorded in [SOURCE_MAP](../SOURCE_MAP.md). The current
phase's explicit user instructions take precedence over older editorial advice.

---

## 0. How to use this document

This file is **not public-site copy in its entirety**. It is the repository-safe editorial/source registry behind the public site.

The final `himu.me` should feel complete because visitors can keep discovering deeper layers. It should **not** display every fact below at once.

When implementing site content:

1. use the facts and source hierarchy in this file;
2. use the phase spec currently being implemented;
3. verify technical details against the underlying project repo before changing metrics;
4. never fill a missing field with a plausible guess;
5. when two sources conflict, follow the conflict rules below;
6. do not convert a repository's existence into a claim of authorship or importance;
7. do not publish internal work/client data merely because this private file records it.

### Confidence labels

- **A — canonical/current:** strong current source, suitable for public use unless marked private.
- **B — verified/historical:** supported by a source but may describe a past state or older implementation.
- **C — needs confirmation:** source conflict, old claim, planned feature, or insufficient evidence.
- **X — do not claim:** external/forked/unclear authorship, private operational detail, or unsupported claim.

---

# 1. Source registry and precedence

## 1.1 Primary personal/career sources

### `[SRC-LINKEDIN-2026-10-15]`
File: `linkedin-profile(1).md`
Fetched: 2026-10-15 11:29 IST
Use for:
- current title and professional positioning;
- StarTech, Avignon, and Pravideon role descriptions;
- education and Buildspace dates;
- awards, certifications, languages;
- historical project posts and career timeline.

Do **not** let LinkedIn override a current project repository on implementation details.

### `[SRC-RESUME-EDITORIAL-2026-10]`
File: `Himanshu_Tiwari_Universal_Resume_Editorial.docx`
Use for:
- current résumé framing;
- current StarTech responsibilities and selected achievements;
- current technical-skills summary;
- current education summary;
- concise public/professional wording.

### `[SRC-RESUME-PDF-2026-10]`
File: `Himanshu Tiwari Resume-1.pdf`
Use as supporting source for:
- LoRaPwn metrics;
- Ginti benchmark summary;
- Slipper Zero publication;
- Pravideon/Nirvanagni summary;

Private role evidence and operational statistics are omitted from this edition.
The public role summary below is the permitted editorial baseline.

---

## 1.2 Canonical site/content repositories

### `[SRC-GH-AUDBHIDA]`
Repo: `HimuCodes/audbhida`
Role: **future canonical implementation of `himu.me`**
Current baseline: merged v0.9.0 / `cb64853746b146f9a8610e3f00f472c5156b7fe9`

Use for:
- current visual/product language;
- current IA;
- current Signal engine;
- current homepage, Notes, Lab, Drawer, Made conventions;
- all current implementation decisions after reviewed merges.

### `[SRC-GH-HIMU-DESIGN]`
Repo: `HimuCodes/himu.design`
Role: legacy/currently deployed `himu.me` content mine
Use for:
- two 2025 albums and cover assets;
- track names/local audio;
- music, cinema, poetry and experiment presentation;
- old major-project presentation;
- route migration inventory;
- photos and creative identity.

Do not copy its interaction-heavy design system into the new site.

### `[SRC-GH-OLD-HIMU]`
Repo: `HimuCodes/himu.me`
Role: older writing/history source
Use for:
- `Why I Build Weird Things`;
- older long-form About material;
- personal/creative history and voice;
- historical quirks/rabbit holes.

Treat self-descriptions in this repo as historical unless still supported by current sources.

### `[SRC-GH-LINKS]`
Repo: `HimuCodes/links`
Role: canonical small internet calling card / link directory
Current useful identity:
- `Himanshu Tiwari`
- `engineer, musician, writer.`
- GitHub: `HimuCodes`
- SoundCloud: `himumusic`
- LinkedIn: `himanshutiwari17`
- Letterboxd destination
- Instagram: `audbhida`
- Public-contact email remains unresolved; see the conflict queue.
- permanent résumé URL: `https://links.himu.me/resume.pdf`

---

## 1.3 Primary technical/project repositories

- `[SRC-GH-CABLESCOPE]` — `HimuCodes/cablescope`
- `[SRC-GH-CABLESCOPE-PAPER]` — `HimuCodes/cablescope-paper` (**paper/manuscript source, not proof of publication**)
- `[SRC-GH-CABLESCOPE-PPT]` — `HimuCodes/cablescope_ppt`
- `[SRC-GH-GINTI]` — `HimuCodes/ginti`
- `[SRC-GH-FLAME]` — `HimuCodes/flame`
- `[SRC-GH-NIRVANAGNI]` — `HimuCodes/Nirvanagni`
- `[SRC-GH-SLIPPER]` — `HimuCodes/Slipper-Zero`
- `[SRC-GH-AURALIS]` — `HimuCodes/Auralis`
- `[SRC-GH-PRIVACY-PI]` — `HimuCodes/Privacy-Pi`
- `[SRC-GH-NOHAL]` — `HimuCodes/nucleo-f303re-no-hal`
- `[SRC-GH-FREQSYNC]` — `HimuCodes/FreqSync`
- `[SRC-GH-PALETIFY]` — `HimuCodes/Paletify`
- `[SRC-GH-ESPECIALLY-SAFE]` — `HimuCodes/Especially-Safe`
- `[SRC-GH-VOICE-ROBOT]` — `HimuCodes/Voice-Control-Robot-With-Chat-GPT`
- `[SRC-GH-SELENE]` — `HimuCodes/Selene`
- `[SRC-GH-DIRAC]` — `HimuCodes/dirac-lsp`
- `[SRC-GH-SAMSARA]` — `HimuCodes/samsara`
- `[SRC-GH-DOTFILES]` — `HimuCodes/dotfiles`
- `[SRC-GH-ABLESNATCH]` — `HimuCodes/AbleSnatch`
- `[SRC-GH-TERMINAL]` — `HimuCodes/terminal.shop`

---

## 1.4 Source precedence when sources disagree

Use this order:

1. latest explicit user correction;
2. current project code/README/documentation for implementation facts;
3. current résumé/LinkedIn for employment, dates and public professional framing;
4. current `himu.design` for existing creative assets/releases;
5. old `himu.me` for historical narrative;
6. old posts/plans for context only.

A planned feature or old prototype is **not** a shipped feature.

---

# 2. Canonical identity

## 2.1 Public identity

**Name:** Himanshu Tiwari — **A**
**Primary internet name:** `himu` — **A**
**GitHub handle:** `HimuCodes` — **A**
**Personal creative identity:** `Audbhida / औद्भिद` — **A**, latest explicit user clarification; distinct from the primary public identity Himu
**Pronouns:** he/him — **A**
**Canonical domain:** `himu.me` — **A**
**Staging during rebuild:** `hey.himu.me` — temporary
**Short identity line:** `engineer, musician, writer.` — **A**, from current `links.himu.me` identity
**Current homepage voice:** `I build systems, write things down, and make a little noise.` — **A**, preserve unless user changes it.

### Naming context — latest user clarification, 2026-10-16

**Himu — A:** Himanshu is the formal name. Himu began as a childhood nickname
from his father, is still used mainly by people close to him / loved ones,
and has long been his default public identity online. Do not claim that
everyone calls him Himu or turn the naming story into romantic branding.

**Audbhida / औद्भिद — A:** a separate, more personal creative identity that
predates this website. The user identifies it as an Instagram and Twitter/X
identity, the title of an older Botanica music piece, and a name kept for
inward/experimental work. The public artwork at `/signal/` now uses this name;
the internal engine can remain Signal.

User-supplied meaning: **springing forth, sprouting, breaking through from the
earth, or issuing from; derived from *ud-bhid*, “to split open / sprout.”**
No additional Sanskrit derivation is asserted. **C:** exact song URL, release
date and other song metadata remain unresolved; do not invent a SoundCloud link
or sample the piece automatically.

## 2.2 Internal identity model

The site should not force a single job-title label on Himu.

The recurring through-line across the sources is:

- systems and infrastructure;
- embedded/low-level engineering;
- networking and radio;
- AI/computer vision where it touches physical systems;
- performance/software tooling;
- procedural/generative music;
- writing, film, photos and personal experiments;
- a tendency to learn one layer below the abstraction needed for the immediate job.

Useful internal phrase:

> **signals, systems, and silence**

This is an organizing principle, not necessarily homepage marketing copy.

Another useful internal thesis already present in the new site:

> systems that turn one thing into another: light into information, information into motion, electricity into sound, thoughts into words, randomness into patterns.

## 2.3 Public-contact policy

Canonical current destinations:

- main site: `https://himu.me`
- GitHub: `https://github.com/HimuCodes`
- LinkedIn: `https://www.linkedin.com/in/himanshutiwari17/`
- SoundCloud: `https://soundcloud.com/himumusic`
- résumé: `https://links.himu.me/resume.pdf`
- Letterboxd: use current `links.himu.me` destination / current account
- Instagram: `https://www.instagram.com/audbhida/`

### Email conflict

Current calling-card and professional sources disagree. Exact addresses are
omitted from this repository-safe edition.

**Status: C — Himu must choose one canonical public email before v1.**

### Never publish by default

- phone number;
- private company IDs/accounts;
- exact work-site identifiers;
- internal technician names or customer escalations;
- exact operational tracker data;
- birthday/year unless user explicitly wants it public;
- stale precise location.

---

# 3. Canonical positioning

## 3.1 What a visitor should understand

After reading enough of the site, a visitor should understand that Himu is:

- an Electronics & Telecommunications engineer;
- currently working in network deployment / RAN operations and coordination;
- experienced in embedded systems, industrial automation, wireless/security research and physical computing;
- interested in systems programming, performance, Go/Linux and automation;
- a real music-maker with releases, not someone using music as portfolio decoration;
- a writer/film/photo person whose creative work is part of the same curiosity loop;
- someone who repeatedly turns side quests into useful technical understanding.

## 3.2 What the site should **not** call him

Avoid as primary branding:

- creative technologist;
- multipotentialite;
- renaissance engineer as a giant title;
- hacker as a main identity;
- AI engineer unless describing a specific role/project;
- musician/engineer role toggles;
- long slash-separated title soup.

The work should reveal the range.

---

# 4. Canonical About copy

The following is the historical **public About baseline** used for v0.9.
The latest v0.9.5 instruction supersedes its presentation: a concise personal
introduction, then a closed native `yap more…` disclosure with four short
paragraphs (current work, embedded/Avignon path, rabbit holes, Himu/Audbhida).
Facts remain supported here; the full professional baseline is not the initial
visible page. No new metrics or private operational context belongs in About.

> ## hey, i'm himu.
>
> I'm an electronics and telecommunications engineer who tends to follow systems further than I intended. Right now I work in network deployment at StarTech Networks, coordinating telecom modernization work across US markets from field execution and documentation through testing, asset reconciliation, and closeout.
>
> Before that I spent more time close to the metal. At Université d'Avignon's LIA Lab I was technical lead on LoRaPwn, a LoRaWAN security and auditing research project built around low-level Rust/C++ work, direct PHY control, and cryptography for constrained systems. At Pravideon I led embedded-systems work across edge AI, industrial automation, computer vision, sensors, and hardware/software integration.
>
> I studied Electronics & Telecommunications at the University of Mumbai. A lot of the projects I care about came from wanting to understand the layer below the one I was supposed to use: writing STM32 startup code before finishing CableScope firmware, building Ginti to learn Go deeply enough for a serial gateway, or writing a tiny Lua interpreter because the execution model sounded strange enough to chase.
>
> Outside work I make electronic music, write things down, watch films too closely, take photos, and build experiments that don't always need a reason. Auralis started in 2024 as a Rust procedural-music project around music theory and cellular automata. Signal Field is a later continuation of the same question: what happens when rules, repetition and randomness are given enough room to become musical?
>
> I keep coming back to systems that turn one thing into another: light into information, information into motion, electricity into sound, thoughts into words, randomness into patterns.
>
> The rest of this site is a record of those rabbit holes.

### About-page evidence links

End with a restrained set of destinations, not social-icon soup:

- things I made → `/made/`
- things I wrote → `/notes/`
- sound → `/sound/`
- GitHub ↗
- résumé ↗
- LinkedIn ↗

### About content intentionally omitted

Do not turn About into:
- full CV;
- skills matrix;
- certification list;
- award wall;
- all project names;
- every language/tool;
- personality-type section.

---

# 5. Canonical timeline

This timeline is the internal editorial chronology. The public site does not need a timeline UI.

## 2022

### B.E. begins — **A/B**
- Bachelor of Engineering, Electronics & Telecommunications.
- University of Mumbai / ViMEET context.
- Current sources agree on 2022–2026 but disagree on October vs November 2022 start month.
- Public site should use **2022–2026** unless exact start month is confirmed.

## 2023

### Voice-Control Robot — **B**
- First-year robotics/value-addition project.
- Combined voice control / OpenAI ChatGPT API with an object-avoidance robot.
- ViSION 2023 Robotics winner.
- Source: LinkedIn awards + `HimuCodes/Voice-Control-Robot-With-Chat-GPT` repo.
- Site placement: Drawer/history or a small early-project note, not primary Made.

### Especially Safe — **B**
- ESP32 secure-IoT project.
- Current repo demonstrates WPA2/WPA3 Wi-Fi, TLS via `WiFiClientSecure`, root-CA verification and packet verification with Wireshark logs.
- ViSION 2023 Advanced IoT winner.
- Site placement: smaller systems/history.

### Google Cloud Foundations — **A**
- Cloud Computing Fundamentals, Networking, and Data/ML/AI foundation credentials issued in 2023.
- Keep in résumé/LinkedIn; no need for public site section.

## 2024

### Slipper Zero — **A**
- ESP32 Wi-Fi security research platform.
- Public repo documents PMKID/WPA handshake capture, passive sniffing, deauthentication testing, DoS testing, PCAP/HCCAPX processing and extensible attack tooling.
- ViSION 2024 Cybersecurity winner.
- Research paper title: **“Slipper Zero: Exploring Wi-Fi Security Vulnerabilities and Attack Implementations on ESP32 Microcontrollers.”**
- Published in IEEE Xplore; DOI: `10.1109/GCWOT63882.2024.10805625`.
- Résumé says presented at GCWOT 2024, Spain.
- Site placement: primary `/made` project.

### NPTEL / networking study — **A**
- Foundation of Cloud IoT Edge & ML, NPTEL, issued Apr 2024.
- A LinkedIn post states 80/100, Elite+Silver.
- CCNA 200-301 Network Fundamentals (Simplilearn), Apr 2024.
- Keep résumé-side, not public-site content unless relevant to a note.

### Buildspace Nights & Weekends S5 / Auralis — **A**
- Jun–Aug 2024.
- Selected from 32,000+ applicants according to current LinkedIn/resume.
- Built Auralis with Pranav Karawale.
- Himu's current private repo contains a Rust procedural-music engine with modules for scales, keys, chords, chord progressions, tempo, time signatures, rhythm/pattern/sheet generation, ADSR and audio output.
- LinkedIn describes Himu developing the procedural generator and the project combining music theory, Wolfram-Tones/cellular-automata ideas and evolving composition.
- Historical plans included a UI/WASM version; do **not** claim those plans shipped unless source proves it.
- Himu also states he learned Rust/music theory and released his first song during the broader Buildspace period.
- Site placement: `/sound` lineage + `/lab` archive/specimen, **not** a primary engineering case study.

### Training & Placement — **A/B**
- Volunteered as Industry Relations Head/Manager for the college Training & Placement department.
- Goal: strengthen institution/industry relationships and student opportunities.
- Resume uses “Industry Relations Manager”; LinkedIn post uses “Industry Relations Head.”
- Treat as leadership history; résumé/LinkedIn only unless a future note needs it.

### Pravideon begins — **A, date conflict on end only**
- Head of Embedded Systems from Oct 2024 into 2025.
- Work spans industrial AI, embedded systems, sensors, automation and hardware/software integration.

## 2025

### Pravideon projects — **A/B**
Known source-backed work:
- Nirvanagni / Project F.L.A.M.E.;
- Rangvarna color-matching PoC, Pi Zero + spectrometer, reported 96% accuracy under industrial lighting;
- TRAC ANPR/heavy-vehicle detection for maritime traffic analytics;
- P&ID diagram analysis / Echelon'25 winner;
- edge-AI and Raspberry Pi/STM32 systems;
- junior-engineer mentoring/cross-functional integration.

### Aavishkar / CareFusion — **A for award, C for technical scope**
- 19th Aavishkar Research Convention, Category 6: Medicine and Pharmacy.
- Zonal-round selection/winner and advanced to University Round.
- Team included Himu.
- **Do not invent the technical implementation from memory.** Current canonical sources in this pack establish the project/award but do not provide enough stable technical detail for public copy.

### Echelon'25 — P&ID computer vision — **A**
- 1st place at the 24-hour Echelon'25 hackathon at NMIMS Navi Mumbai.
- Team built a working P&ID schematic analysis system using computer vision/AI, including blueprint parsing/symbol recognition/component analysis.
- Site placement: secondary Pravideon work / Drawer artifact / note, not necessarily a full primary project page.

### Research-paper work — **B/C**
A 2025 LinkedIn update says Himu was working on:
- `Harmony from Chaos`;
- another paper focused on Diffusion Transformers inspired by Auralis.

This is evidence of **work-in-progress at that time**, not evidence of publication. Do not list as published research without newer proof.

### FreqSync / Privacy Pi / Smartor / FPGA — **B/C**
A 2025 update reports:
- Smartor paper implementation in under 24 hours at Hack to Crack 2.0;
- FreqSync interactive radio platform;
- smart-contract integration into PrivacyPi;
- BCD Adder on Spartan-6 FPGA.

Current repo evidence differs for some implementation stacks; see project registry/conflicts below.

### Université d'Avignon / LoRaPwn — **A**
- Research fellowship/internship: Jun–Jul 2025.
- CERI / LIA Lab, Université d'Avignon, France.
- Technical Lead on LoRaPwn.
- Custom LoRaWAN security/auditing framework.
- Low-level Rust + C++ work; bypassed standard vendor stacks; direct LoRa PHY control.
- Migrated cryptographic work from AES-128 toward ChaCha20-Poly1305.
- LinkedIn/resume report **90% lower energy consumption for cryptographic operations** and a **10× execution-speed improvement from custom firmware work**. The latest explicit user review clarifies that these claims must not be presented as necessarily sharing one cryptographic-operation benchmark.
- Featured post also mentions deep-learning anomaly detection.
- Jury evaluation: 20/20; ranked first/top-performing fellow in a cohort of 12.
- Site placement: primary `/made` project/research page.

### Music releases — **A for legacy-site records**
`himu.design` records two albums in 2025:
- **Me and the fantabulous emancipation of one J**
- **avasab**

This makes music a real body of work, not an aesthetic prop.

## 2026

### CableScope — **A/B**
- Final-year project: AI-enhanced Time Domain Reflectometry for cable fault diagnosis.
- Current repo is a full multi-service system, not merely a concept.
- See detailed project registry below.
- Public paper status: a manuscript exists in `cablescope-paper`; **do not claim publication unless the user supplies publication/acceptance evidence.**

### Bare-metal STM32 side quest — **A**
- `nucleo-f303re-no-hal` exists specifically to learn the STM32F303RE beneath the usual runtime/HAL layer.
- Current code contains custom linker/startup work and a manually defined 101-entry interrupt vector table.
- LinkedIn explicitly connects this side quest to preparing for timing-critical CableScope firmware.
- Site placement: Drawer artifact and/or CableScope project sub-story.

### Ginti — **A**
- Built while learning Go deeply enough to trust it for CableScope's serial gateway.
- Public high-performance `wc` alternative.
- See detailed registry below.

### B.E. completed — **A**
- Degree period ends Jun 2026 in résumé/LinkedIn.

### StarTech Networks — **A**
- Project Coordinator, Network Delivery / RAN deployment operations.
- Jul 2026–present as of source snapshot.
- See detailed work section below.

### Canonical-site rebuild — **A**
- `audbhida` becomes the new canonical-site implementation.
- `hey.himu.me` is staging before final `himu.me` cutover.

---

# 6. Work experience registry

## 6.1 StarTech Networks Inc. — current

**Canonical title:** Project Coordinator, Network Delivery / Network Deployment — **A**
**Dates:** Jul 2026–present, as of the source snapshot — **A**
**Mode:** remote supporting US operations — **A**

### Public-site wording

> I work in network deployment at StarTech Networks, coordinating telecom modernization work across US markets from field execution and documentation through testing, asset reconciliation and closeout.

> The role sits between engineering and operations: technicians, site data, hardware, acceptance evidence and the workflows that have to agree before a site is actually finished.

Private operational context, customer/site identifiers, internal trackers and
counts, private accounts, and raw role evidence are deliberately omitted.

---

## 6.2 LIA Lab / CERI — Université d'Avignon

**Role:** Research Fellow / Summer Research Intern; technical lead on LoRaPwn — **A**
**Dates:** Jun–Jul 2025 — **A**
**Location:** Avignon, France — **A**

Canonical facts:
- custom LoRaWAN security/auditing framework;
- low-level Rust and C++ work;
- custom HAL/bare-metal driver work;
- direct LoRa PHY control;
- ChaCha20-Poly1305 optimization work;
- 10× custom-firmware execution-speed improvement / 90% cryptographic-operation energy reduction reported in current professional sources;
- 20/20 jury evaluation;
- top-performing fellow / first in cohort of 12;
- deep-learning anomaly detection mentioned in featured project history.

Public placement:
- About: 1–2 sentences.
- Made: full LoRaPwn page.
- Awards: no separate section needed; recognition belongs inside the project story.

---

## 6.3 Pravideon Pvt. Ltd.

**Role:** Head of Embedded Systems — **A**
**Start:** Oct 2024 — **A**
**End:** **C — conflict**: LinkedIn profile says Apr 2025; current résumé says May 2025. Use **2024–2025** publicly until user confirms exact month.

Canonical work areas:
- embedded R&D;
- edge AI;
- industrial automation;
- computer vision;
- sensor systems;
- Raspberry Pi / STM32;
- hardware/software integration;
- mentoring/cross-functional engineering.

Canonical projects from professional sources:
- Nirvanagni / F.L.A.M.E.;
- Rangvarna;
- TRAC;
- P&ID vision / Echelon'25.

Public placement:
- About: compact historical paragraph.
- Made: Nirvanagni primary.
- Smaller work: Rangvarna/TRAC/P&ID if enough assets exist.

---

# 7. Education, research and leadership

## University of Mumbai / ViMEET — **A**

**Degree:** B.E., Electronics & Telecommunications
**Years:** 2022–2026
**Institution context:** Vishwaniketan Institute of Management Entrepreneurship and Engineering Technology (ViMEET), affiliated with University of Mumbai.

Public site:
- About may say simply: `I studied Electronics & Telecommunications at the University of Mumbai.`

## Buildspace Nights & Weekends S5 — **A**

**Dates:** Jun–Aug 2024
**Role:** Builder
**Project:** Auralis
**Selection:** current LinkedIn/resume state 32,000+ applicants.

Use primarily to support the Auralis/music lineage, not as a prestige badge.

## Training & Placement leadership — **A/B**

- Industry Relations Head/Manager at ViMEET Training & Placement department.
- Focused on institution–industry relationships and student opportunities.
- Keep in résumé/LinkedIn; optionally in full private timeline.

---

# 8. Primary project registry

These are the projects that currently justify full `/made` treatment.

## 8.1 CableScope

**Status:** primary canonical project — **A**
**Year:** 2026 / final-year work
**Primary source:** `[SRC-GH-CABLESCOPE]`
**Supporting sources:** LinkedIn project post; `[SRC-GH-CABLESCOPE-PAPER]`; `[SRC-GH-CABLESCOPE-PPT]`

### Canonical one-line description

> An AI-enhanced Time Domain Reflectometer that turns reflected cable waveforms into fault type and distance estimates on low-cost edge hardware.

### Verified current architecture

Current `cablescope` README documents:

- **STM32 Nucleo / Rust + Embassy** firmware for ADC acquisition and UART binary protocol;
- **Go gateway** for HTTP/WebSocket routing, USB serial communication and scan persistence;
- **Python/FastAPI/PyTorch** ML service;
- **Next.js/TypeScript** dashboard;
- **Raspberry Pi 5** edge deployment;
- local SQLite scan history;
- simulation mode when hardware is absent;
- waveform visualization and scan history;
- fault classification and distance estimation.

### Current README claim

The repo states detection of open circuits, short circuits, resistive faults and clean cables at **>95% confidence**.

### Manuscript-only details — use carefully

The current IEEE-format manuscript in `cablescope-paper` describes:
- 96.25% aggregate validation accuracy;
- <240 ms end-to-end inference latency;
- multi-task 1D-CNN + Squeeze-and-Excitation;
- PCHIP resampling;
- Daubechies-4 wavelet denoising / VisuShrink;
- Savitzky-Golay smoothing;
- custom `L2-Lite` binary protocol at 115,200 baud;
- custom analog front-end / Equivalent-Time Sampling;
- fault classification + distance regression.

**Important:** the repository proves a manuscript exists. It does **not** prove paper acceptance/publication. Treat exact manuscript metrics as **B/C** until the user confirms the final dataset/results and publication status.

### Related side quests

#### Bare-metal STM32
`nucleo-f303re-no-hal`:
- custom memory/linker/startup work;
- raw MMIO;
- interrupt-driven GPIO;
- manual 101-entry vector table;
- explicitly undertaken before trusting the main TDR firmware.

#### Ginti
Built to learn/test Go performance/concurrency before relying on it for CableScope's serial gateway.

### Site presentation

This page should emphasize the **chain of understanding**:

```text
pulse / reflection
      ↓
STM32 acquisition
      ↓
Go serial gateway
      ↓
DSP + ML
      ↓
result / distance
```

Strong artifact options:
- real waveform;
- hardware/prototype photo;
- compact architecture diagram;
- small interactive scan trace;
- the handwritten/manual-vector-table side quest as a linked Drawer artifact.

Do not turn the page into the full paper.

---

## 8.2 Nirvanagni / Project F.L.A.M.E.

**Status:** primary canonical project — **A/B**
**Years:** 2024–2025
**Primary sources:** `[SRC-GH-FLAME]`, `[SRC-GH-NIRVANAGNI]`, Pravideon experience

### Name

F.L.A.M.E. = **Fire Localization and Automated Motor Extinguishing** in current repo docs.

### Canonical human sentence

> We taught a camera to see fire and tell a machine where to point water.

### Verified repo architecture

Current documentation describes:
- Raspberry Pi with Hailo AI Kit;
- Delta DVP-12SE PLC;
- camera/video pipeline via GStreamer;
- AI fire detection;
- fire coordinates mapped into targeting/grid logic;
- Modbus TCP communication from Pi to PLC;
- PLC motor outputs for direction and pump actuation;
- relay control;
- Python, OpenCV, asyncio and PLC structured logic;
- PT100 temperature and HIH-4000 humidity sensors in project docs.

### Model-stack conflict

- current résumé says `TensorFlow-based detection`, `Modbus PLC integration`, trained on `150K images`;
- current `flame` docs describe YOLO on Hailo/GStreamer.

This likely reflects project evolution, but do not silently merge the stacks.

**Public safe wording:** `AI/computer-vision fire detection running on an edge device, connected to an industrial PLC over Modbus for targeting and suppression.`

Use the 150K/TensorFlow claim only if the user confirms it describes the final/representative build.

### Legacy claims requiring confirmation

The old `himu.design` operating docs claim:
- patented;
- presented at Fire India Expo 2025.

These are **C** in this source registry because they are not corroborated by the current résumé/LinkedIn files supplied here. Do not put them on canonical `himu.me` until the user confirms/provides evidence.

### Site placement

Primary `/made` project; one of the two homepage project artifacts may remain Nirvanagni.

Keep the current project-specific tracker/control artifact. Do not replace it with a generic card.

---

## 8.3 LoRaPwn

**Status:** primary canonical research project — **A**
**Year:** 2025
**Primary sources:** LinkedIn + résumé; no dedicated canonical repo was identified in the current repository inventory.

### Canonical one-line description

> A low-level LoRaWAN security/auditing framework built during a research fellowship in Avignon, with direct control of the radio stack instead of treating the vendor MAC/PHY as a black box.

### Canonical facts

- technical lead;
- CERI/LIA Lab, Université d'Avignon;
- Jun–Jul 2025;
- custom LoRaWAN security/auditing infrastructure;
- Rust + C++ low-level implementation;
- custom HAL/bare-metal work;
- direct LoRa PHY control;
- ChaCha20-Poly1305 cryptographic work;
- 10× execution-speed improvement from custom firmware / 90% lower energy consumption for cryptographic operations in current professional sources;
- deep-learning anomaly detection mentioned in project post;
- 20/20 jury evaluation;
- top fellow / rank 1 in a cohort of 12.

### Important repo warning

`HimuCodes/laf` is an IOActive LoRaWAN Auditing Framework codebase and should be treated as **external/forked source, not LoRaPwn authorship evidence**.

Do not link `laf` as if it were the LoRaPwn project.

### Site placement

Primary `/made` page.

The page should focus on:
- what abstractions were bypassed;
- why direct PHY/MAC access mattered;
- constrained cryptography;
- research result/recognition.

No fake code screenshots if the actual LoRaPwn source cannot be published.

---

## 8.4 Ginti

**Status:** primary canonical project — **A**
**Year:** 2026
**Source:** `[SRC-GH-GINTI]` + LinkedIn project post

**Visible naming — A, user correction:** `Ginti / गिनती`; *ginti* means counting
in Hindi. Keep `/made/ginti/`, repository name, IDs and artifact unchanged.

### Canonical one-line description

> A Go `wc` replacement I built while learning how far modern I/O, concurrency and memory mapping could push a very old problem.

### Verified benchmark

Documented reference workload/hardware:
- 1.1 GB text file;
- Arch Linux / x86_64;
- Ryzen 5 5600H;
- NVMe SSD;
- 16 GB DDR4;
- Go 1.24+ in current README.

README performance evolution:
- baseline: 6.43 s;
- 32 KB buffer + ASCII state machine: 1.49 s;
- `ReadAt` / multi-core: 0.31 s;
- mmap: **0.25 s**;
- GNU `wc`: **2.70 s**;
- reported peak speedup: **10.58×**.

LinkedIn also records:
- cold cache: 4.24×;
- warm cache: 8.65×;
- massively parallel chunks: 10.58×.

### Canonical techniques

- raw byte/ASCII state machine;
- 32 KB buffer;
- goroutine/multi-worker concurrency;
- `ReadAt` partitioning and boundary peeking;
- assembly-optimized `bytes.Count` for newline counting;
- lookup-table whitespace classification;
- zero-copy `mmap`;
- fallback when mmap is unsupported;
- benchmark verification with `hyperfine`/`perf`.

### AI-use note

The public repo transparently states later parts of the implementation/docs used generative-AI assistance, with earlier development through the concurrency branch done without AI.

This does not need prominence on the site, but do not contradict the repository if asked.

### Site placement

Primary `/made`; keep the current terminal artifact. Homepage can continue featuring Ginti.

---

## 8.5 Slipper Zero

**Status:** primary canonical project/publication — **A**
**Year:** 2024
**Sources:** `[SRC-GH-SLIPPER]`, LinkedIn, résumé

### Canonical one-line description

> A pocket ESP32 platform for studying Wi-Fi security, packet capture and common wireless attack/defence workflows.

### Source-backed capabilities

Current public repo documents:
- PMKID capture;
- WPA/WPA2 handshake capture/parsing;
- passive sniffing;
- rogue/duplicate AP workflows;
- deauthentication testing;
- denial-of-service testing;
- PCAP output;
- HCCAPX conversion for offline analysis;
- smartphone-accessible management AP;
- ESP-IDF/ESP32 implementation.

### Publication

Paper title:
> **Slipper Zero: Exploring Wi-Fi Security Vulnerabilities and Attack Implementations on ESP32 Microcontrollers**

DOI:
`10.1109/GCWOT63882.2024.10805625`

Current résumé states:
- published in IEEE Xplore;
- presented at GCWOT 2024, Spain.

Also:
- ViSION 2024 Cybersecurity winner.

### Site placement

Primary `/made`, but concise. It is valuable because it establishes the wireless-security lineage leading into Avignon/LoRaPwn.

Frame the work as security research/testing, not as a “hacking gadget” aesthetic.

---

# 9. Secondary systems / side-quest registry

These are real parts of Himu's history but do not all need full Made pages.

## 9.1 Auralis — **A**

Primary creative-engineering lineage project.

Current private Rust repo contains:
- CLI entry point;
- chord progression generation;
- rhythm-pattern generation;
- sheet generation;
- chord/sheet audio makers;
- theory types for chord, key, interval, note, scale, mode, tempo, time signature, etc.;
- ADSR envelope/signal code;
- realtime playback and WAV output.

Historical LinkedIn context:
- Buildspace S5;
- music theory + cellular automata/Wolfram-inspired generation;
- Pranav Karawale worked on the cellular-automata side;
- Himu developed the procedural generator;
- future WASM/UI plans were discussed but are not automatically shipped facts.

**Placement:** `/sound` history + `/lab` specimen; Auralis → Signal Field lineage.

---

## 9.2 Privacy Pi — **A/B**

Current repo describes a Raspberry Pi/Linux privacy router stack:
- Pi-hole;
- Unbound;
- WireGuard;
- Tor;
- Privoxy;
- Docker Compose;
- REST dashboard API;
- Go terminal UI;
- selectable privacy modes.

Historical LinkedIn additionally says smart contracts were integrated at one point.

**Conflict:** current README does not establish the smart-contract feature. Do not use that claim publicly without branch/source verification.

**Placement:** smaller systems / Drawer / possible project index footnote, not required primary Made.

---

## 9.3 no-HAL STM32F303RE — **A**

A learning project with unusually good artifact value.

Verified current source includes:
- custom startup/reset handler;
- linker-defined data/BSS initialization;
- manual vector table with 101 entries;
- raw MCU/register work;
- no `cortex-m-rt` doing the startup heavy lifting.

**Placement:** Drawer and CableScope story.

---

## 9.4 Selene — **A/B**

Repo shows a Rust program structured as:
- lexer;
- parser;
- bytecode;
- values;
- VM/execution state;
- Lua input (`hello.lua`).

Old writing describes a Lua interpreter in Rust as one of the “weird things” side quests.

**Placement:** Drawer / smaller systems / “catalogue of strange.”

---

## 9.5 FreqSync — **B/C**

Verified repo facts:
- Go backend;
- WebSocket endpoint;
- state/vote/song/search API routes;
- Spotify service;
- SQL-backed data layer;
- current `main.go` defaults to MySQL.

Writerside architecture describes a planned/architected UI/API/song/notification/user/database system and mentions Svelte, Go, PostgreSQL, Redis.

LinkedIn says `NextJS, Go + WebSockets, PostgreSQL, and Redis`.

**Conflict:** stack descriptions do not fully agree with current repo.

Safe public description if ever used:
> an interactive shared-radio/song-request experiment with a Go real-time backend and voting/state updates.

**Placement:** Drawer/Lab/smaller systems. Do not publish exact stack until reconciled.

---

## 9.6 Paletify / spectral-color work — **B/C**

`HimuCodes/Paletify` visibly contains:
- spectral sensor drivers/examples;
- AS7265x/spectrometer-related code/data;
- Flask app/API/dashboard structure;
- mobile-app UI experiments.

LinkedIn separately describes **Rangvarna**, a Pravideon color-matching PoC using Raspberry Pi Zero + spectrometer, reported 96% accuracy under industrial lighting.

**Do not automatically claim Paletify == Rangvarna** until the user confirms the relationship.

**Placement:** secondary Pravideon work or Drawer if confirmed.

---

## 9.7 TRAC — **A for role-history description**

LinkedIn describes:
- ANPR;
- heavy-vehicle detection;
- maritime traffic analytics;
- ToT analysis;
- CSV-based pipelines.

No canonical repo was identified in the current inventory.

**Placement:** secondary Pravideon work; only if assets/source are available.

---

## 9.8 P&ID Vision / Echelon'25 — **A**

Verified by LinkedIn/resume:
- 24-hour hackathon;
- automated P&ID schematic analysis;
- computer vision/AI;
- blueprint parsing and symbol/component recognition;
- 1st place at Echelon'25.

**Placement:** smaller work, Drawer artifact, or note. Not necessarily full Made page.

---

## 9.9 CareFusion — **A for award, C for technical implementation**

Verified:
- Aavishkar 2025/Zonal Round recognition;
- Category 6: Medicine and Pharmacy;
- advanced to University Round;
- Himu was one of the team members and described himself as leading the team in the repost.

Current source pack does not provide enough stable engineering details to write a canonical project description.

**Placement:** award/history only until user supplies technical source.

---

## 9.10 Especially Safe — **B**

Public repo demonstrates an ESP32 secure-network-node exercise using:
- WPA2/WPA3 network security assumptions;
- TLS via `WiFiClientSecure`;
- root CA verification;
- HTTPS request testing;
- Wireshark verification screenshots.

ViSION 2023 Advanced IoT winner.

**Placement:** early-project history / Drawer.

---

## 9.11 Voice-Control Robot — **B**

LinkedIn says:
- first-year robotics project;
- voice control using OpenAI's ChatGPT API;
- integrated with object avoidance;
- ViSION 2023 Robotics winner.

Repo exists publicly.

**Placement:** early history / Drawer.

---

## 9.12 Dirac LSP — **A/B**

Current private repo source shows a Go LSP bridge/tool for Helix-style workflows with:
- document store;
- code actions;
- completions;
- hover;
- proxying to another language server;
- Ollama/Mistral provider clients;
- AI commands for improve/fix/comment generation.

**Placement:** current side quest / Drawer / Lab only if Himu wants developer-tooling work surfaced.

Do not conflate with `helix-assist` without provenance confirmation.

---

## 9.13 Samsara + dotfiles — **A**

`Samsara` is a reproducible dev-machine bootstrap for a fresh Omarchy system.

Current README describes:
- cloning/stowing dotfiles;
- package installation;
- Ghostty + shell configuration;
- Go/Node/Python via mise;
- Rust toolchain;
- Helix/tmux/starship/lazygit/etc.;
- SSH-agent and Git configuration;
- idempotent reruns.

**Placement:** small tooling artifact, not primary Made.

---

## 9.14 AbleSnatch — **A/B**

Public userscript that modifies Ableton's trial-download page to expose:
- stable/beta choice;
- version selection;
- edition selection;
- direct download-link construction;
- custom UI.

**Placement:** Drawer/small tools if desired. Not central identity.

---

## 9.15 terminal.shop SSH portfolio — **A/B**

Private Go experiment inspired by terminal.shop:
- Bubble Tea + Wish;
- portfolio served over SSH;
- keyboard navigation;
- responsive terminal layout;
- portfolio JSON data;
- tests/easter eggs.

**Placement:** portfolio-history Drawer, not a primary product.

---

# 10. Creative identity registry

## 10.1 Music identity

**Public artist identity in current legacy site:** `himu` — **A**
**Primary external platform:** SoundCloud `himumusic` — **A**

Current legacy music copy describes electronic music with ambient/cosmic/botanica-inspired tendencies. Treat genre wording as flexible creative copy, not a rigid taxonomy.

### Releases recorded by `himu.design`

**2025**
1. `Me and the fantabulous emancipation of one J`
2. `avasab`

**A** as records in the current deployed-site source. User should confirm release taxonomy (`album`, `EP`, etc.) before final metadata if platform data differs.

### Known track names in `himu.design`

- Unfinished Reverie
- 16-17
- See You At The Equator
- 2:33
- unfinished symmetries
- J.wav
- Tears In Rain
- Found Your Peace
- demo coda me.wav
- 22 march

The old `Sounds.astro` gives these mappings for the showcased five:
- Unfinished Reverie → `one J`
- See You At The Equator → `one J`
- Tears In Rain → `avasab`
- 2:33 → `avasab`
- Found Your Peace → single

Do not infer album assignments for the remaining tracks from a generic static label in the old music page.

### Music-making tools in current source

Current legacy page says:
- Ableton Live — main;
- Bitwig Studio — secondary/other chair.

Hardware/plugin preferences change quickly; only add them to site copy if the user wants a current gear note.

### Site placement

`/sound` should contain:
- releases first;
- a small selected-track list/player;
- current sketches/field recordings;
- Auralis → Signal lineage;
- external SoundCloud link.

Do not rebuild the old turntable-heavy interface.

---

## 10.2 Auralis → Signal Field lineage

This is one of the strongest authentic creative continuities.

### Auralis — 2024
- Rust;
- procedural composition;
- music-theory data structures;
- chord/rhythm/pattern generation;
- cellular-automata/Wolfram inspiration;
- audio output.

### Signal Field — 2026
Current `audbhida` v0.8.2:
- deterministic seeded composition;
- motif families and bounded transformations;
- voice-led harmony;
- Pulse/Body/Grain/Air voices;
- Web Audio scheduling;
- shared audio/visual event semantics;
- persistent event-fed organic growth;
- entropy/mutation/memory as distinct concepts;
- deterministic garden topology and export.

### Editorial interpretation

Do not present this as “look how my tech stack evolved.”

Present it as:

> I've apparently been trying to make computers compose music for a while.

or similarly understated copy.

---

## 10.3 Film

`himu.design` records a legacy top four:
- Interstellar
- Close
- Before Sunrise
- Arrival

It also links Letterboxd.

**Status: B/C.** Film favourites are inherently mutable. Do not hard-code a permanent canonical top four into the new site unless the user confirms it at v1.

Preferred final treatment:
- Letterboxd link in the wider identity ecosystem;
- occasional film note in `/notes`;
- Drawer artifacts if meaningful;
- no required top-level `/cinema` route.

---

## 10.4 Writing and poetry

### Canonical existing essay to migrate

**Why I Build Weird Things (and Why Building Stuff You Find Cool Matters)** — old `himu.me`.

Core thesis worth preserving:
- useful and useless projects both matter;
- curiosity is a legitimate reason to build;
- engineering and creative work are connected by constraints;
- radio/security/music/poetry/systems are not separate identities so much as different manifestations of the same curiosity.

The old essay references:
- LoRaPwn;
- Nirvanagni;
- Slipper Zero;
- Auralis;
- Avicii glass painting;
- microcontrollers/electronics clutter;
- granular textures;
- data/Wi-Fi rabbit holes.

Edit old voice carefully rather than rewriting it into corporate prose.

### Current new-site notes

- `mystery`
- `repetition`

### Poems

The supplied originals live in Git-ignored `local-sources/writing/`. The `most imp ones/` grouping is the priority publication pool. Two form-ambiguous entries stay held. Himu approved the display title `You're okay, take your time.`; its original filename remains unchanged.

Rules:
- preserve poem text verbatim unless explicitly asked to edit;
- preserve original titles if present;
- do not invent dates/context;
- classify as `kind: poem` or equivalent under `/notes`;
- do not create a separate top-level Poetry site unless explicitly requested.

---

## 10.5 Photography / personal material

The new site already has a real bench/oleander-wall photograph and should continue preferring real images over generated portfolio assets.

Good Drawer material can include:
- personal photos;
- electronics desk/object photos;
- project-process screenshots;
- album/process fragments;
- travel/research photos the user approves;
- field recordings;
- code artifacts;
- old sketches.

Do not turn the site into a photo-gallery product unless the collection naturally grows that way.

---

# 11. Personal/historical texture from older writing

These are **B/C** historical self-descriptions. They are useful for Drawer/voice, not mandatory About facts.

Old `himu.me` describes Himu as someone who:
- collects microcontrollers and SIM cards;
- hoards data;
- watches films obsessively;
- writes poetry;
- experimented with TouchDesigner;
- picked up guitar;
- likes granular synthesis;
- has built strange one-off tools/experiments;
- made an Avicii glass-painted plaque that became a top r/EDM post;
- tends to connect engineering and artistic constraints.

Treat these as texture. Confirm current relevance before presenting them as “now.”

---

# 12. Technical capability map

This section is for content/editorial accuracy, **not** a recommendation to put a giant skills list on the site.

## Strong/current evidence

### Systems / backend
- Go
- Python
- Linux
- Git
- Docker
- REST/network services
- concurrency
- performance optimization
- mmap / I/O work
- CLI/TUI tooling

### Embedded / physical systems
- STM32
- ESP32
- Raspberry Pi
- embedded C/C++
- Rust on embedded systems
- UART
- SPI
- I2C
- Modbus TCP
- PLC integration
- sensor integration
- PCB-design exposure

### Networking / wireless / telecom
- telecom/RAN deployment operations
- LoRaWAN / LoRa PHY
- Wi-Fi security / packet capture
- Wireshark / PCAP
- asset/site closeout workflows

### AI / signals
- computer vision
- TensorFlow experience
- PyTorch in CableScope
- 1D-CNN/time-series classification
- edge inference
- Hailo/YOLO in current F.L.A.M.E. docs
- LLM APIs / AI agents / AI-assisted automation

### Creative engineering
- Web Audio
- procedural/generative music
- music-theory systems
- Astro/TypeScript personal web work
- Ableton Live
- Bitwig Studio

## Historical/learning exposure
- Figma/web design
- FPGA/Spartan-6 digital design
- Rust CLI learning projects
- Lua interpreter implementation
- cloud foundations
- quantum-computing coursework repo

## Public-site rule

Do not turn this map into a pill wall.

Skills should appear naturally inside project stories and About.

---

# 13. Research, publications, awards and certifications

## Publications / research

### Slipper Zero — **A**
Published in IEEE Xplore / GCWOT 2024. DOI above.

### CableScope manuscript — **B/C**
IEEE-format manuscript exists in repo. **Not evidence of publication.**

### Harmony from Chaos / Diffusion Transformer work — **B/C**
LinkedIn records these as papers being worked on in 2025. No publication claim.

## Awards / recognition

### Avignon fellowship — **A**
- 20/20 jury evaluation;
- top fellow/rank 1 in cohort of 12.

### Echelon'25 — **A**
- 1st place;
- P&ID AI/computer-vision system.

### Aavishkar 2025 — **A**
- Zonal Round recognition for CareFusion;
- advanced to University Round.

### ViSION 2024 — **A**
- Cybersecurity winner;
- Slipper Zero.

### ViSION 2023 — **A**
- Advanced IoT winner — Especially Safe;
- Robotics winner — voice-control robot.

### Buildspace S5 — **A**
- selected from 32,000+ applicants according to current professional sources.

## Certifications — **A as LinkedIn records**

- Foundation of Cloud IoT Edge & ML — NPTEL, Apr 2024
- CCNA 200-301 Network Fundamentals — Simplilearn, Apr 2024
- Google Cloud Computing Foundations: Cloud Computing Fundamentals — Oct 2023
- Google Cloud Computing Foundations: Data, ML, and AI in Google Cloud — Oct 2023
- Google Cloud Computing Foundations: Networking — Oct 2023

These belong in résumé/LinkedIn. The personal site does **not** need a certification section.

---

# 14. Languages

Language details remain in the professional source archives. They are not
required public-site content and are omitted from this edition.

---

# 15. Final site content placement — canonical editorial map

## `/` — quiet entrance

Keep the existing architecture and tone.

### Preserve
- `hey, i'm himu.`
- `I build systems, write things down, and make a little noise.`
- `lately`
- transmissions
- one real photo
- **two** featured project artifacts, not five
- writing interruption
- Lab preview
- Drawer preview
- short About fragment

### Recommended `lately` fields

```text
learning
making
listening
thinking
```

Keep manually curated and truthful; no API dashboard required.

### Featured projects

Default recommendation: keep **Nirvanagni + Ginti** on Home because their existing artifacts are strong and complementary.

CableScope can become prominent inside `/made` rather than forcing a third homepage project.

### Do not add to Home
- employment timeline;
- all awards;
- all releases;
- all skills;
- certification grid;
- all primary projects;
- film top four;
- GitHub activity.

---

## `/made` — finished/serious systems

### Primary project pages

Recommended canonical set:
1. CableScope
2. Nirvanagni
3. LoRaPwn
4. Ginti
5. Slipper Zero

Ordering can be editorial rather than purely chronological.

### Secondary/smaller systems

A restrained secondary group may include, after verification/asset review:
- no-HAL STM32F303RE
- Privacy Pi
- Selene
- FreqSync
- P&ID Vision
- Rangvarna/Paletify if relationship confirmed
- TRAC if enough real material exists
- Dirac LSP
- Samsara

Do not give each one a giant project template.

---

## `/sound` — music identity

Required v0.9 content:
- the two known 2025 releases;
- cover art;
- 3–5 selected locally playable tracks if rights/assets are clean;
- full SoundCloud link;
- current sketches/field recordings;
- Signal pieces/seeds;
- Auralis → Signal lineage.

Tone:
> releases above, workbench below.

Do not recreate Spotify/SoundCloud UI.

---

## `/notes` — thinking, essays, poems

Canonical initial contents:
- Mystery
- Repetition
- Why I Build Weird Things
- user-supplied poems/notes after editorial inventory

No separate top-level poetry route required.

---

## `/lab` — experiments

Keep sparse:
- Signal Field
- Rhythm spacing
- optional Auralis archive/specimen
- future experiments only when they genuinely fit `I wondered what would happen if…`

Do not duplicate `/made`.

---

## `/drawer` — kept material / breadth without bloat

This is where much of the historical profile can live without turning the main site into a résumé.

Priority artifacts:
- real photos;
- current sound scraps;
- old Auralis render/sample;
- `startup.rs` / 101-vector artifact;
- Slipper Zero prototype photo/screenshot;
- CableScope prototype/process image;
- album/process scraps;
- terminal/CLI fragments;
- early project artifacts;
- old website versions in a clearly secondary archive group;
- poems/notes only when better treated as objects than publications.

Captions should stay short and human.

---

## `/about` — connective tissue

Use the canonical About copy in section 4.

About is not a CV and does not need project metrics.

---

## `/signal` — singular immersive exception

Identity/content role:
- culmination of generative-music lineage;
- not the theme of every page;
- eventually magic-first immersive environment;
- advanced system controls hidden behind progressive disclosure.

Refer to the dedicated Signal phase spec for interaction requirements.

---

# 16. Repository inventory and editorial classification

This inventory records repositories visible to the connected GitHub account as of this snapshot. A repository appearing here does **not** prove original authorship.

## 16.1 Canonical primary projects / core source

| Repo | Role |
|---|---|
| `cablescope` | primary CableScope implementation |
| `ginti` | primary Ginti implementation |
| `Slipper-Zero` | primary Slipper Zero implementation |
| `Nirvanagni` | Nirvanagni project source/companion |
| `flame` | Nirvanagni/F.L.A.M.E. code + Writerside documentation |
| `Auralis` | primary Auralis source |
| `nucleo-f303re-no-hal` | CableScope bare-metal STM32 side quest |
| `audbhida` | future canonical `himu.me` implementation |

## 16.2 Supporting/companion repositories

| Repo | Role |
|---|---|
| `cablescope-paper` | CableScope paper/manuscript and figures; **not publication proof** |
| `cablescope_ppt` | CableScope presentation/product-design/documentation assets |
| `Privacy-PI-Web-UI` | companion UI for Privacy Pi |
| `music` | older music-site/audio/archive repository |
| `links` | links.himu.me / canonical calling card |
| `HimuCodes` | GitHub profile readme/assets |
| `TPO-Docs` | training/placement historical docs |

## 16.3 Secondary original projects / side quests

| Repo | Current interpretation |
|---|---|
| `Privacy-Pi` | privacy router/system stack |
| `Paletify` | spectral-color/sensor software; exact relation to Rangvarna requires confirmation |
| `FreqSync` | real-time shared-radio/song-request experiment; stack conflict requires care |
| `Especially-Safe` | early ESP32 secure-IoT project |
| `Voice-Control-Robot-With-Chat-GPT` | early robotics project |
| `Selene` | Rust Lua interpreter/VM experiment |
| `dirac-lsp` | AI-assisted Go LSP experiment |
| `AbleSnatch` | Ableton downloader userscript |
| `terminal.shop` | Go SSH portfolio TUI experiment |
| `samsara` | reproducible dev-environment bootstrap |
| `dotfiles` | personal development environment configs |
| `PyModbusSim` | small/private Modbus simulator/tool; inspect before public claim |
| `screensaver_omarchy` | personal environment experiment; insufficient public detail |
| `northstarapex` | family/client website work, not automatically part of personal engineering portfolio |
| `intuitive-ai-academy` | private project; insufficient verified context here |

## 16.4 Learning/coursework/small exercises

These are real learning history but should not become portfolio projects simply because they exist:

- `C-programs`
- `Arduino`
- `Tic-Tac-Toe`
- `Guessing-Game`
- `Skill_Lab`
- `http-server`
- `sha256-cracker`
- `DSA-Notes`
- `Quantum-Compute-NPTEL`
- `Effective-C`
- `echor`
- `grep-clone`
- `embedded-rust-template`
- `IPMV`
- `Cohort2.0` (insufficient context)
- `codespacers` (insufficient context)

Use only if a specific artifact becomes personally meaningful.

## 16.5 Portfolio/site design history

These are **site iterations**, not separate identity products for the final visitor:

- `himu.me` — older static personal site/writing system
- `himu.design` — current legacy deployed portfolio/content source
- `portfolio` — older portfolio iteration
- `air` — scroll-driven experimental portfolio
- `hey` — earlier “little signal” portfolio iteration
- `himu.me-demo` — private demo iteration
- `readme` — private/identity support

After v1, preserve/archive as history; do not make the new site depend on visitors understanding them.

## 16.6 External/forked/provenance-unclear — do not claim as authored without verification

- `revanced-patches`
- `laf` — README identifies IOActive LoRaWAN Auditing Framework upstream; **not LoRaPwn**
- `swot`
- `helix-assist` — current README/module references `leona/helix-assist`; provenance must be confirmed before claiming authorship

If any of these contains original contributions by Himu, document the contribution specifically rather than claiming the whole project.

---

# 17. Known conflicts and confirmation queue

These are the fields Codex must **not decide by itself**.

## Required before v1

### 1. Canonical public email
The calling-card and professional sources disagree. Himu must choose a canonical
public address; no address is selected or reproduced here.

### 2. Pravideon end date
- LinkedIn: Apr 2025
- current résumé: May 2025

Public safe fallback: `2024–2025`.

### 3. Education start month
- LinkedIn: Oct 2022
- résumé: Nov 2022

Public safe fallback: `2022–2026`.

### 4. Nirvanagni final model stack
- résumé: TensorFlow / 150K images
- current project docs: YOLO/Hailo/GStreamer

Need user decision on which phase/final build the project page should describe.

### 5. Nirvanagni patent / Fire India Expo
Old portfolio docs claim these. Current supplied résumé/LinkedIn files do not establish them.

Require confirmation/evidence before canonical publication.

### 6. CableScope final metrics/publication status
- README: >95% confidence
- current manuscript: 96.25% validation accuracy, <240 ms
- manuscript repo is not proof of publication.

User should approve final metric and publication wording.

### 7. FreqSync stack
- LinkedIn, Writerside plan and current backend code differ.

If surfaced publicly, describe behavior rather than stack until reconciled.

### 8. Paletify ↔ Rangvarna relationship
Do not merge names/projects without user confirmation.

### 9. Privacy Pi smart-contract history
LinkedIn says it existed; current README doesn't establish it.

Treat as historical until source is located.

### 10. Album/release taxonomy and track mapping
Two 2025 releases are source-backed. Confirm whether each is best labeled album/EP and confirm mappings for tracks beyond the five explicitly mapped in old `Sounds.astro`.

### 11. Film top four
Legacy site snapshot only; user should confirm if carried forward anywhere.

---

# 18. Things this canonical profile deliberately does not turn into public sections

Even though the facts exist, **do not create**:

- `/skills`
- `/awards`
- `/certifications`
- `/languages`
- `/career`
- `/cinema` by default
- `/poetry` by default
- `/github-repos`

The final site is richer when those facts appear where they matter instead of being taxonomized.

Examples:
- 20/20 belongs inside LoRaPwn.
- Echelon belongs beside P&ID Vision/Pravideon.
- ViSION belongs in Slipper Zero/early history.
- Buildspace belongs beside Auralis.
- technologies belong inside the projects that used them.

---

# 19. Canonical copy snippets

These are approved starting points, not mandatory slogans.

## Homepage

> hey, i'm himu.
>
> I build systems,
> write things down,
> and make a little noise.

## Made index

Possible understated framing:

> things that made it far enough to become systems.

Avoid `selected work`.

## Sound

Possible framing:

> releases, sketches, and machines that make a little noise.

or retain the quieter current eyebrow:

> a little noise, with room around it

but remove `For now, a small generated sketch.` once the real music catalog is migrated.

## Lab

> i made this.

Keep the existing distinction from Drawer.

## Drawer

> things i kept.

## About

> on the other end of this

Keep it human, not résumé-like.

## Internal mantra

> Don't design Himu. Document Himu.

---

# 20. Editorial decision matrix

When deciding whether something belongs on `himu.me`, ask:

### Full Made page
Use when the work has:
- meaningful technical depth;
- a clear original contribution;
- enough evidence/assets;
- enough importance to Himu's story.

### Lab
Use when:
- it exists because of curiosity/experimentation;
- the interaction/process is the point;
- it is more interesting to try than to explain as a case study.

### Drawer
Use when:
- it is a real artifact;
- unfinished/odd/historical/personal is part of the value;
- a short caption says enough.

### Notes
Use when:
- the thought is the artifact;
- prose/poetry deserves to stand on its own.

### Sound
Use when:
- it is a release, sketch, field recording, source material or generative sound work.

### Do not publish
Use when:
- evidence is weak;
- authorship is unclear;
- it is client/private operational data;
- it adds résumé density without revealing anything;
- it is only present because the repo exists.

---

# 21. Update protocol

This document should evolve conservatively.

When the user supplies poems, notes, music metadata, project evidence or corrections:

1. preserve the original file;
2. add it to the source registry;
3. update the relevant project/content record;
4. resolve any conflict explicitly;
5. change public copy only in the appropriate phase/PR;
6. record new claims as A/B/C/X rather than silently promoting them.

When a new repo appears:

- inspect its README/code first;
- determine authorship/provenance;
- classify it;
- do not automatically feature it.

When a current role/project changes:

- update this source file first;
- then update site content from it.

---

# 22. Final canonical profile summary for agents

If an agent needs the shortest correct mental model, use this:

**Himanshu Tiwari (`himu`) is an Electronics & Telecommunications engineer, currently working in network deployment/RAN operations at StarTech Networks. His technical history spans embedded systems, industrial automation, wireless/security research, edge AI/computer vision, networking, systems programming and performance tooling. Important bodies of work include CableScope, Nirvanagni, LoRaPwn, Ginti and Slipper Zero. He completed a 2025 research fellowship at Université d'Avignon, where he led technical work on LoRaPwn and received a 20/20 jury evaluation. Before that he led embedded-systems work at Pravideon. He also makes electronic music, with two releases recorded in 2025, and has been exploring procedural/generative composition since Auralis in Buildspace S5 in 2024; Signal Field is the current continuation of that interest. He writes, follows films and photos/rabbit holes, and prefers a personal site that documents these threads rather than branding them into a generic multi-hyphenate identity.**

The public site should reveal this progressively:

> **quiet person → serious systems → real music/writing → accumulated scraps → one deep generative environment.**
