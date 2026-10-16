import {initialState, type SignalState} from '../../src/lib/signal/store.ts';
import {createGarden, feedGarden} from '../../src/lib/signal/garden.ts';
import {generatePhrase} from '../../src/lib/signal/generator.ts';

/** Private capture/test replay of the unchanged clock's four-bar windows.
 * Managed entry primes only topology; all visual material still consumes real events.
 * No URL override, alternate audio state, or public test route is introduced.
 */
export function visualReplay(seed: string, until = 60, mobile = false) {
  const state: SignalState = {...initialState(seed), entropy: .75}, garden = createGarden(seed, mobile ? 420 : 1000), step = 60 / state.bpm / 4;
  garden.nodes[0].born = -64 * step;
  for (const event of generatePhrase(state)) feedGarden(garden, event, (event.step - 64) * step, state);
  const events = [];
  for (let cycle = 0; cycle * 64 * step <= until; cycle++) {
    const variation = state.mutation ? Math.floor(cycle / Math.max(1, 5 - state.mutation)) : 0;
    for (const event of generatePhrase(state, variation, cycle)) {
      const at = (cycle * 64 + event.step) * step + (event.microtiming ?? 0);
      if (at <= until) events.push({event, at});
    }
  }
  events.sort((a, b) => a.at - b.at);
  return {state, garden, events};
}
