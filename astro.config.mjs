import { defineConfig } from 'astro/config';
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://hey.himu.me',
  output: 'static',
  devToolbar: { enabled: false },
  vite: {
    server: {
      fs: {
        // Retain Vite's default exclusions and block local source material.
        deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/local-sources/**', '**/00A_CANONICAL_PROFILE_SOURCE_OF_TRUTH.md', '**/.verification/**'],
      },
    },
  },
});
