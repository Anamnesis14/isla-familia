/** Recipe sharing helpers. Players can share known recipes with friends. */

export type Recipe = { id: string; name: string; sharedBy?: string };

export function shareRecipe(list: Recipe[], recipe: Recipe, from: string): Recipe[] {
  if (list.some((r) => r.id === recipe.id)) return list;
  return [...list, { ...recipe, sharedBy: from }];
}

export function hasRecipe(list: Recipe[], id: string): boolean {
  return list.some((r) => r.id === id);
}

export function sharedCount(list: Recipe[]): number {
  return list.filter((r) => Boolean(r.sharedBy)).length;
}
