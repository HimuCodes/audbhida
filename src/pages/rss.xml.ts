import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import { identity } from '../data/identity';
import { compareNotes } from '../lib/notes';
const escape=(text:string)=>text.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]!));
export async function GET({site}:APIContext){
  // Include published poems; undated work has no fabricated pubDate.
  const notes=(await getCollection('notes')).sort(compareNotes);
  const origin=site!.origin;
  const body=`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${identity.name} / notes</title><link>${origin}</link><description>A few thoughts, kept before they got away.</description>${notes.map(note=>`<item><title>${escape(note.data.title)}</title>${note.data.description ? `<description>${escape(note.data.description)}</description>` : ''}<link>${origin}/notes/${note.id}/</link><guid>${origin}/notes/${note.id}/</guid>${note.data.date ? `<pubDate>${new Date(note.data.date+'T00:00:00Z').toUTCString()}</pubDate>` : ''}</item>`).join('')}</channel></rss>`;
  return new Response(body,{headers:{'Content-Type':'application/rss+xml; charset=utf-8'}});
}
