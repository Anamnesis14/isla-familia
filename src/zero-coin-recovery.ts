/** Zero-coin recovery helpers (§§18-22). When a player has no coins, a simple errand grants a small recovery amount. */

export const RECOVERY_GRANT_COINS = 25;
export const RECOVERY_COOLDOWN_MS = 10 * 60 * 1000;

export function isEligibleForRecovery(coins: number, lastRecoveryAt: number, nowMs: number): boolean {
  if (coins > 0) return false;
  if (lastRecoveryAt > 0 && nowMs - lastRecoveryAt < RECOVERY_COOLDOWN_MS) return false;
  return true;
}

export function recoveryGrant(lastRecoveryAt: number, nowMs: number): { coins: number; at: number } {
  return { coins: RECOVERY_GRANT_COINS, at: nowMs };
}

export function applyRecovery(coins: number, lastRecoveryAt: number, nowMs: number): { coins: number; lastRecoveryAt: number; granted: boolean } {
  if (!isEligibleForRecovery(coins, lastRecoveryAt, nowMs)) return { coins, lastRecoveryAt, granted: false };
  const grant = recoveryGrant(lastRecoveryAt, nowMs);
  return { coins: coins + grant.coins, lastRecoveryAt: grant.at, granted: true };
}
