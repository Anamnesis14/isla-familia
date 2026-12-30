/** Optional events helpers (§27). Events do not gate story progress. */

export type GameEventDef = { id: string; name: string; kind: string; description: string; storyGate: boolean };

export const OPTIONAL_EVENTS: GameEventDef[] = [
  { id: 'blood-moon', name: 'Blood Moon', kind: 'night', description: 'Stronger night enemies and better loot.', storyGate: false },
  { id: 'full-moon', name: 'Full Moon', kind: 'night', description: 'Rare pets appear.', storyGate: false },
  { id: 'dark-eclipse', name: 'Dark Eclipse', kind: 'world', description: 'World encounter.', storyGate: false },
  { id: 'meteor-shower', name: 'Meteor Shower', kind: 'resource', description: 'Crystals fall.', storyGate: false },
  { id: 'zombie-invasion', name: 'Zombie Invasion', kind: 'defense', description: 'Solo defense.', storyGate: false },
  { id: 'kraken', name: 'Kraken Awakening', kind: 'ocean', description: 'Ocean fight.', storyGate: false },
  { id: 'golden-monster', name: 'Golden Monster', kind: 'treasure', description: 'Treasure hunt.', storyGate: false },
  { id: 'treasure-hunt', name: 'Treasure Hunt', kind: 'search', description: 'Hidden caches.', storyGate: false },
  { id: 'festival-night', name: 'Festival Night', kind: 'festival', description: 'Games and fireworks.', storyGate: false },
];

export function isStoryGated(ev: GameEventDef): boolean {
  return ev.storyGate === true;
}

export function eventsForKind(kind: string): GameEventDef[] {
  return OPTIONAL_EVENTS.filter((e) => e.kind === kind);
}

export function findEvent(id: string): GameEventDef | undefined {
  return OPTIONAL_EVENTS.find((e) => e.id === id);
}
