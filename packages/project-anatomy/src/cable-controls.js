const cableBasis=svg.querySelector('[data-cable-basis]'),cablePath=svg.querySelector('[data-path=outgoing]');
const cableStart=cableBasis?cablePath.getPointAtLength(0):null;
const paintCable=frame=>{
  if(id!=='cablescope')return;
  const distance=state.load===3?1:state.distance,dx=Number(cableBasis.dataset.unitX),dy=Number(cableBasis.dataset.unitY),delta=228*(distance-.65);
  root.querySelector('[data-setting=distance]').value=String(distance);
  svg.querySelectorAll('[data-part=moving-load]').forEach(node=>{attr(node,'transform',`translate(${delta*dx} ${delta*dy})`);node.classList.toggle('load-response',!!frame.faultPulse);});
  svg.querySelectorAll('[data-cable-variant]').forEach(node=>attr(node,'opacity',Number(node.dataset.cableVariant)===distance?1:0));
  attr(cablePath,'d',`M${cableStart.x} ${cableStart.y}L${cableStart.x+228*distance*dx} ${cableStart.y+228*distance*dy}`);
  attr(svg.querySelector('[data-dot=outgoing]'),'r',frame.returning?2+3*frame.amplitude:4);
  svg.querySelector('[data-load-name]').textContent=['OPEN','SHORT','3× Z₀','Z₀'][state.load];
  for(const [component,path]of Object.entries(frame.traces))attr(root.querySelector(`[data-wave="${component}"]`),'d',path);
  for(const step of root.querySelectorAll('[data-cable-stage]')){const n=Number(step.dataset.cableStage);step.classList.toggle('active',frame.stage===n);step.classList.toggle('complete',frame.stage>n);if(frame.stage===n)step.setAttribute('aria-current','step');else step.removeAttribute('aria-current');}
  root.querySelector('[data-cable-result]').textContent=frame.result;
  root.querySelector('[data-cable-location]').textContent=frame.stage<5?'pending':state.load===3?'no fault location':`${state.distance.toFixed(2)} × reference length`;
};
