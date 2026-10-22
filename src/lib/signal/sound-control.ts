import {subscribeSound,toggleSound} from './session.ts';
const bound=new WeakMap<HTMLElement,()=>void>();
export function bindSoundControl(button:HTMLElement){
  const old=bound.get(button);if(old)return old;
  button.removeAttribute('disabled');
  const unsubscribe=subscribeSound(({enabled,wanted,starting})=>{
    const label=button.querySelector('[data-sound-label]');
    if(label)label.textContent=enabled?'sound on':starting?'starting':wanted?'resume sound':'sound off';
    else button.textContent=enabled?'sound ●':starting?'sound …':wanted?'resume sound ○':'sound ○';
    button.setAttribute('aria-pressed',String(enabled));
    button.setAttribute('aria-label',enabled?'Mute Audbhida':'Enable Audbhida sound');
  });
  button.addEventListener('click',toggleSound);
  const dispose=()=>{unsubscribe();button.removeEventListener('click',toggleSound);bound.delete(button);};
  bound.set(button,dispose);return dispose;
}
