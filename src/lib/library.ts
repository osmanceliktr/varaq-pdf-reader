import type {LibrarySort} from './preferences';

type Listed = {name: string; updated: number; lastOpenedAt?: number; favorite?: boolean; blob: {size: number}};

/** The moment a document was last opened, falling back to when it was added. */
export function lastActivity(document: Pick<Listed, 'updated' | 'lastOpenedAt'>): number {
  return document.lastOpenedAt ?? document.updated;
}

/** Filter by file name (Turkish-aware, case-insensitive) and order for display. */
export function visibleDocuments<T extends Listed>(documents: T[], query: string, sort: LibrarySort): T[] {
  const needle = query.toLocaleLowerCase('tr');
  const matching = documents.filter(document => document.name.toLocaleLowerCase('tr').includes(needle));
  return matching.sort((a, b) => {
    const favoritesFirst = Number(!!b.favorite) - Number(!!a.favorite);
    if (favoritesFirst) return favoritesFirst;
    if (sort === 'name') return a.name.localeCompare(b.name, 'tr', {numeric: true, sensitivity: 'base'});
    if (sort === 'size') return b.blob.size - a.blob.size;
    return lastActivity(b) - lastActivity(a);
  });
}

export function readableFileSize(bytes: number): string {
  const format = (value: number) => new Intl.NumberFormat('tr-TR', {maximumFractionDigits: 1}).format(value);
  return bytes >= 1024 * 1024 ? `${format(bytes / 1024 / 1024)} MB` : `${format(bytes / 1024)} KB`;
}
