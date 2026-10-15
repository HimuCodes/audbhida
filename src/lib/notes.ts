type Note = { data: { date?: string; title: string } };
export const compareNotes = (a: Note, b: Note) =>
  (b.data.date ?? '').localeCompare(a.data.date ?? '') || a.data.title.localeCompare(b.data.title);
