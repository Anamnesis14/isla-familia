/** Isla Familia land-only master plan: Bayanihan is the permanent center.
 * Positions of the six surrounding villages are provisional until approved. */
export type VillageId =
  | 'bayanihan' | 'farm' | 'fishing' | 'market'
  | 'enchanted' | 'festival' | 'fighting';

export type VillagePlan = Readonly<{
  id: VillageId;
  name: string;
  x: number;
  z: number;
  radius: number;
  biome: 'village' | 'fields' | 'coast' | 'trading' | 'woodland' | 'celebration' | 'arena';
  color: string;
  description: string;
}>;

export const VILLAGES: readonly VillagePlan[] = [
  { id: 'bayanihan', name: 'Bayanihan Village', x: 0, z: 0, radius: 43, biome: 'village', color: '#93c987', description: 'Explore the entrance, fountain, sari-sari store, jeepney stop and 30 vacant home plots.' },
  { id: 'farm', name: 'Farm Village', x: 0, z: -76, radius: 33, biome: 'fields', color: '#a6c47b', description: 'Open fields and gentle farming terraces.' },
  { id: 'fishing', name: 'Fishing Village', x: 73, z: -47, radius: 33, biome: 'coast', color: '#9cc8ad', description: 'Coastal land and space for fishing docks.' },
  { id: 'market', name: 'Market Village', x: 75, z: 46, radius: 33, biome: 'trading', color: '#c2c790', description: 'Level commercial terraces and market spaces.' },
  { id: 'fighting', name: 'Fighting Village', x: 0, z: 79, radius: 34, biome: 'arena', color: '#afb887', description: 'Open competition grounds and training terrain.' },
  { id: 'festival', name: 'Festival Village', x: -75, z: 46, radius: 33, biome: 'celebration', color: '#bfcb89', description: 'Festival grounds and community spaces.' },
  { id: 'enchanted', name: 'Enchanted Forest', x: -73, z: -47, radius: 35, biome: 'woodland', color: '#6bad83', description: 'Rolling forest terrain and future woodland trails.' }
] as const;

export const BIRTHPLACE: VillageId = 'bayanihan';

export function villageById(id: string): VillagePlan | undefined {
  return VILLAGES.find(village => village.id === id);
}
