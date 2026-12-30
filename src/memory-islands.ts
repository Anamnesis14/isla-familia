/** Memory islands revealed by the golden key after the seven lights (§06, §25). */

export type MemoryIsland = {
  id: string;
  name: string;
  theme: string;
  represents: string;
  hazards: string[];
  rewards: string[];
};

export const MEMORY_ISLANDS: MemoryIsland[] = [
  {
    id: 'sahara',
    name: 'Sahara',
    theme: 'struggle, sacrifice and loneliness',
    represents: 'hardship and endurance',
    hazards: ['giant scorpions', 'sandworms', 'bandits', 'mummies', 'sand golems', 'fire creatures', 'Ancient Sand Emperor'],
    rewards: ['treasure chambers', 'oases', 'camel caravans'],
  },
  {
    id: 'shattered-dubai',
    name: 'Shattered Dubai',
    theme: 'lost years overseas',
    represents: 'distance from home',
    hazards: ['zombies', 'corrupted robots', 'mechanical spiders', 'drones', 'tunnel monsters', 'mutants', 'electric monsters', 'Corrupted Mechanical Titan'],
    rewards: ['ruined towers', 'metro stations', 'labs', 'neon overgrowth'],
  },
  {
    id: 'maharlika',
    name: 'Maharlika',
    theme: 'family, memories and home',
    represents: 'belonging and return',
    hazards: ['Aswang', 'Manananggal', 'Tikbalang', 'Kapre', 'Tiyanak', 'Bungisngis', 'Bakunawa the Moon Devourer'],
    rewards: ['Intramuros walls', 'Bahay Kubo', 'Bahay na Bato', 'coconut farms', 'waterfalls'],
  },
];

export function memoryIslandById(id: string): MemoryIsland | undefined {
  return MEMORY_ISLANDS.find((m) => m.id === id);
}

export function allMemoryIslandIds(): string[] {
  return MEMORY_ISLANDS.map((m) => m.id);
}
