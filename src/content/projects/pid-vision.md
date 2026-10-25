---
title: P&ID Vision
year: 2025
description: Reading a process drawing as components and connections, not just pixels.
status: hackathon prototype
type: research
artifact: pid
tags: [computer-vision, diagrams, recognition]
overview:
  - "Our team built a P&ID schematic-analysis prototype during the 24-hour Echelon'25 hackathon. The work combined blueprint parsing, symbol recognition and component analysis."
  - "A list of recognized objects is only part of the answer. A useful interpretation also needs to say what connects to what."
relatedProjects: [nirvanagni]
---
## From symbols to relationships

A piping and instrumentation diagram encodes equipment, flow connections and instrumentation. Recognizing a symbol gives it a name. Recovering an endpoint relationship gives that name a place in the system.

The study above preserves its input drawing while it produces output. Selecting a recognized component or connection highlights its corresponding record. Connections become available only when the example has recognized both required endpoints.

## The example and the project

The browser drawing is synthetic. Its symbols and output relationships are a small explanation of the problem, not a recorded detector run or an accuracy benchmark. It includes a sensing relationship as well as flow connections so that every line is not treated as the same kind of link.

The team placed first at Echelon'25. That is a result of the hackathon prototype; it does not turn this browser illustration into a production plant-analysis system.

## Another way to use vision

[Nirvanagni](/made/nirvanagni/) connects a detected location to a physical control decision. This project connects recognized marks to a structured interpretation of a drawing. They share the question of what useful information should come after recognition.
