/** Cooking helpers (§§18-22). Recipes turn ingredients into meals. */

export type MealRecipe = {
  id: string;
  name: string;
  inputs: Record<string, number>;
  output: { itemId: string; qty: number; heal: number };
};

export const MEAL_RECIPES: MealRecipe[] = [
  { id: 'bibingka', name: 'Bibingka', inputs: { rice: 2, 'food-herb': 1 }, output: { itemId: 'bibingka', qty: 1, heal: 25 } },
  { id: 'herbal-tea', name: 'Herbal tea', inputs: { 'food-herb': 2 }, output: { itemId: 'herbal-tea', qty: 1, heal: 40 } },
];

export function mealRecipeById(id: string): MealRecipe | undefined {
  return MEAL_RECIPES.find((r) => r.id === id);
}

export function canCook(recipe: MealRecipe, inventory: Record<string, number>): boolean {
  return Object.entries(recipe.inputs).every(([id, qty]) => (inventory[id] || 0) >= qty);
}

export function cook(recipe: MealRecipe, inventory: Record<string, number>): { ok: boolean; inventory: Record<string, number>; heal: number } {
  if (!canCook(recipe, inventory)) return { ok: false, inventory, heal: 0 };
  const next = { ...inventory };
  for (const [id, qty] of Object.entries(recipe.inputs)) {
    next[id] = (next[id] || 0) - qty;
    if (next[id] <= 0) delete next[id];
  }
  next[recipe.output.itemId] = (next[recipe.output.itemId] || 0) + recipe.output.qty;
  return { ok: true, inventory: next, heal: recipe.output.heal };
}
