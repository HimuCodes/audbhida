import {ISO_CSS} from './kit/iso-kit.mjs';
import * as cable from './cablescope-figure.mjs';
import * as pi from './privacy-pi-figure.mjs';
import * as slipper from './slipper-zero-figure.mjs';

export const hardwareModels = {
  cablescope: {name:'CableScope',figure:cable,motion:{pieces:{nucleo:-7,tdr:23},scale:4.25,elevation:37,flow:'reflection'},
    descriptions:['The Nucleo and custom TDR board, assembled.','The TDR shield lifts above the STM32 base.','An illustrative pulse travels down the cable and reflects from a fault.'],
    readout:'4.72 m · illustrative open fault',detail:'47.2 ns round trip · v = 2 × 10⁸ m/s'},
  'privacy-pi': {name:'Privacy Pi',figure:pi,motion:{pieces:{board:0,cooler:16},scale:3.8,elevation:37,flow:'network'},
    descriptions:['The Raspberry Pi 5 board, assembled.','The cooling fins lift to reveal the processor.','Illustrative DNS requests enter the Ethernet interface and filtered replies leave.'],
    readout:'Pi-hole + Unbound',detail:'Illustrative DNS flow; application routes are separate.'},
  'slipper-zero': {name:'Slipper Zero',figure:slipper,motion:{pieces:{board:0,module:18},scale:7.3,elevation:37,flow:'radio'},
    descriptions:['The supplied ESP32-C6 reference board, assembled.','The processor module lifts above the board.','Illustrative RF arcs show wireless observation; there is no live capture.'],
    readout:'2.4 GHz · illustrative RF',detail:'ESP32-C6 hardware reference; original research firmware is separate.'},
};

// Only SVG drawing rules are needed. Exclude donor plates, tours and animations.
const drawingCss=ISO_CSS.slice(ISO_CSS.indexOf('.iso-svg{'),ISO_CSS.indexOf('@keyframes'));
const scope=(css,selector)=>css.replace(/(^|})([^{}]+)\{/g,(_,edge,selectors)=>edge+selectors.split(',').map(s=>`${selector} ${s.trim()}`).join(',')+'{');
export function renderHardware(project,instance){
  const model=hardwareModels[project];
  if(!model||!/^[a-z][a-z0-9-]*$/.test(instance))throw new Error('Invalid hardware model or instance');
  const svg=model.figure.buildFigure().svg
    .replace(/\bid="([^"]+)"/g,(_,id)=>`id="${instance}-${id}"`)
    .replace(/url\(#([^)]+)\)/g,(_,id)=>`url(#${instance}-${id})`)
    .replaceAll('on scroll','when Structure is selected');
  const selector=`[data-hardware-project="${project}"]`;
  return {svg,css:scope(drawingCss+model.figure.materialCss,selector),model};
}
