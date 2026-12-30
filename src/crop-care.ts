/** Crop care helpers. Water and fertilizer boost a plot. */

export type Plot = { crop: string; growth: number; watered: boolean; fertilizer: boolean };

export const READY = 100;

export function water(plot: Plot): Plot {
  return { ...plot, watered: true };
}

export function fertilize(plot: Plot): Plot {
  return { ...plot, fertilizer: true };
}

export function grow(plot: Plot, hours: number): Plot {
  if (!plot.watered) return plot;
  const rate = plot.fertilizer ? 15 : 10;
  const next = Math.min(READY, plot.growth + Math.max(0, hours) * rate);
  return { ...plot, growth: next, watered: false, fertilizer: false, crop: next >= READY ? plot.crop : plot.crop };
}

export function isReady(plot: Plot): boolean {
  return plot.growth >= READY;
}
