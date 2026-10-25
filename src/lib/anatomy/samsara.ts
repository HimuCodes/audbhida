/**
 * Rebirth — the Samsara plate.
 *
 * A fresh machine is rebuilt from a bootstrap reel: packages, dotfiles, shell,
 * editor, runtimes, ssh, git. The first run installs each stage; a second run
 * checks each stage and finds it present — idempotence made visible. No
 * terminal logs are dumped; stages are shown as states only.
 */

export interface Stage {
  key: string;
  label: string;
}

export const STAGES: Stage[] = [
  { key: 'packages', label: 'packages' },
  { key: 'dotfiles', label: 'dotfiles' },
  { key: 'shell', label: 'shell' },
  { key: 'editor', label: 'editor' },
  { key: 'runtimes', label: 'runtimes' },
  { key: 'ssh', label: 'ssh-agent' },
  { key: 'git', label: 'git config' },
];

export const FIRST_RUN_MS = 2800;
export const RERUN_MS = 1500;

export type StageStatus = 'pending' | 'working' | 'installed' | 'checking' | 'ok';

export interface RunState {
  stages: StageStatus[];
  complete: boolean;
  runs: number;
}

/**
 * Stage states at progress p of the given run. Each stage gets an equal
 * slice of the sequence. On a rerun every stage checks, then reports ok —
 * nothing reinstalls.
 */
export function runState(p: number, rerun: boolean, runs = rerun ? 2 : 1): RunState {
  const count = STAGES.length;
  const progress = Math.max(0, Math.min(1, p));
  const stages: StageStatus[] = STAGES.map((_, i) => {
    const slice = 1 / count;
    const start = i * slice;
    const end = start + slice;
    if (progress >= end) return rerun ? 'ok' : 'installed';
    if (progress > start) return rerun ? 'checking' : 'working';
    return 'pending';
  });
  return { stages, complete: progress >= 1, runs };
}

/** How many machine layers are present: none before the first run, all after. */
export function layerCount(state: RunState): number {
  if(state.runs>=2) return STAGES.length;
  return state.stages.filter((status) => status === 'installed' || status === 'ok').length;
}

export function machineLine(state: RunState): string {
  if (state.complete && state.runs >= 2) return 'environment ready — idempotent';
  if (state.complete) return 'environment ready';
  if (state.runs >= 2) return 'checking the existing environment';
  if (state.runs === 1 && layerCount(state) === 0) return 'empty machine';
  return 'building';
}
