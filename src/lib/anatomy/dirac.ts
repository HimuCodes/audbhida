/**
 * Between Editor and Model — the Dirac plate.
 *
 * The editor asks a structured question; the language server decides what
 * context leaves and what response comes back. Four request modes change the
 * context packet, the route and the returned fragment. Dirac is the middle
 * mechanism — the plate is a switchboard, not a brain.
 */

export type DiracMode = 'completion' | 'explain' | 'fix' | 'comment';

/** Context sources the editor can offer; each mode ships a subset. */
export const CONTEXT_SOURCES = ['open file', 'cursor line', 'imports', 'selection', 'diagnostics', 'symbol table'] as const;

export interface ModeSpec {
  label: string;
  /** Which context leaves the editor for this request. */
  context: Array<(typeof CONTEXT_SOURCES)[number]>;
  /** What comes back, shown as a fragment. */
  response: string;
}

export const MODES: Record<DiracMode, ModeSpec> = {
  completion: {
    label: 'completion',
    context: ['cursor line', 'imports', 'symbol table'],
    response: 'fmt.Fprint* — suggestion at the cursor',
  },
  explain: {
    label: 'explain',
    context: ['open file', 'imports', 'symbol table'],
    response: 'what this handler does, in one paragraph',
  },
  fix: {
    label: 'fix',
    context: ['cursor line', 'diagnostics'],
    response: 'nil check added before the map access',
  },
  comment: {
    label: 'comment',
    context: ['open file', 'cursor line', 'selection'],
    response: 'doc comment drafted above the function',
  },
};

export const MODE_KEYS = Object.keys(MODES) as DiracMode[];

export function contextFor(mode: DiracMode): Array<(typeof CONTEXT_SOURCES)[number]> {
  return MODES[mode].context;
}

export function responseFor(mode: DiracMode): string {
  return MODES[mode].response;
}
