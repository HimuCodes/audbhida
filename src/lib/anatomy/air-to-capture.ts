/**
 * Air → Capture — the Slipper Zero plate.
 *
 * Synthetic traffic only: two stations, three marked packets, one observing
 * board. A packet becomes a line in capture.pcap when it crosses the
 * observation line. A synthetic matched M1/M2 pair, with network metadata
 * assumed known, permits historical HCCAPX extraction. No real traffic.
 */

export type PacketKind = 'BEACON' | 'DATA' | 'EAPOL M1' | 'EAPOL M2';

export interface Packet {
  kind: PacketKind;
  /** Which of the two air paths this packet travels. */
  arc: 0 | 1;
  /** Sequence progress (0..1) when the packet leaves. */
  t0: number;
  /** Fraction of the sequence spent in flight. */
  dur: number;
}

export const PACKETS: Packet[] = [
  { kind: 'BEACON', arc: 0, t0: 0.0, dur: 0.4 },
  { kind: 'DATA', arc: 1, t0: 0.16, dur: 0.4 },
  { kind: 'EAPOL M1', arc: 0, t0: 0.34, dur: 0.44 },
  { kind: 'EAPOL M2', arc: 1, t0: 0.54, dur: 0.44 },
];

export const SEQUENCE_MS = 2600;
/** Maximum ticks kept in the pcap specimen. */
export const PCAP_CAP = 8;

/** Quadratic air paths (viewBox coordinates, shared with the component). */
export const AIR_PATHS: Array<{ p0: { x: number; y: number }; c: { x: number; y: number }; p1: { x: number; y: number } }> = [
  { p0: { x: 74, y: 74 }, c: { x: 236, y: 8 }, p1: { x: 398, y: 74 } },
  { p0: { x: 74, y: 92 }, c: { x: 236, y: 40 }, p1: { x: 398, y: 92 } },
];

function quadPoint(t: number, a: { x: number; y: number }, c: { x: number; y: number }, b: { x: number; y: number }): { x: number; y: number } {
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
  };
}

/** Position of packet i at sequence progress p, plus capture bookkeeping. */
export function packetAt(i: number, p: number): { x: number; y: number; visible: boolean; captured: boolean } {
  const packet = PACKETS[i];
  const t = (p - packet.t0) / packet.dur;
  if (t < 0) return { x: 0, y: 0, visible: false, captured: false };
  if (t > 1) return { x: 0, y: 0, visible: false, captured: true };
  const path = AIR_PATHS[packet.arc];
  const point = quadPoint(Math.max(0, Math.min(1, t)), path.p0, path.c, path.p1);
  return { x: point.x, y: point.y, visible: true, captured: t >= 0.5 };
}

export interface CaptureState {
  pcapTicks: Array<PacketKind>;
  hccapxReady: boolean;
  observing: boolean;
  observedCount: number;
}

export function captureState(p: number, omitSecond = false): CaptureState {
  const progress = Math.max(0, Math.min(1, p));
  const pcapTicks: Array<PacketKind> = [];
  let hccapxReady = false;
  for (let i = 0; i < PACKETS.length; i++) {
    const { captured } = packetAt(i, progress);
    if (captured && !(omitSecond && PACKETS[i].kind === 'EAPOL M2')) {
      pcapTicks.push(PACKETS[i].kind);
    }
  }
  // This synthetic exchange represents a matched M1/M2 pair, with the
  // network metadata assumed known. An arbitrary EAPOL frame is insufficient.
  hccapxReady = pcapTicks.includes('EAPOL M1') && pcapTicks.includes('EAPOL M2');
  const observing = progress > 0 && progress < 1;
  return {
    pcapTicks: pcapTicks.slice(-PCAP_CAP),
    hccapxReady,
    observing,
    observedCount: pcapTicks.length,
  };
}
