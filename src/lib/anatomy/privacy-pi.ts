/**
 * Route This — the Privacy Pi plate.
 *
 * One small Linux box changes the route traffic takes. The four modes are
 * cumulative: each adds a module to the path through the box. Module names
 * come from the project's documented stack (Pi-hole, Unbound, WireGuard,
 * Privoxy, Tor).
 */

export type PiMode = 'standard' | 'enhanced' | 'maximum' | 'paranoid';

export interface PiModule {
  key: string;
  label: string;
}

export const PI_MODULES: PiModule[] = [
  { key: 'dns', label: 'DNS' },
  { key: 'unbound', label: 'UNBOUND' },
  { key: 'wireguard', label: 'WIREGUARD' },
  { key: 'privoxy', label: 'PRIV' },
  { key: 'tor', label: 'TOR' },
];

export const PI_MODES: Record<PiMode, { label: string; modules: string[]; route: string }> = {
  standard: {
    label: 'standard',
    modules: ['dns'],
    route: 'DNS filtered at the box',
  },
  enhanced: {
    label: 'enhanced',
    modules: ['dns', 'unbound'],
    route: 'filtered DNS, resolved by Unbound',
  },
  maximum: {
    label: 'maximum',
    modules: ['dns', 'unbound', 'wireguard', 'privoxy'],
    route: 'tunnelled over WireGuard, filtered by Privoxy',
  },
  paranoid: {
    label: 'paranoid',
    modules: ['dns', 'unbound', 'wireguard', 'privoxy', 'tor'],
    route: 'everything on — exit through Tor',
  },
};

export const PI_MODE_KEYS = Object.keys(PI_MODES) as PiMode[];

/** Ordered module keys active for a mode, in path order. */
export function activeModules(mode: PiMode): string[] {
  return PI_MODULES.map((m) => m.key).filter((key) => PI_MODES[mode].modules.includes(key));
}

export function routeNote(mode: PiMode): string {
  return PI_MODES[mode].route;
}
