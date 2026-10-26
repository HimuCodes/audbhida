import {ISO_CSS} from './kit/iso-kit.mjs';
import * as cable from './cablescope-figure.mjs';
import * as pi from './privacy-pi-figure.mjs';
import * as slipper from './slipper-zero-figure.mjs';
import {hardwareDefinitions} from './definitions.mjs';

export const hardwareModels = {
  cablescope: {...hardwareDefinitions.cablescope,figure:cable},
  'privacy-pi': {...hardwareDefinitions['privacy-pi'],figure:pi},
  'slipper-zero': {...hardwareDefinitions['slipper-zero'],figure:slipper},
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
