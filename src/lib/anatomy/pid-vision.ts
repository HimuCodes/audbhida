/**
 * Reading the Drawing — the P&ID Vision plate.
 *
 * A synthetic engineering sheet is scanned once. As the scanline passes a
 * symbol it receives a recognition mark and a structured output line appears.
 * No confidence scores are invented — recognition is shown as binary and the
 * output stays symbolic. The source drawing stays visible underneath the
 * interpretation.
 */

export type SheetKind = 'tank' | 'pump' | 'valve' | 'instrument' | 'junction';

export interface SheetSymbol {
  id: string;
  kind: SheetKind;
  /** Tag as it appears on the sheet / in the output. */
  tag: string;
  /** Recognition centre x in viewBox units. */
  x: number;
  /** Structured output line, derived from the drawing itself. */
  output: string;
}

export const SHEET_SYMBOLS: SheetSymbol[] = [
  { id: 't02', kind: 'tank', tag: 'T-02', x: 96, output: 'T-02 / tank' },
  { id: 'p101', kind: 'pump', tag: 'P-101', x: 250, output: 'P-101 / pump' },
  { id: 'v04', kind: 'valve', tag: 'V-04', x: 372, output: 'V-04 / valve' },
  { id: 'pic', kind: 'instrument', tag: 'PIC-07', x: 486, output: 'PIC-07 / instrument' },
  { id: 'j1', kind: 'junction', tag: 'J-1', x: 594, output: 'line / connected' },
];

export const SCAN = { x0: 36, x1: 724 };
export const SEQUENCE_MS = 2200;

/** Scanline position in viewBox units at progress p. */
export function scanX(p: number): number {
  const progress = Math.max(0, Math.min(1, p));
  return SCAN.x0 + progress * (SCAN.x1 - SCAN.x0);
}

export interface ScanState {
  scanX: number;
  /** Symbol ids the scanline has passed. */
  recognized: string[];
  outputLines: string[];
  done: boolean;
}

export function scanState(p: number): ScanState {
  const progress = Math.max(0, Math.min(1, p));
  const x = scanX(progress);
  const passed = SHEET_SYMBOLS.filter((symbol) => x >= symbol.x);
  return {
    scanX: x,
    recognized: passed.map((symbol) => symbol.id),
    outputLines: passed.map((symbol) => symbol.output),
    done: progress >= 1,
  };
}
