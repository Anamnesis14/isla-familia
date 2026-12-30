/** Moderation helpers. */

export type Report = { reporter: string; target: string; reason: string; at: number };

export function makeReport(reporter: string, target: string, reason: string, nowMs = Date.now()): Report {
  return { reporter, target, reason, at: nowMs };
}

export function isValidReason(reason: string): boolean {
  return reason.trim().length >= 3;
}
