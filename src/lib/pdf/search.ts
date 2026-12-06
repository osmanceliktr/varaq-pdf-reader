export type TextRange = { start: number; end: number };

/** Find non-overlapping, case-insensitive occurrences in the extracted page text. */
export function findMatches(text: string, query: string): TextRange[] {
  const needle = query.trim().toLocaleLowerCase('tr-TR');
  if (!needle) return [];
  // Lowercase each code point separately so offsets continue to refer to the original string.
  let normalized = '';
  const offsets: number[] = [];
  for (let i = 0; i < text.length;) {
    const character = String.fromCodePoint(text.codePointAt(i)!);
    const lower = character.toLocaleLowerCase('tr-TR');
    for (let j = 0; j < lower.length; j++) offsets.push(i);
    normalized += lower;
    i += character.length;
  }
  offsets.push(text.length);
  const matches: TextRange[] = [];
  for (let from = 0;;) {
    const index = normalized.indexOf(needle, from);
    if (index < 0) break;
    matches.push({start: offsets[index], end: offsets[index + needle.length]});
    from = index + needle.length;
  }
  return matches;
}

export function rangesForItems(items: string[], ranges: TextRange[]): TextRange[][] {
  let offset = 0;
  return items.map(item => {
    const start = offset;
    offset += item.length;
    return ranges.filter(range => range.start < offset && range.end > start)
      .map(range => ({start: Math.max(0, range.start - start), end: Math.min(item.length, range.end - start)}));
  });
}
