/**
 * Below the Abstraction — the LoRaPwn plate.
 *
 * A stack of removable covers over one radio. Selecting a depth states what
 * the work touched at that depth and how much of the radio is under direct
 * control. Depth order is fixed; the radio is the same chirp at every depth.
 */

export interface StackLayer {
  key: string;
  /** Short code for the depth gauge. */
  code: string;
  name: string;
  /** One line on the cover itself. */
  line: string;
  /** What selecting this depth exposes. */
  exposes: string;
  /** What is under direct control at this depth. */
  control: string;
}

export const STACK_LAYERS: StackLayer[] = [
  {
    key: 'application',
    code: 'APP',
    name: 'application / auditing',
    line: 'vendor SDK · JSON uplinks',
    exposes: 'Audit work starts here: packets through the vendor API, where the radio is only a library call.',
    control: 'the vendor SDK',
  },
  {
    key: 'mac',
    code: 'MAC',
    name: 'LoRaWAN MAC',
    line: 'class A uplinks · OTAA join · duty cycle',
    exposes: 'Join procedures, class A window timing and duty-cycle discipline — the protocol above the radio.',
    control: 'framing and join timing',
  },
  {
    key: 'crypto',
    code: 'CRY',
    name: 'cryptography',
    line: 'ChaCha20-Poly1305 on the device',
    exposes: 'ChaCha20-Poly1305 running on the constrained device itself.',
    control: 'the cipher on-device',
  },
  {
    key: 'hal',
    code: 'HAL',
    name: 'custom HAL / drivers',
    line: 'direct register + SPI control',
    exposes: 'A custom hardware abstraction layer: bare-metal drivers talking to the transceiver over SPI.',
    control: 'transceiver registers',
  },
  {
    key: 'phy',
    code: 'PHY',
    name: 'LoRa PHY',
    line: 'SF · BW · CR · preamble — the chirps themselves',
    exposes: 'The physical layer: spreading factor, bandwidth, coding rate and preamble, set by hand.',
    control: 'the raw chirps',
  },
];

/** Reported metrics, kept scoped to the cryptographic operations, per the project page. */
export const CRYPTO_NOTE =
  'reported research results: 90% lower energy for cryptographic operations; 10× faster execution from custom firmware work. These are not outputs of this study.';

/** Semtech AN1200.86: one symbol spans 2^SF chips at the fixed bandwidth. */
export function symbolDurationMs(spreadingFactor: number, bandwidthHz = 125000): number {
  return 1000 * 2 ** spreadingFactor / bandwidthHz;
}

/** A frequency/time sketch, not a sampled RF waveform; SF7..9 share one axis. */
export function symbolRamp(spreadingFactor: number): string {
  const width = 288 * symbolDurationMs(spreadingFactor) / symbolDurationMs(9);
  return `M 24 112 L ${(24 + width).toFixed(2)} 24`;
}

export type LayerPosition = 'above' | 'selected' | 'below';

export function layerPositions(selected: number): LayerPosition[] {
  const clamped = Math.max(0, Math.min(STACK_LAYERS.length - 1, selected));
  return STACK_LAYERS.map((_, i) => (i < clamped ? 'above' : i === clamped ? 'selected' : 'below'));
}

export function nextSelection(selected: number, key: string): number {
  const count = STACK_LAYERS.length;
  const wrap = (n: number) => (n + count) % count;
  switch (key) {
    case 'ArrowDown':
    case 'ArrowRight':
      return wrap(selected + 1);
    case 'ArrowUp':
    case 'ArrowLeft':
      return wrap(selected - 1);
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return selected;
  }
}

/**
 * One chirp, rising in frequency, as a static polyline path (viewBox 120×28).
 * Deterministic; drawn once at each render.
 */
export function chirpPath(width = 120, height = 28, cycles = 3): string {
  const points: string[] = [];
  const steps = 72;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const freq = 1 + t * cycles; // chirp: frequency rises over the symbol
    const y = height / 2 - (height / 2 - 2) * Math.sin(2 * Math.PI * freq * t);
    points.push(`${i === 0 ? 'M' : 'L'} ${(t * width).toFixed(1)} ${y.toFixed(1)}`);
  }
  return points.join(' ');
}
