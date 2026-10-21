# Content schemas / v0.9.6

The collections in `src/content.config.ts` use `src/data/content-schemas.ts`.
Schemas validate the selected canonical content. Markdown bodies remain the source
text; metadata does not authorize publication or assert a paper was published.

| Collection | Required | Optional / defaults |
| --- | --- | --- |
| projects | title, description (summary), year, status | date; type: system/tool/research/experiment; links: []; tags: []; source URL; DOI identifier; registered artifact |
| notes | title | date; description; kind: fragment/note/essay/poem (default fragment) |
| sound | title, description | year; date; local cover/preview; public links: []; relationship: signal/auralis; releaseId |
| drawer | title, href, description | date; kind: file/image/audio (default file); alt required for images; archive: false |
| transmissions | date, href, label | unchanged |

Sound has two branches: `kind: generated` requires a seed, while release, track,
sketch, and recording do not. Existing seed-only entries default to generated.
Only generated entries mount the existing instrument. Releases group tracks by
explicit `releaseId`; an absent ID represents the selected standalone single.
The five mappings are source-backed, not inferred by title. Optional year/date
permits genuinely unknown recording metadata. No guessed timestamps are inserted.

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

Drawer's explicit `archive` flag separates retained website history from kept
source files/images/audio; `kind: file` alone does not make an item historical.

Undated notes and Drawer entries sort after dated entries. Notes use title as a
stable tie-breaker and omit missing dates from their metadata. RSS omits unknown
publication dates and summaries.
Poems share `/notes/`; no new top-level route exists. Twelve approved wrappers
have `kind: poem`, a separate display title, and no date or invented summary.
The page renders their raw source body as escaped text with `white-space: pre-wrap`,
avoiding Markdown paragraph/line transformations and the content
loader's terminal-whitespace trimming. Original supplied files are not parsed
into collections. They live in Git-ignored `local-sources/writing/`, outside
Astro's public directory, and retain their original bytes and relative filenames.
`writing-sources.json` and source/browser checks verify exact body preservation.
RSS includes all fifteen notes, with `pubDate` only on the three dated prose entries.

Shared public copy is limited to genuinely repeated values in `identity.ts` and
canonical destinations in `links.ts`, now consumed by About and Sound as well
as Home. Career prose remains in About and the canonical registry rather than
becoming a speculative data model. `now.ts` is still manually curated.

## v0.9.5 material catalog

No collection schema changes are needed for the identity preflight or artwork.
The separate typed SoundSample catalog records id/title/source/file/kind/root,
bpm/seconds/role plus optional self/world/other family and provenance. Existing
supplied files are explicitly other. MaterialContext contains seed/tonic/minor/BPM;
selectMaterials returns at most two beds, one melodic recording and one accent.
Compatibility considers pitch-shifted tempo together with key; unknown melodic
metadata is ineligible. This catalog does not infer release dates or authorship.
The UI title Ginti / गिनती leaves the ginti content ID and artifact registration
unchanged. All existing collection validation remains in force.

## v0.9.6 presentation data

Collection schemas and authored content remain unchanged. Waveform data is a
separate derived asset manifest: file, SHA-256, measured seconds and 64 finite
normalized amplitude peaks. Tests compare every hash to the existing delivery
file; no browser decoding is needed to display the waveform. Afterimage filters
verified Drawer image records rather than maintaining a speculative photo catalog.
Public seed canonicalization is a route concern, separate from the fixed 73F2
generated Sound record and deterministic internal fixtures.
