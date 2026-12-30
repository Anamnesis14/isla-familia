/** Telemetry helpers. Stores small counters only. */

export type Counter = { name: string; value: number };

export function bump(counts: Record<string, number>, name: string, by = 1): Record<string, number> {
  return { ...counts, [name]: (counts[name] || 0) + by };
}

export function snapshot(counts: Record<string, number>): Counter[] {
  return Object.keys(counts).map((name) => ({ name, value: counts[name] }));
}
