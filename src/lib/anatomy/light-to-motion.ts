/**
 * Light → Motion — the Nirvanagni plate.
 *
 * The camera field is a percentage grid; the vision layer reports grid
 * offsets; the PLC direction follows; the suppression head follows the
 * direction. Follow lag in the component is presentation only, never
 * described as measured hardware latency.
 */

/** Field bounds in percent of the camera frame. */
export const FIELD = { minX: 6, maxX: 94, minY: 8, maxY: 92 };

/** Deadband half-width in grid units — inside it the PLC holds. */
export const DEADBAND = 6;

export function clampPos(x: number, y: number): { x: number; y: number } {
  return {
    x: Math.max(FIELD.minX, Math.min(FIELD.maxX, x)),
    y: Math.max(FIELD.minY, Math.min(FIELD.maxY, y)),
  };
}

/** Percent positions → signed grid units relative to the frame centre. */
export function gridOffset(x: number, y: number): { gx: number; gy: number } {
  return {
    gx: Math.round((x - 50) * 0.8),
    gy: Math.round((y - 50) * 0.6),
  };
}

export function formatOffset(gx: number, gy: number): string {
  const fmt = (n: number) => `${n < 0 ? '−' : '+'}${Math.abs(n).toString().padStart(2, '0')}`;
  return `x ${fmt(gx)} / y ${fmt(gy)}`;
}

/** Suppression head angles in degrees, clamped to the yoke's travel. */
export function headAngles(x: number, y: number): { pan: number; tilt: number } {
  const clamp = (n: number, lim: number) => Math.max(-lim, Math.min(lim, n));
  return {
    pan: clamp((x - 50) * 0.9, 42),
    tilt: clamp((y - 50) * 0.55, 26),
  };
}

export interface HeadPose { pan: number; tilt: number }
/** A held axis keeps its displayed pose, rather than following the target. */
export function commandedPose(x: number, y: number, current: HeadPose): HeadPose {
  const { gx, gy } = gridOffset(x, y);
  const requested = headAngles(x, y);
  return {
    pan: Math.abs(gx) >= DEADBAND ? requested.pan : current.pan,
    tilt: Math.abs(gy) >= DEADBAND ? requested.tilt : current.tilt,
  };
}

export function isHolding(x: number, y: number): boolean {
  const { gx, gy } = gridOffset(x, y);
  return Math.abs(gx) < DEADBAND && Math.abs(gy) < DEADBAND;
}

/** PLC direction string, e.g. "PAN RIGHT + TILT UP" or "HOLD". */
export function plcOutput(x: number, y: number): string {
  if (isHolding(x, y)) return 'HOLD';
  const { gx, gy } = gridOffset(x, y);
  const parts: string[] = [];
  if (Math.abs(gx) >= DEADBAND) parts.push(gx > 0 ? 'PAN RIGHT' : 'PAN LEFT');
  if (Math.abs(gy) >= DEADBAND) parts.push(gy > 0 ? 'TILT DOWN' : 'TILT UP');
  return parts.join(' + ');
}
