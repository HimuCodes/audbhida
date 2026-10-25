export interface ArtifactDefinition { label: string; layout?: 'compact' | 'wide' }
export const artifactDefinitions = {
  tracker: { label: 'Fire tracking control loop', layout: 'wide' },
  terminal: { label: 'Word counter' },
  reflectometer: { label: 'Cable reflection study', layout: 'wide' },
  radio: { label: 'LoRaPwn research layers', layout: 'wide' },
  capture: { label: 'Packet capture formats', layout: 'wide' },
} satisfies Record<string, ArtifactDefinition>;
export function artifactLayout(name: keyof typeof artifactDefinitions): 'compact' | 'wide' {
  return (artifactDefinitions[name] as ArtifactDefinition).layout ?? 'compact';
}
export type ArtifactName = keyof typeof artifactDefinitions;
export const isArtifactName = (value: unknown): value is ArtifactName => typeof value === 'string' && Object.hasOwn(artifactDefinitions, value);
