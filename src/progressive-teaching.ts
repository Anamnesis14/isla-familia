/** Progressive teaching helpers (§25). Teach one mechanic at a time. */

export type TeachingStep = {
  id: string;
  mechanic: string;
  title: string;
  instructionEn: string;
  instructionFil: string;
  reward: number;
  skippable: boolean;
};

export const TEACHING_STEPS: TeachingStep[] = [
  { id: 'move', mechanic: 'movement', title: 'Walk and run', instructionEn: 'Push the stick to walk; push farther to run.', instructionFil: 'Itulak ang stick para maglakad; mas malayo para tumakbo.', reward: 10, skippable: false },
  { id: 'interact', mechanic: 'interaction', title: 'Talk and gather', instructionEn: 'Tap the hand icon near a person or item.', instructionFil: 'I-tap ang kamay malapit sa tao o bagay.', reward: 10, skippable: false },
  { id: 'inventory', mechanic: 'inventory', title: 'Open inventory', instructionEn: 'Tap the bag to see your items.', instructionFil: 'I-tap ang bag para makita ang mga gamit.', reward: 5, skippable: true },
  { id: 'map', mechanic: 'transport', title: 'Read the map', instructionEn: 'Open the map to find stations and routes.', instructionFil: 'Buksan ang mapa para makita ang mga istasyon.', reward: 5, skippable: true },
];

export function nextUncompleted(steps: TeachingStep[], completed: string[]): TeachingStep | null {
  const done = new Set(completed || []);
  return steps.find((s) => !done.has(s.id)) || null;
}

export function markComplete(completed: string[], id: string): string[] {
  if (!id) return [...(completed || [])];
  const set = new Set(completed || []);
  set.add(id);
  return [...set];
}

export function canSkip(step: TeachingStep): boolean {
  return !!step && step.skippable === true;
}

export function teachingProgress(completed: string[], total?: number): { done: number; total: number; percent: number } {
  const done = (completed || []).length;
  const t = total ?? TEACHING_STEPS.length;
  return { done, total: t, percent: t ? Math.round((done / t) * 100) : 0 };
}

export function resetTeaching(): string[] {
  return [];
}
