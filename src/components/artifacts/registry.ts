import Ginti from './Ginti.astro';
import Tracker from './Tracker.astro';
import type { ArtifactName } from '../../data/artifacts';
export const artifactComponents = { terminal: Ginti, tracker: Tracker } satisfies Record<ArtifactName, typeof Ginti>;
