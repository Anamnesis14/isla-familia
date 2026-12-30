/** Forest sub-regions of the Enchanted Forest island (§06). */

export type ForestRegion = {
  id: string;
  name: string;
  light: string;
  plants: string;
  effects: string;
  creatures: string;
  rewards: string;
};

export const FOREST_REGIONS: ForestRegion[] = [
  { id: 'fairy-meadow', name: 'Fairy Meadow', light: 'soft golden sunlight', plants: 'flowers and butterflies', effects: 'friendly creatures', creatures: 'friendly creatures', rewards: 'flowers and nectar' },
  { id: 'whispering-woods', name: 'Whispering Woods', light: 'dappled green shade', plants: 'giant trees', effects: 'mysterious trails', creatures: 'enchanted wildlife', rewards: 'rare herbs' },
  { id: 'rotten-marsh', name: 'Rotten Marsh', light: 'dim grey haze', plants: 'toxic plants', effects: 'swamp and danger', creatures: 'swamp creatures', rewards: 'toxic reagents' },
  { id: 'shadow-caverns', name: 'Shadow Caverns', light: 'crystal glow', plants: 'crystals', effects: 'darkness', creatures: 'enemies', rewards: 'crystals' },
  { id: 'ancient-sanctuary', name: 'Ancient Sanctuary', light: 'warm shrine light', plants: 'ruins and falls', effects: 'guardians', creatures: 'guardians', rewards: 'relics' },
];

export function forestRegionById(id: string): ForestRegion | undefined {
  return FOREST_REGIONS.find((r) => r.id === id);
}
