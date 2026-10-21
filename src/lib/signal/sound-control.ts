import {subscribeSound,toggleSound} from './session.ts';
const bound=new WeakSet<HTMLElement>();
export function bindSoundControl(button:HTMLElement){
  if(bound.has(button))return;bound.add(button);
  button.removeAttribute('disabled');
  subscribeSound(({enabled,wanted,starting})=>{
    const label=button.querySelector('[data-sound-label]');
    if(label)label.textContent=enabled?'sound on':starting?'starting':wanted?'resume sound':'sound off';
    else button.textContent=enabled?'sound ●':starting?'sound …':wanted?'resume sound ○':'sound ○';
    button.setAttribute('aria-pressed',String(enabled));
    button.setAttribute('aria-label',enabled?'Mute Audbhida':'Enable Audbhida sound');
  });
  button.addEventListener('click',toggleSound);
}
