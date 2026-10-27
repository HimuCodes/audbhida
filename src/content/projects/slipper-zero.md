---
title: Slipper Zero
nameNote: "A small nod to Flipper Zero, on ESP32 hardware."
year: 2024
description: An ESP32 prototype for studying the Wi-Fi packets around us.
status: research prototype
artifact: capture
type: research
tags: [esp32, wireless, security]
doi: 10.1109/GCWOT63882.2024.10805625
links:
  - label: project source
    href: https://github.com/HimuCodes/Slipper-Zero
  - label: paper / IEEE Xplore
    href: https://ieeexplore.ieee.org/document/10805625
overview:
  - "Before the LoRa work in Avignon, there was an ESP32 and a lot of Wi-Fi traffic to understand."
  - "Slipper Zero was an early wireless-security research prototype: a small platform for studying packet capture and common Wi-Fi attack and defence workflows in controlled testing."
  - "I co-authored the Slipper Zero paper, published in IEEE Xplore and presented at the Global Conference on Wireless and Optical Technologies (GCWOT 2024) in Málaga, Spain."
technicalArtifact: capture-study
relatedProjects: ["lorapwn","privacy-pi"]
paper:
  title: "Slipper Zero: Exploring Wi-Fi Security Vulnerabilities and Attack Implementations on ESP32 Microcontrollers"
  kind: "camera-ready paper"
  authors:
    - "Himanshu Tiwari"
    - "Atharva Tomar"
    - "Sarthak Patil"
    - "Siddhesh Patil"
    - "Jyoti Gangane"
    - "Sandeep Kate"
  summary: "An ESP32-based study of Wi-Fi packet capture and security testing. The paper explains the prototype, the exchanges it observed and the implications of putting that work on inexpensive hardware."
  pdf: /papers/slipper-zero.pdf
---
## What the prototype did

- Captured PMKIDs and WPA/WPA2 handshakes, including passive capture.
- Explored deauthentication, denial-of-service testing, and rogue/duplicate access points.
- Saved traffic as PCAP and converted captured handshake data to HCCAPX for analysis elsewhere.
- Exposed a management access point and browser interface that could be used from a phone.

The firmware used ESP-IDF. The work was about making the packet-level behavior visible on inexpensive embedded hardware, and understanding the security implications of that accessibility.

## Built with a lineage

The repository credits Flipper Zero, Marauder by JustCallMeKoko, and risinek's ESP32 Penetration Tool as inspirations. The browser interface came from WiFiManager and risinek's UI when the intended display did not work properly. That borrowed interface is [kept in the Drawer](/drawer/#slipper-ui), with its credit attached.

This was an early part of the wireless-security thread that later led to [LoRaPwn](/made/lorapwn/).

