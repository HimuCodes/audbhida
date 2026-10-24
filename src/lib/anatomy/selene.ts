/**
 * Tiny Moon VM — the Selene plate.
 *
 * A few lines of Lua become tokens, instructions, stack changes and output.
 * The steps are a fixed, honest walkthrough of the real pipeline stages
 * (lexer → parser → bytecode → VM); nothing here pretends to be an editable
 * interpreter.
 */

export const SOURCE_LINES = ['a = 2 + 3', 'print(a)'];

export const TOKENS: string[][] = [
  ['a', '=', '2', '+', '3'],
  ['print', '(', 'a', ')'],
];

/** Bytecode for the sample, in execution order. */
export interface Op {
  code: string;
  /** Stack after this op executes. */
  stack: string[];
  /** Output produced by this op, if any. */
  output?: string;
}

export const BYTECODE: Op[] = [
  { code: 'LOAD 2', stack: ['2'] },
  { code: 'LOAD 3', stack: ['2', '3'] },
  { code: 'ADD', stack: ['5'] },
  { code: 'STORE a', stack: [] },
  { code: 'LOAD a', stack: ['5'] },
  { code: 'PRINT', stack: [], output: '5' },
];

export const STAGE_NAMES = ['source', 'tokens', 'bytecode', 'vm'] as const;
export type StageName = (typeof STAGE_NAMES)[number];

export interface VmState {
  stage: StageName;
  /** Index of the current bytecode op, or −1 outside the VM stage. */
  opIndex: number;
  stack: string[];
  output: string;
  done: boolean;
}

/** Total steps: one per pipeline stage before the VM, plus one per bytecode op. */
export const TOTAL_STEPS = 2 + BYTECODE.length;

export function vmState(step: number): VmState {
  const s = Math.max(0, Math.min(TOTAL_STEPS, step));
  if (s === 0) return { stage: 'source', opIndex: -1, stack: [], output: '', done: false };
  if (s === 1) return { stage: 'tokens', opIndex: -1, stack: [], output: '', done: false };
  if (s === 2) return { stage: 'bytecode', opIndex: -1, stack: [], output: '', done: false };
  const opIndex = s - 3;
  const op = BYTECODE[opIndex];
  const output = BYTECODE.slice(0, opIndex + 1).map((o) => o.output).filter(Boolean).join('');
  return { stage: 'vm', opIndex, stack: op ? [...op.stack] : [], output, done: s === TOTAL_STEPS };
}

export function stepForward(step: number): number {
  return Math.min(TOTAL_STEPS, step + 1);
}

export function stepBack(step: number): number {
  return Math.max(0, step - 1);
}
