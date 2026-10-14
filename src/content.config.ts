import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { isArtifactName, type ArtifactName } from './data/artifacts';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({ title: z.string(), year: z.number(), description: z.string(), tags: z.array(z.string()), artifact: z.custom<ArtifactName>(isArtifactName, 'Unknown artifact; register it in src/data/artifacts.ts'), status: z.string() })
});
const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notes' }),
  schema: z.object({ title: z.string(), date: z.string(), description: z.string(), kind: z.string().default('fragment') })
});
const transmissions = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/transmissions' }),
  schema: z.object({ date: z.string(), href: z.string(), label: z.string() })
});
const drawer = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/drawer' }),
  schema: z.object({ title: z.string(), date: z.string(), href: z.string(), description: z.string(), kind: z.enum(['file', 'image', 'audio']).default('file'), alt: z.string().optional() }).refine(item => item.kind !== 'image' || Boolean(item.alt), 'Images need alt text')
});
const sound = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/sound' }),
  schema: z.object({ title: z.string(), seed: z.string(), description: z.string() })
});
export const collections = { projects, notes, transmissions, drawer, sound };
