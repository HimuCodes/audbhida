export const artifactDefinitions = {
  tracker: { label: 'Fire tracking control loop' },
  terminal: { label: 'Word counter' },
  reflectometer: { label: 'Cable reflection study' },
  radio: { label: 'LoRaPwn research layers' },
  capture: { label: 'Packet capture formats' },
};
export type ArtifactName = keyof typeof artifactDefinitions;
export const isArtifactName = (value: unknown): value is ArtifactName => typeof value === 'string' && Object.hasOwn(artifactDefinitions, value);
