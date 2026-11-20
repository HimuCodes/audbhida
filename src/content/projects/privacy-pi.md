---
title: Privacy Pi
description: A small Linux machine that makes DNS and application routes easier to inspect.
status: personal system
type: system
artifact: privacy
technicalArtifact: privacy-study
tags: [raspberry-pi, linux, networking]
overview:
  - "Privacy Pi brings DNS filtering, resolution and application proxies onto one Raspberry Pi/Linux system. The useful question is which request actually passes through which service."
  - "Pi-hole and Unbound handle one path. Privoxy and optional Tor forwarding handle requests from applications configured to use the proxy. Those are different jobs."
relatedProjects: [samsara, slipper-zero, cablescope]
links:
  - label: project source
    href: https://github.com/HimuCodes/Privacy-Pi
---
## One host, several responsibilities

The project combines Pi-hole, Unbound, WireGuard, Tor and Privoxy with Docker Compose, a REST dashboard API and a Go terminal interface. Its selectable modes bring services together, but an enabled service is not proof that every packet travels through it.

The routing study below follows the distinction that matters here: a DNS lookup can be permitted and forwarded, or stopped at Pi-hole. A separate application request can go directly to its destination, through Privoxy, or through Privoxy's Tor forwarding.

## Making a mode understandable

The DNS and application records in that study are synthetic examples. The blocked ad-domain lookup uses an explicitly chosen NULL reply; it does not establish the exact blocking mode of the project installation. The permitted application request is independent of that lookup.

The source configuration also has unfinished routing details. In particular, the maximum-mode VPN route is not implemented, and DNS mode wiring has unresolved details. The study therefore makes no default-VPN or universal Tor-routing claim.

That boundary is part of the project story: knowing that a daemon is running is different from understanding the route that a particular request takes.

## Other kinds of system work

[Samsara](/made/samsara/) tackles recreating a development environment. Privacy Pi tackles the responsibilities and paths of network services. [Slipper Zero](/made/slipper-zero/) looks at a different part of the networking stack: the wireless exchange itself.
