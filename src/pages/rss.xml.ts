import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
const escape=(text:string)=>text.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]!));
export async function GET({site}:APIContext){
  const notes=await getCollection('notes');
  const origin=site!.origin;
  const body=`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>himu / notes</title><link>${origin}</link><description>A few thoughts, kept before they got away.</description>${notes.map(note=>`<item><title>${escape(note.data.title)}</title><description>${escape(note.data.description)}</description><link>${origin}/notes/${note.id}/</link><guid>${origin}/notes/${note.id}/</guid><pubDate>${new Date(note.data.date+'T00:00:00Z').toUTCString()}</pubDate></item>`).join('')}</channel></rss>`;
  return new Response(body,{headers:{'Content-Type':'application/rss+xml; charset=utf-8'}});
}
