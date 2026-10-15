# Content schemas / v0.8.3

The collections in `src/content.config.ts` use `src/data/content-schemas.ts`.
No new content is imported by these schemas. Markdown bodies remain the source
text; metadata does not authorize publication or assert a paper was published.

| Collection | Required | Optional / defaults |
| --- | --- | --- |
| projects | title, description (summary), year, status | date; type: system/tool/research/experiment; links: []; tags: []; source URL; DOI identifier; registered artifact |
| notes | title | date; description; kind: fragment/note/essay/poem (default fragment) |
| sound | title, description | year; date; local cover/preview; public links: []; relationship: signal/auralis |
| drawer | title, href, description | date; kind: file/image/audio (default file); alt required for images |
| transmissions | date, href, label | unchanged |

Sound has two branches: `kind: generated` requires a seed, while release, track,
sketch, and recording do not. Existing seed-only entries default to generated.
Only generated entries mount the existing instrument; release/player design
belongs to the content phase. Optional year/date permits genuinely unknown
recording metadata. No guessed timestamps are inserted.

Dates use real `YYYY-MM-DD` calendar dates. Project years are integer years.
Public links use `{ label, href }` with HTTP(S) URLs. `source` holds an optional
public evidence URL, never private repository data. `doi` holds an identifier
such as `10.1109/GCWOT63882.2024.10805625`; it is not a publication-status field.
Cover and preview use local paths beginning with `/`, excluding protocol-relative
URLs. Album/track relationships beyond known source mappings are still an
editorial decision, not inferred by the schema.

Projects without artifacts render prose without an empty instrument wrapper or
artifact caption. Registered artifact validation remains in force. Tags are
retained for projects because the existing Made UI uses them; other collections
do not gain speculative tag systems.

Undated notes and Drawer entries sort after dated entries. Notes omit missing
dates from their metadata and RSS omits unknown publication dates and summaries.
Poems share `/notes/`; no new top-level route exists. This phase does not choose
poem layout or transform line breaks. Original supplied files are not parsed
into the collections. They live in Git-ignored `local-sources/writing/`, outside
Astro's public directory, and retain their original bytes and relative filenames.

Shared public copy is limited to genuinely repeated values in `identity.ts` and
the repeated canonical-home destination in `links.ts`. Career copy, aliases,
social destinations, and the permanent résumé URL remain in SOURCE_MAP until
there is a public consumer for them. `now.ts` is still manually curated.
