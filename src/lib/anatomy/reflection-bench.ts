/**
 * Reflection Bench — the CableScope plate.
 *
 * One timeline drives the physical cable view and the idealised TDR trace.
 * The trace is the recorded voltage over time, so it grows left-to-right on
 * the same clock the pulse travels. Nothing here is measured data.
 */

export type TerminationKey = 'open' | 'short' | 'resistance' | 'matched';

export interface Termination {
  label: string;
  /** Reflection coefficient Γ = (ZL − Z0) / (ZL + Z0), normalised line. */
  rho: number;
  /** What the return looks like, in words for the readout. */
  note: string;
  /** Termination block caption on the bench. */
  tag: string;
  /** Static svg description, also used as the settled aria-label. */
  description: string;
}

export const TERMINATIONS: Record<TerminationKey, Termination> = {
  open: {
    label: 'open end',
    rho: 1,
    note: 'same polarity, full amplitude',
    tag: 'OPEN',
    description: 'An open end returns the pulse with the same polarity at full amplitude.',
  },
  short: {
    label: 'shorted end',
    rho: -1,
    note: 'opposite polarity, full amplitude',
    tag: 'SHORT',
    description: 'A shorted end returns the pulse inverted, cancelling the line voltage at the end.',
  },
  resistance: {
    label: '3×Z₀ termination',
    rho: 0.5,
    note: 'same polarity, reduced amplitude',
    tag: '3×Z₀',
    description: 'A termination three times the line impedance returns a reduced positive reflection.',
  },
  matched: {
    label: 'matched Z₀',
    rho: 0,
    note: 'no reflection — the energy is absorbed',
    tag: 'Z₀',
    description: 'A matched end absorbs the pulse; the trace stays flat after the launch.',
  },
};

/** Bench geometry, shared with the component markup (viewBox 760×400). */
export const CABLE = { x1: 104, x2: 636, y: 88 };
export const PULSE_LENGTH = 30;

/** Trace geometry (same viewBox). Levels are multiples of the incident step. */
export const TRACE = {
  x0: 36,
  xEnd: 708,
  xLaunch: 56,
  xReturn: 460,
  yBase: 308,
  yUnit: 40,
  top: 196,
  bottom: 356,
};

/** Full sequence progress is 0..1; the return crosses the trace marker here. */
const P_LAUNCH = 0.02;
const P_REFLECT = 0.5;
const P_DONE = 0.92;
export const P_RETURN_AT_MARKER = 0.6323;

export const SEQUENCE_MS = 1500;

function levelY(level: number): number {
  return TRACE.yBase - level * TRACE.yUnit;
}

/** Head position of the outgoing pulse, or null once it has reached the end. */
export function outgoingHead(p: number): number | null {
  if (p >= P_REFLECT) return null;
  const t = Math.max(0, p) / P_REFLECT;
  return CABLE.x1 + t * (CABLE.x2 - CABLE.x1);
}

/** Head position of the returning pulse, or null before reflection/when absorbed. */
export function returningHead(key: TerminationKey, p: number): number | null {
  if (TERMINATIONS[key].rho === 0 || p < P_REFLECT) return null;
  const t = (p - P_REFLECT) / (0.9 - P_REFLECT);
  if (t >= 1) return null;
  return CABLE.x2 - t * (CABLE.x2 - CABLE.x1);
}

/**
 * How far the trace has been recorded (x in viewBox units) at sequence
 * progress p. Piecewise so the reflection step lands exactly when the
 * returning pulse passes the marker.
 */
export function traceDrawX(p: number): number {
  if (p <= 0) return TRACE.x0;
  if (p >= P_DONE) return TRACE.xEnd;
  if (p < P_LAUNCH) return TRACE.x0;
  if (p < P_RETURN_AT_MARKER) {
    const t = (p - P_LAUNCH) / (P_RETURN_AT_MARKER - P_LAUNCH);
    return TRACE.xLaunch + t * (TRACE.xReturn - TRACE.xLaunch);
  }
  const t = (p - P_RETURN_AT_MARKER) / (P_DONE - P_RETURN_AT_MARKER);
  return TRACE.xReturn + t * (TRACE.xEnd - TRACE.xReturn);
}

/**
 * The idealised TDR trace, clipped at drawX. Levels: flat 0 before launch,
 * a step to the incident level at launch, a step to 1+Γ when the return
 * arrives. A matched line keeps the incident level.
 */
export function tracePath(key: TerminationKey, drawX: number): string {
  const rho = TERMINATIONS[key].rho;
  const x = Math.max(TRACE.x0, Math.min(TRACE.xEnd, drawX));
  const points: Array<[number, number]> = [[TRACE.x0, levelY(0)]];
  let level = 0;
  const events: Array<[number, number]> = [[TRACE.xLaunch, 1]];
  if (rho !== 0) events.push([TRACE.xReturn, 1 + rho]);
  for (const [ex, nextLevel] of events) {
    if (x <= ex) break;
    points.push([ex, levelY(level)], [ex, levelY(nextLevel)]);
    level = nextLevel;
  }
  points.push([x, levelY(level)]);
  return points.map(([px, py], i) => `${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`).join(' ');
}

/** Fully settled trace for reduced motion / no-run states. */
export function settledTracePath(key: TerminationKey): string {
  return tracePath(key, TRACE.xEnd);
}

export interface BenchFrame {
  outgoing: number | null;
  returning: number | null;
  polarity: 1 | -1;
  drawX: number;
  reflected: boolean;
  done: boolean;
}

export function benchFrame(key: TerminationKey, p: number): BenchFrame {
  const progress = Math.max(0, Math.min(1, p));
  const out = outgoingHead(progress);
  const ret = returningHead(key, progress);
  return {
    outgoing: out,
    returning: ret,
    polarity: TERMINATIONS[key].rho >= 0 ? 1 : -1,
    drawX: traceDrawX(progress),
    reflected: progress >= P_REFLECT,
    done: progress >= P_DONE,
  };
}

export function formatRho(rho: number): string {
  if (rho === 0) return '0 — none';
  const sign = rho > 0 ? '+' : '−';
  return `${sign}${Math.abs(rho).toFixed(2)}`;
}
