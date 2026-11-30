import { Injectable } from '@angular/core';
import { Movie } from './movies';

export const MIN_MATCH = 75;

export interface MatchResult {
  score: number;
  detail: {
    films: number;
    genres: number;
    acteurs: number;
    annees: number;
  };
  commonFilms: string[];
}

function jaccard<T>(a: Set<T>, b: Set<T>): number {
  if (a.size === 0 && b.size === 0) return 0;
  const intersection = [...a].filter((value) => b.has(value)).length;
  const union = new Set([...a, ...b]).size;
  return intersection / union;
}

export function computeMatch(mine: Movie[], other: Movie[]): MatchResult {
  const ids = (movies: Movie[]) => new Set(movies.map((movie) => movie.id));
  const genres = (movies: Movie[]) =>
    new Set(movies.flatMap((movie) => movie.genres ?? []));
  const actors = (movies: Movie[]) =>
    new Set(movies.flatMap((movie) => movie.actors ?? []));
  const decades = (movies: Movie[]) =>
    new Set(movies.map((movie) => Math.floor(movie.year / 10)));

  const detail = {
    films: jaccard(ids(mine), ids(other)) * 100,
    genres: jaccard(genres(mine), genres(other)) * 100,
    acteurs: jaccard(actors(mine), actors(other)) * 100,
    annees: jaccard(decades(mine), decades(other)) * 100,
  };
  const score = Math.round(
    0.3 * detail.films +
      0.3 * detail.genres +
      0.25 * detail.acteurs +
      0.15 * detail.annees,
  );
  const otherIds = ids(other);
  const commonFilms = mine
    .filter((movie) => otherIds.has(movie.id))
    .map((movie) => movie.title);

  return { score, detail, commonFilms };
}

@Injectable({ providedIn: 'root' })
export class MatchingService {
  score(mine: Movie[], other: Movie[]): number {
    return computeMatch(mine, other).score;
  }
}