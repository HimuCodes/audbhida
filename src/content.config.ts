import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { projectSchema, noteSchema, drawerSchema, soundSchema } from './data/content-schemas';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: projectSchema
});
const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notes' }),
  schema: noteSchema
});
const transmissions = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/transmissions' }),
  schema: z.object({ date: z.string(), href: z.string(), label: z.string() })
});
const drawer = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/drawer' }),
  schema: drawerSchema
});
const sound = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/sound' }),
  schema: soundSchema
});
export const collections = { projects, notes, transmissions, drawer, sound };
