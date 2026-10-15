---
title: Nirvanagni
year: 2025
description: We taught a camera to see fire and tell a machine where to point water.
tags: [vision, controls, plc]
artifact: tracker
status: project
---
Light → information → motion.

A camera locates the fire. Its position becomes information a machine can act on. Nirvanagni / Project F.L.A.M.E. connected that vision pipeline to an industrial control system during my embedded-systems work at Pravideon in 2024–2025.

## Closing the loop

```text
camera frames
      ↓
GStreamer → YOLO / Hailo
      ↓
fire coordinates → target grid
      ↓
Modbus TCP → Delta PLC
      ↓
movement / pump / relays
```

The Raspberry Pi and Hailo AI Kit handled the video and detection side. Target coordinates were mapped into grid/control logic and sent to the Delta PLC over Modbus TCP. The PLC controlled movement and pump actuation through its outputs and relays.

The useful part was the connection between the two halves: a detected location had to become a direction and an actuation decision, not just a box drawn around a flame.

## A small study of the same relationship

The interactive study below lets you move a target through that loop. It illustrates the relationship between position and control output; it does not run the camera model or connect to hardware.

I keep it here because moving a target makes that relationship easier to see than a list of components does.
