---
title: Samsara
nameNote: "The Sanskrit cycle of existence and rebirth; here, a machine rebuilt into a familiar working life."
nameScript: "संसार"
nameLanguage: sa
description: Setting up a development machine, then running the setup again.
status: personal tooling
type: tool
artifact: samsara
tags: [linux, configuration, automation]
overview:
  - "Samsara describes a reproducible bootstrap for a fresh Omarchy development machine: packages, dotfiles, shells, toolchains and the tools around them."
  - "Its second run matters as much as its first. Existing state should be checked and reused rather than installed again simply because the script ran again."
relatedProjects: [dirac, privacy-pi]
links:
  - label: project source
    href: https://github.com/HimuCodes/Samsara
---
## Writing down the environment

The setup includes cloning and stowing dotfiles, installing packages, configuring Ghostty and the shell, and managing Go, Node and Python through mise. Rust's toolchain and tools such as Helix, tmux, starship and lazygit are part of the environment too, alongside SSH-agent and Git configuration.

These pieces have different jobs, but they belong to the same practical question: what does a fresh machine need before it is ready for the work?

## The return trip

The study keeps each setup stage beside its result. On the first illustrated run, the environment is installed. On the second, the same stages check the state that is already there.

This is a two-run explanation of the project's idempotent setup direction. It does not execute shell commands, install packages or reproduce a real machine's logs in the browser.

## Configuration as part of a system

[Privacy Pi](/made/privacy-pi/) is concerned with the configured responsibilities of network services. Samsara is concerned with recreating the environment around development tools, including workflows such as [Dirac](/made/dirac/).
