import { defineConfig } from 'astro/config';
import { rm } from 'node:fs/promises';

export default defineConfig({
  site: process.env.SITE_URL ?? 'https://hey.himu.me',
  output: 'static',
  devToolbar: { enabled: false },
  integrations: [{
    name: 'unpublished-writing',
    hooks: {
      // Supplied originals stay in place but are not release assets.
      'astro:build:done': async ({ dir }) => {
        await rm(new URL('to be published as is/', dir), { recursive: true, force: true });
      },
    },
  }],
});
