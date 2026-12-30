/** Home tour helpers. Players can open their home for visitors to rate. */

export type Tour = { host: string; day: number; open: boolean; ratings: number[] };

export function openTour(host: string, day: number): Tour {
  return { host, day, open: true, ratings: [] };
}

export function closeTour(tour: Tour): Tour {
  return { ...tour, open: false };
}

export function addRating(tour: Tour, stars: number): Tour {
  if (!tour.open) return tour;
  const value = Math.min(5, Math.max(1, Math.round(stars)));
  return { ...tour, ratings: [...tour.ratings, value] };
}

export function averageRating(tour: Tour): number {
  if (tour.ratings.length === 0) return 0;
  const sum = tour.ratings.reduce((a, b) => a + b, 0);
  return Math.round((sum / tour.ratings.length) * 10) / 10;
}
