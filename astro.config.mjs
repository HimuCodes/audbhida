import { defineConfig } from 'astro/config';
import { realpathSync } from 'node:fs';
import path from 'node:path';
import url from 'node:url';
const projectRoot = path.dirname(url.fileURLToPath(import.meta.url));
// Worktrees may mount node_modules through a junction whose destination lies
// outside this root; font packages must stay servable from wherever it really lives.
const sharedNodeModules = realpathSync(new URL('./node_modules', import.meta.url));
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://hey.himu.me',
  output: 'static',
  devToolbar: { enabled: false },
  vite: {
    server: {
      // Generated captures can be locked while Playwright saves them on Windows.
      // fs.deny blocks serving them; watcher exclusions must be configured separately.
      watch: { ignored: ['**/.verification', '**/.verification/**', '**/.qa', '**/.qa/**'] },
      fs: {
        allow: [projectRoot, sharedNodeModules],
        // Retain Vite's default exclusions and block local source material.
        deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/local-sources/**', '**/00A_CANONICAL_PROFILE_SOURCE_OF_TRUTH.md', '**/.verification/**'],
      },
    },
  },
});
