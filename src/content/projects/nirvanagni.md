---
title: Nirvanagni
nameNote: "My name for a fire-suppression project, bringing together quenching and fire."
nameScript: "निर्वाण + अग्नि"
nameLanguage: sa
year: 2025
description: We taught a camera to see fire and tell a machine where to point water.
tags: [vision, controls, plc]
artifact: tracker
status: project
overview:
  - "Light → information → motion."
  - "A camera locates the fire. Its position becomes information a machine can act on. Nirvanagni / Project F.L.A.M.E. connected that vision pipeline to an industrial control system during my embedded-systems work at Pravideon in 2024–2025."
relatedProjects: ["pid-vision","cablescope"]
---
## Closing the loop

<figure class="project-flow">
<figcaption>Light → information → motion</figcaption>
<ol>
<li><div><strong>Camera frames</strong><small>The video input</small></div></li>
<li><div><strong>GStreamer → YOLO / Hailo</strong><small>Video processing and fire detection on the Raspberry Pi / Hailo AI Kit</small></div></li>
<li><div><strong>Fire coordinates → target grid</strong><small>Map the detected position to control directions.</small></div></li>
<li><div><strong>Modbus TCP → Delta PLC</strong><small>Send the control information to the industrial controller.</small></div></li>
<li><div><strong>Movement / pump / relays</strong><small>PLC outputs become physical actuation.</small></div></li>
</ol>
</figure>

The Raspberry Pi and Hailo AI Kit handled the video and detection side. Target coordinates were mapped into grid/control logic and sent to the Delta PLC over Modbus TCP. The PLC controlled movement and pump actuation through its outputs and relays.

The useful part was the connection between the two halves: a detected location had to become a direction and an actuation decision, not just a box drawn around a flame.

## A small study of the same relationship

The interactive study lets you move a detected target, inspect its grid offset and control command, and watch the head respond. Inside the central deadband, each axis holds its current pose. The angles and brief follow lag are illustrative; the study does not run the camera model or connect to hardware.

I keep it here because moving a target makes that relationship easier to see than a list of components does.

