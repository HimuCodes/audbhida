import { defineConfig } from 'astro/config';
export default defineConfig({ site: process.env.SITE_URL ?? 'https://hey.himu.me', output: 'static', devToolbar: { enabled: false } });
