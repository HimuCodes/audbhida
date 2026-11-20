export interface ArtifactDefinition { label: string; layout?: 'compact' | 'wide' }
export const artifactDefinitions = {
  trace: { label: 'Trace silent signal studies', layout: 'wide' },
  tracker: { label: 'Fire tracking control loop', layout: 'wide' },
  terminal: { label: 'Word counter' },
  reflectometer: { label: 'CableScope hardware and pulse reflection', layout: 'wide' },
  radio: { label: 'LoRaPwn research layers', layout: 'wide' },
  capture: { label: 'Slipper Zero hardware and wireless observation', layout: 'wide' },
  privacy: { label: 'Privacy Pi hardware and DNS flow', layout: 'wide' },
  pid: { label: 'Synthetic P&ID recognition and connections', layout: 'wide' },
  selene: { label: 'Parser and virtual-machine study', layout: 'wide' },
  dirac: { label: 'Editor context and provider path', layout: 'wide' },
  samsara: { label: 'Repeatable machine setup', layout: 'wide' },
  auralis: { label: 'Phrase, rhythm and note correspondence', layout: 'wide' },
  'reflection-study': { label: 'CableScope signal path', layout: 'wide' },
  'capture-study': { label: 'Capture formats and evidence', layout: 'wide' },
  'privacy-study': { label: 'DNS and application routing', layout: 'wide' },
} satisfies Record<string, ArtifactDefinition>;
export function artifactLayout(name: keyof typeof artifactDefinitions): 'compact' | 'wide' {
  return (artifactDefinitions[name] as ArtifactDefinition).layout ?? 'compact';
}
export type ArtifactName = keyof typeof artifactDefinitions;
export const isArtifactName = (value: unknown): value is ArtifactName => typeof value === 'string' && Object.hasOwn(artifactDefinitions, value);
