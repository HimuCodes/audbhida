import Ginti from './Ginti.astro';
import Tracker from '../lab/anatomy/LightToMotion.astro';
import Reflectometer from '../lab/anatomy/ReflectionBench.astro';
import RadioLayers from './RadioLayers.astro';
import CaptureFormats from './CaptureFormats.astro';
import type { ArtifactName } from '../../data/artifacts';
export const artifactComponents = { terminal: Ginti, tracker: Tracker, reflectometer: Reflectometer, radio: RadioLayers, capture: CaptureFormats } satisfies Record<ArtifactName, typeof Ginti>;
