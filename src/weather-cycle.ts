/** Weather cycle helpers. Picks the weather for a game day. */

export type Weather = 'sunny' | 'cloudy' | 'rain' | 'storm';

export const WEATHERS: Weather[] = ['sunny', 'cloudy', 'rain', 'storm'];

export function weatherForDay(day: number): Weather {
  if (!Number.isFinite(day) || day < 0) return 'sunny';
  return WEATHERS[day % WEATHERS.length];
}

export function isWet(weather: Weather): boolean {
  return weather === 'rain' || weather === 'storm';
}

export function affectsFishing(weather: Weather): number {
  if (weather === 'rain') return 1.25;
  if (weather === 'storm') return 0.75;
  return 1;
}
