---
title: Ginti / गिनती
nameNote: "Counting, in Hindi."
nameScript: "गिनती"
nameLanguage: hi
year: 2026
description: A tiny word counter I wrote while learning Go.
tags: [go, cli]
artifact: terminal
status: project
type: tool
links:
  - label: source and benchmark method
    href: https://github.com/HimuCodes/ginti
overview:
  - "A file goes in. A few numbers come out."
  - "ginti means “counting” in Hindi — a word counter felt like it should say exactly what it does."
  - "This browser version lets you try the central interaction: give it some text, then count its words, lines, and characters. The original is a command-line tool written in Go."
relatedProjects: ["cablescope"]
---
## Learning Go by counting

I built Ginti while learning Go deeply enough to rely on it for [CableScope's serial gateway](/made/cablescope/). A word counter made a useful small problem: the output is simple, while the route to getting it quickly has plenty of room underneath it.

The first version read runes through a buffered reader. Then came raw-byte processing with a 32 KB buffer and an ASCII state machine, splitting the file across workers with `ReadAt`, assembly-optimized newline counting through `bytes.Count`, a whitespace lookup table, and finally zero-copy memory mapping.

The concurrency work included peeking across chunk boundaries so a word split between workers would still be counted once. When memory mapping is unavailable, the implementation falls back to the `ReadAt` path.

## One documented workload

The README records this progression on a **1.1 GB text workload**:

| Implementation | Recorded time |
| --- | --- |
| Rune-reading baseline | 6.43 s |
| Buffer + ASCII state machine | 1.49 s |
| `ReadAt` + multi-core concurrency | 0.31 s |
| Memory mapping | 0.25 s |
| GNU `wc` reference | 2.70 s |

The reported peak speedup is **approximately 10.58×** on the documented machine: an AMD Ryzen 5 5600H, NVMe storage, 16 GB DDR4, Arch Linux, and Go 1.24+. Cache state and workload shape matter. The repository includes the benchmark method and reference workload; these are its recorded CLI results, not timings from the browser study below.

The [actual benchmark screenshot](/drawer/#ginti-benchmark) keeps the cold-cache, warm-cache, and parallel-chunk runs together.

The repository also documents where generative-AI assistance entered the later optimization work. The earlier development through the concurrency branch was done without it.

