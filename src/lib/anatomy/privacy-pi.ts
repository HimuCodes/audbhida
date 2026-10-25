/** Privacy-Pi configuration 45f1a984. DNS and application requests differ.
 * The unimplemented maximum-mode default VPN route is not illustrated.
 */
export const DNS_PATH = ['device','Pi-hole','Unbound','resolver'] as const;
export const PI_MODES = {
  standard: {label:'standard',services:['Pi-hole','Unbound'],traffic:['application','internet'],note:'Direct application traffic; DNS is filtered separately.'},
  enhanced: {label:'enhanced / proxy',services:['Pi-hole','Unbound','WireGuard','Privoxy'],traffic:['proxy-aware app','Privoxy','internet'],note:'Privoxy forwards directly. The running WireGuard service is not proof of a default VPN route.'},
  paranoid: {label:'paranoid / proxy',services:['Pi-hole','Unbound','WireGuard','Privoxy','Tor'],traffic:['proxy-aware app','Privoxy','Tor','internet'],note:'Privoxy forwards proxy-aware application requests to the Tor SOCKS service.'},
} as const;
export type PiMode = keyof typeof PI_MODES;
export const PI_MODE_KEYS = Object.keys(PI_MODES) as PiMode[];
export function activeModules(mode:PiMode):readonly string[]{return PI_MODES[mode].services;}
export function routeNote(mode:PiMode):string{return PI_MODES[mode].note;}
export function lanePath(count:number):string {
  const step=300/Math.max(1,count-1);
  return Array.from({length:count},(_,i)=>`${i===0?'M':'L'} ${30+i*step} 24`).join(' ');
}
