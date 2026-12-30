/** Anti-cheat helpers. */

export function isSuspiciousDelta(prev: number, next: number, maxDelta: number): boolean {
  return Math.abs(next - prev) > maxDelta;
}

export function clampValue(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function validateCoinChange(prev: number, next: number, maxGain: number): boolean {
  const delta = next - prev;
  if (delta < 0) return true;
  return delta <= maxGain;
}
