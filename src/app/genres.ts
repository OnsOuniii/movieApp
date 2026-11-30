const GENRES: Record<string, number> = {
  'action': 28, 'aventure': 12, 'adventure': 12, 'animation': 16,
  'comedie': 35, 'comedy': 35, 'crime': 80,
  'documentaire': 99, 'documentary': 99,
  'drame': 18, 'drama': 18, 'familial': 10751, 'family': 10751,
  'fantastique': 14, 'fantasy': 14, 'histoire': 36, 'history': 36,
  'horreur': 27, 'horror': 27, 'musique': 10402, 'music': 10402,
  'mystere': 9648, 'mystery': 9648, 'romance': 10749,
  'science-fiction': 878, 'science fiction': 878, 'sci-fi': 878,
  'telefilm': 10770, 'thriller': 53,
  'guerre': 10752, 'war': 10752, 'western': 37
};
export function namesToIds(names: string[]): number[] {
  const ids = names
    .map((n) => GENRES[n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()])
    .filter((x): x is number => !!x);
  return [...new Set(ids)];
}