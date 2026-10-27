---
title: Dirac
nameNote: "A nod to Paul Dirac and the audio company of the same name."
description: An editor request, a chosen piece of context, and a response that has somewhere to go.
status: developer-tooling prototype
type: tool
artifact: dirac
tags: [go, lsp, editor-tools]
overview:
  - "Dirac is a Go LSP bridge for Helix-style workflows. It combines document state, ordinary language-server features and commands that send editor context to a provider."
  - "The important input is not just the instruction. It is the part of the document that accompanies it."
relatedProjects: [selene, samsara]
---
## Keeping the request attached to the document

The implementation includes a document store, completions, hover and code actions, along with proxying to another language server. Its provider clients include Ollama and Mistral, and its AI commands cover improvement, fixes and comment generation.

The study presents a continuous path from editor input through context selection to a provider and response. Its example and context behavior are checked against the project source; unsupported modes are not added to make the interface look fuller.

## An explanation, not a connected assistant

The response in the browser is a schematic example. The figure does not read local files, contact a provider, require a key or make a live model call. Response text stays in wrapping HTML so that it can be read as text instead of squeezed into a diagram slot.

The study follows the editor request through the tool's documented stages. It focuses on how document context accompanies the command, rather than exposing the full implementation.

## Around the editor

[Selene](/made/selene/) explores how a program is represented and executed. [Samsara](/made/samsara/) describes a repeatable development environment, including the editor and terminal tools around that work.
