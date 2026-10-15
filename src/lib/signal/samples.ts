export type SampleKind = 'glitch' | 'melody' | 'texture';
export type SampleRole = 'bed' | 'melody' | 'accent';
export interface SoundSample {
  id: string; title: string; source: string; file: string; kind: SampleKind;
  root: number | null; bpm: number; seconds: number; role: SampleRole;
  family?: 'self' | 'world' | 'other';
  provenance?: string;
}
/** Complete sounds: duration and texture survive delivery compression. */
const suppliedSounds: SoundSample[] = [
  { id:'glitch-07', title:'Glitch 07', source:'glitches/glitch7 Cmaj.wav', file:'/audio/oddity/glitch-07.mp3', kind:'glitch', root:0, bpm:0, seconds:3.43, role:'accent' },
  { id:'glitch-08', title:'Glitch 08', source:'glitches/glitch8 Cmaj.wav', file:'/audio/oddity/glitch-08.mp3', kind:'glitch', root:0, bpm:0, seconds:4.8, role:'accent' },
  { id:'glitch-11', title:'Glitch 11', source:'glitches/glitch11 Cmaj.wav', file:'/audio/oddity/glitch-11.mp3', kind:'glitch', root:0, bpm:0, seconds:5.48, role:'accent' },
  { id:'melody-06', title:'Melody 06', source:'melodies/melody6 Dmaj 86bpm.wav', file:'/audio/oddity/melody-06.mp3', kind:'melody', root:2, bpm:86, seconds:11.16, role:'melody' },
  { id:'melody-08', title:'Melody 08', source:'melodies/melody8 Cmaj 70bpm.wav', file:'/audio/oddity/melody-08.mp3', kind:'melody', root:0, bpm:70, seconds:13.71, role:'melody' },
  { id:'afters', title:'Afters', source:'tonal_textures/MO_DT_80_tonal_texture_afters_heavenly_D#maj.wav', file:'/audio/oddity/afters.mp3', kind:'texture', root:3, bpm:80, seconds:12, role:'bed' },
  { id:'grain-freeze', title:'Grain freeze', source:'tonal_textures/MO_DT_70_tonal_texture_grain_freeze_glitchy_Dmaj.wav', file:'/audio/oddity/grain-freeze.mp3', kind:'texture', root:2, bpm:70, seconds:13.71, role:'accent' },
  { id:'booku', title:'Booku', source:'tonal_textures/MO_DT_136_tonal_texture_booku_ambient_calming_Gmaj.wav', file:'/audio/oddity/booku.mp3', kind:'texture', root:7, bpm:136, seconds:14.12, role:'bed' },
  { id:'freeze', title:'Freeze', source:'tonal_textures/MO_DT_80_tonal_texture_freeze_heavenly_ambient_Bmaj.wav', file:'/audio/oddity/freeze.mp3', kind:'texture', root:11, bpm:80, seconds:12, role:'bed' },
  { id:'fax', title:'Fax machine', source:'tonal_textures/MO_DT_110_tonal_texture_fax_machine_glitchy_Amaj.wav', file:'/audio/oddity/fax.mp3', kind:'texture', root:9, bpm:110, seconds:17.45, role:'accent' },
];
// Supplied material does not establish that Himu recorded or authored it.
export const sampleCatalog: SoundSample[] = suppliedSounds.map(sample => ({ ...sample, family: 'other', provenance: 'Supplied Oddity folder; source filenames and delivery hashes in /audio/oddity/sources.json.' }));
export function sampleRateForKey(sample: SoundSample, tonic: number, minor = false): number {
  if (sample.root === null) return 1;
  const target = (tonic + (minor ? 3 : 0)) % 12;
  const semitones = ((target - sample.root + 18) % 12) - 6;
  return 2 ** (semitones / 12);
}
