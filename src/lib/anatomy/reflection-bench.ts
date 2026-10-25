/**
 * Reflection Bench — the CableScope plate.
 *
 * One timeline drives the physical cable view and the idealised TDR trace.
 * The trace is the recorded voltage over time, so it grows left-to-right on
 * the same clock the pulse travels. A single impedance discontinuity of the
 * chosen character sits at the chosen position; beyond it the line is
 * matched, so there is exactly one return. Nothing here is measured data.
 */

export type TerminationKey = 'open' | 'short' | 'resistance' | 'matched';
export type FaultPosition = 'near' | 'mid' | 'end';

export interface Termination {
  label: string;
  /** Reflection coefficient Γ = (ZL − Z0) / (ZL + Z0), normalised line. */
  rho: number;
  /** What the return looks like, in words for the readout. */
  note: string;
  /** Discontinuity tag on the bench. */
  tag: string;
  /** Static svg description, also used as the settled aria-label. */
  description: string;
}

export const TERMINATIONS: Record<TerminationKey, Termination> = {
  open: {
    label: 'open circuit',
    rho: 1,
    note: 'same polarity, full amplitude',
    tag: 'OPEN',
    description: 'An open circuit returns the pulse with the same polarity at full amplitude.',
  },
  short: {
    label: 'short circuit',
    rho: -1,
    note: 'opposite polarity, full amplitude',
    tag: 'SHORT',
    description: 'A short circuit returns the pulse inverted, cancelling the line voltage at the fault.',
  },
  resistance: {
    label: '3×Z₀ joint',
    rho: 0.5,
    note: 'same polarity, reduced amplitude',
    tag: '3×Z₀',
    description: 'A joint three times the line impedance returns a reduced positive reflection.',
  },
  matched: {
    label: 'matched Z₀ — no discontinuity',
    rho: 0,
    note: 'no reflection — the energy is absorbed',
    tag: 'Z₀',
    description: 'A matched line has no discontinuity; the pulse is absorbed and the trace stays flat after the launch.',
  },
};

export const FAULT_POSITIONS: Record<FaultPosition, { label: string; frac: number }> = {
  near: { label: 'near end', frac: 0.3 },
  mid: { label: 'mid-line', frac: 0.6 },
  end: { label: 'end of line', frac: 1 },
};

/** Bench geometry, shared with the component markup (viewBox 760×400). */
export const CABLE = { x1: 0, x2: 600, y: 36 };
export const PULSE_LENGTH = 30;

/** Trace geometry (same viewBox). Levels are multiples of the incident step. */
export const TRACE = {
  x0: 36,
  xEnd: 708,
  xLaunch: 56,
  yBase: 308,
  yUnit: 40,
  top: 196,
  bottom: 356,
};

/** One-way transit in sequence progress for a full-length line. */
export const TRAVEL = 0.45;
export const SEQUENCE_MS = 1500;

export function faultX(frac: number): number {
  return CABLE.x1 + frac * (CABLE.x2 - CABLE.x1);
}

/** Where the return step lands on the recorded trace, in viewBox units. */
export function markerX(frac: number): number {
  return TRACE.xLaunch + 2 * TRAVEL * frac * (TRACE.xEnd - TRACE.xLaunch);
}

function levelY(level: number): number {
  return TRACE.yBase - level * TRACE.yUnit;
}

/** Head position of the outgoing pulse, or null once it has reached its end. */
export function outgoingHead(key: TerminationKey, frac: number, p: number): number | null {
  const target = TERMINATIONS[key].rho === 0 ? 1 : frac;
  const span = TRAVEL * target;
  if (p >= span) return null;
  return CABLE.x1 + (Math.max(0, p) / span) * (faultX(target) - CABLE.x1);
}

/** Head position of the returning pulse, or null before reflection/when absorbed. */
export function returningHead(key: TerminationKey, frac: number, p: number): number | null {
  if (TERMINATIONS[key].rho === 0) return null;
  const start = TRAVEL * frac;
  const end = 2 * TRAVEL * frac;
  if (p < start || p >= end) return null;
  const t = (p - start) / (end - start);
  return faultX(frac) - t * (faultX(frac) - CABLE.x1);
}

/**
 * How far the trace has been recorded (x in viewBox units) at sequence
 * progress p. The recording front moves at constant speed; the reflection
 * step lands exactly when the return reaches the source.
 */
export function traceDrawX(p: number): number {
  const progress = Math.max(0, Math.min(1, p));
  return TRACE.xLaunch + progress * (TRACE.xEnd - TRACE.xLaunch);
}

/**
 * The idealised TDR trace, clipped at drawX. Levels: flat 0 before launch,
 * a step to the incident level at launch, a step to 1+Γ when the return
 * arrives. A matched line keeps the incident level.
 */
export function tracePath(key: TerminationKey, frac: number, drawX: number): string {
  const rho = TERMINATIONS[key].rho;
  const x = Math.max(TRACE.x0, Math.min(TRACE.xEnd, drawX));
  const points: Array<[number, number]> = [[TRACE.x0, levelY(0)]];
  let level = 0;
  const events: Array<[number, number]> = [[TRACE.xLaunch, 1]];
  if (rho !== 0) events.push([markerX(frac), 1 + rho]);
  for (const [ex, nextLevel] of events) {
    if (x <= ex) break;
    points.push([ex, levelY(level)], [ex, levelY(nextLevel)]);
    level = nextLevel;
  }
  points.push([x, levelY(level)]);
  return points.map(([px, py], i) => `${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`).join(' ');
}

/** Fully settled trace for reduced motion / no-run states. */
export function settledTracePath(key: TerminationKey, frac: number): string {
  return tracePath(key, frac, TRACE.xEnd);
}

export interface BenchFrame {
  outgoing: number | null;
  returning: number | null;
  polarity: 1 | -1;
  drawX: number;
  reflected: boolean;
  done: boolean;
}

export function benchFrame(key: TerminationKey, frac: number, p: number): BenchFrame {
  const progress = Math.max(0, Math.min(1, p));
  return {
    outgoing: outgoingHead(key, frac, progress),
    returning: returningHead(key, frac, progress),
    polarity: TERMINATIONS[key].rho >= 0 ? 1 : -1,
    drawX: traceDrawX(progress),
    reflected: progress >= TRAVEL * (TERMINATIONS[key].rho === 0 ? 1 : frac),
    done: progress >= 1,
  };
}

export function formatRho(rho: number): string {
  if (rho === 0) return '0 — none';
  const sign = rho > 0 ? '+' : '−';
  return `${sign}${Math.abs(rho).toFixed(2)}`;
}
