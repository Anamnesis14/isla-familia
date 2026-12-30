/** Crafting helpers (§§18-22). Recipes turn ingredients into items. */

export type Recipe = {
  id: string;
  name: string;
  inputs: Record<string, number>;
  output: { itemId: string; qty: number };
};

export const RECIPES: Recipe[] = [
  { id: 'wood-plank', name: 'Wood plank', inputs: { wood: 2 }, output: { itemId: 'wood-plank', qty: 1 } },
  { id: 'stone-brick', name: 'Stone brick', inputs: { stone: 2 }, output: { itemId: 'stone-brick', qty: 1 } },
  { id: 'herb-tea', name: 'Herbal tea', inputs: { 'food-herb': 2 }, output: { itemId: 'herbal-tea', qty: 1 } },
  { id: 'iron-tool', name: 'Iron tool', inputs: { 'iron-part': 2, wood: 1 }, output: { itemId: 'iron-tool', qty: 1 } },
];

export function recipeById(id: string): Recipe | undefined {
  return RECIPES.find((r) => r.id === id);
}

export function canCraft(recipe: Recipe, inventory: Record<string, number>): boolean {
  return Object.entries(recipe.inputs).every(([id, qty]) => (inventory[id] || 0) >= qty);
}

export function craft(recipe: Recipe, inventory: Record<string, number>): { ok: boolean; inventory: Record<string, number> } {
  if (!canCraft(recipe, inventory)) return { ok: false, inventory };
  const next = { ...inventory };
  for (const [id, qty] of Object.entries(recipe.inputs)) {
    next[id] = (next[id] || 0) - qty;
    if (next[id] <= 0) delete next[id];
  }
  next[recipe.output.itemId] = (next[recipe.output.itemId] || 0) + recipe.output.qty;
  return { ok: true, inventory: next };
}
