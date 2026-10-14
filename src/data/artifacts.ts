export const artifactDefinitions = {
  tracker: { label: 'Fire tracking control loop' },
  terminal: { label: 'Word counter' },
};
export type ArtifactName = keyof typeof artifactDefinitions;
export const isArtifactName = (value: unknown): value is ArtifactName => typeof value === 'string' && Object.hasOwn(artifactDefinitions, value);
