/** Transport helpers (§22). */

export type TransportMode = { id: string; name: string; speed: number; unlockLevel: number; costCoins: number };

export const TRANSPORT_MODES: TransportMode[] = [
  { id: 'walk', name: 'Walk', speed: 1, unlockLevel: 1, costCoins: 0 },
  { id: 'bike', name: 'Bike', speed: 1.6, unlockLevel: 3, costCoins: 50 },
  { id: 'boat', name: 'Boat', speed: 2.2, unlockLevel: 5, costCoins: 120 },
  { id: 'car', name: 'Car', speed: 3, unlockLevel: 8, costCoins: 300 },
  { id: 'plane', name: 'Plane', speed: 5, unlockLevel: 12, costCoins: 800 },
];

export function unlockedModes(level: number): TransportMode[] {
  return TRANSPORT_MODES.filter((m) => level >= m.unlockLevel);
}

export function canUse(mode: TransportMode, level: number, coins: number): boolean {
  return level >= mode.unlockLevel && coins >= mode.costCoins;
}

export function speedFor(modeId: string): number {
  return (TRANSPORT_MODES.find((m) => m.id === modeId) || TRANSPORT_MODES[0]).speed;
}
