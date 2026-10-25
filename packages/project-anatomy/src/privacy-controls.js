const paintPrivacy=frame=>{
  if(id!=='privacy-pi')return;
  attr(svg.querySelector('[data-block-stop]'),'opacity',frame.blocked&&time>=1.2?1:0);
  for(const [key,value]of [['dns-outcome',frame.dnsOutcome],['app-outcome',frame.appOutcome],['dns-record',frame.dnsRecord],['route-record',frame.appRecord]]){const node=root.querySelector(`[data-${key}]`);if(node.textContent!==value)node.textContent=value;}
  for(const item of root.querySelectorAll('[data-privacy-step]')){const phase=item.dataset.privacyStep;item.classList.toggle('active',frame.phase===phase);if(frame.phase===phase)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');}
};
