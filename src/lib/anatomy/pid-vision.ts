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

/** Flow connections and the side-mounted instrument's sensing relationship. */
export const SHEET_CONNECTIONS = [
  {id:'tank-pump',label:'T-02 → P-101',path:'M116 150H226',requires:['t02','p101']},
  {id:'pump-valve',label:'P-101 → V-04',path:'M274 150H336',requires:['p101','v04']},
  {id:'valve-junction',label:'V-04 → J-1',path:'M408 150H594',requires:['v04','j1']},
  {id:'instrument-line',label:'PIC-07 senses the V-04 → J-1 line',path:'M486 110V150',requires:['pic','v04','j1']},
  {id:'junction-out',label:'J-1 → outlet',path:'M594 150H712',requires:['j1']},
] as const;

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
  connections: string[];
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
    connections: SHEET_CONNECTIONS.filter(link=>link.requires.every(id=>passed.some(symbol=>symbol.id===id))).map(link=>link.id),
    done: progress >= 1,
  };
}
