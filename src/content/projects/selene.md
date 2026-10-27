---
title: Selene
nameNote: "Named for the Moon."
description: Following a small program from source text into a Rust virtual machine.
status: language experiment
type: experiment
artifact: selene
tags: [rust, parsing, virtual-machines]
overview:
  - "Selene is a language experiment in Rust, organized around a lexer, parser, bytecode, values and execution state. Its source includes a Lua input example."
  - "The interesting boundary is where written syntax becomes an instruction that changes the machine's state."
relatedProjects: [dirac, auralis]
links:
  - label: project source
    href: https://github.com/HimuCodes/Selene
---
## Reading is different from running

Tokenizing source, parsing its structure and executing bytecode are separate responsibilities. Keeping those stages visible makes it possible to inspect where an input becomes an operation and where that operation changes a value.

The study follows a small program through those boundaries. Each illustrated instruction changes the stack, variables or output. The parser stage provides context for the execution trace rather than presenting bytecode as if it appeared from nowhere.

## A deliberately small explanation

The example is a schematic study of the runtime, with its instruction vocabulary checked against the implementation. It is not a claim of complete Lua compatibility, complete language coverage or a browser port of the interpreter.

The original repository remains the evidence for the implementation. The figure makes a smaller relationship inspectable: a sequence of instructions has consequences that can be followed one step at a time.

## Nearby experiments

[Dirac](/made/dirac/) works on the editor-facing side of programming tools. [Auralis](/made/auralis/) is another Rust experiment, concerned with turning musical rules into events rather than source text into execution.
