import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
export async function GET({site}: APIContext) {
  const routes = ['/', '/about/', '/made/', '/notes/', '/sound/', '/signal/', '/lab/', '/lab/rhythm/', '/lab/memory-study/', '/lab/inside-audbhida/', '/lab/sunprint/', '/lab/resonance/', '/drawer/'];
  const [projects, notes] = await Promise.all([getCollection('projects'), getCollection('notes')]);
  routes.push(...projects.filter(entry=>entry.id!=='auralis').map(entry => `/made/${entry.id}/`), ...notes.map(entry => `/notes/${entry.id}/`));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map(route => `<url><loc>${escape(new URL(route, site).href)}</loc></url>`).join('')}</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
