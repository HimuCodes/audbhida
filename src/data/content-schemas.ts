import { z } from 'astro/zod';
import { isArtifactName, type ArtifactName } from './artifacts.ts';

const text = z.string().min(1);
const date = z.string().date();
const year = z.number().int().min(1900).max(2100);
const publicUrl = z.string().url().refine(value => /^https?:\/\//.test(value), 'Use an HTTP(S) public URL');
const localAsset = text.refine(value => value.startsWith('/') && !value.startsWith('//'), 'Use a local asset path beginning with /');
const publicLinks = z.array(z.object({ label: text, href: publicUrl })).default([]);

// description is the existing summary field; keep one name for it.
export const projectSchema = z.object({
  title: text,
  year: year.optional(),
  date: date.optional(),
  description: text,
  status: text,
  paper: z.object({
    title: text,
    kind: z.enum(['manuscript','camera-ready paper','research report']),
    authors: z.array(text).min(1),
    summary: text,
    publication: z.object({venue:text,location:text,url:publicUrl}).optional(),
    pdf: text.regex(/^\/papers\/[a-z0-9-]+\.pdf$/),
  }).optional(),
  nameNote: text.optional(),
  nameScript: text.optional(),
  nameLanguage: z.enum(['sa', 'hi']).optional(),
  type: z.enum(['system', 'tool', 'research', 'experiment']).optional(),
  tags: z.array(text).default([]),
  links: publicLinks,
  source: publicUrl.optional(),
  doi: text.regex(/^10\.\d{4,9}\/\S+$/, 'Use a DOI identifier, not a publication claim').optional(),
  artifact: z.custom<ArtifactName>(isArtifactName, 'Unknown artifact; register it in src/data/artifacts.ts').optional(),
  overview: z.array(text).min(1),
  technicalArtifact: z.custom<ArtifactName>(isArtifactName, 'Unknown technical artifact').optional(),
  relatedProjects: z.array(text.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)).default([]),
});

// Dates and summaries are optional: unknown metadata must stay unknown.
export const noteSchema = z.object({
  title: text,
  date: date.optional(),
  description: text.optional(),
  kind: z.enum(['fragment', 'note', 'essay', 'poem']).default('fragment'),
});

const soundMetadata = z.object({
  title: text,
  description: text,
  year: year.optional(),
  date: date.optional(),
  cover: localAsset.optional(),
  preview: localAsset.optional(),
  links: publicLinks,
  relationship: z.enum(['signal', 'auralis']).optional(),
  releaseId: text.optional(),
  releaseType: z.enum(['Album', 'EP', 'Single']).optional(),
});

export const soundSchema = z.union([
  soundMetadata.extend({ kind: z.literal('generated').default('generated'), seed: text }),
  soundMetadata.extend({ kind: z.enum(['release', 'track', 'sketch', 'recording']) }),
]);

// Keep Drawer small and permissive; an image still needs a meaningful alt.
export const drawerSchema = z.object({
  title: text,
  date: date.optional(),
  href: text,
  description: text,
  kind: z.enum(['file', 'image', 'audio']).default('file'),
  alt: text.optional(),
  archive: z.boolean().default(false),
}).refine(item => item.kind !== 'image' || Boolean(item.alt?.trim()), 'Images need alt text');
