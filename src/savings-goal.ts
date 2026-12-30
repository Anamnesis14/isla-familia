/** Savings goal helpers. Keep a small coin reserve for later. */

export type Savings = { coins: number; goal: number };

export function setGoal(savings: Savings, goal: number): Savings {
  return { ...savings, goal: Math.max(0, Math.floor(goal)) };
}

export function save(savings: Savings, coins: number): Savings {
  if (coins <= 0) return savings;
  return { ...savings, coins: savings.coins + Math.floor(coins) };
}

export function take(savings: Savings, coins: number): Savings {
  if (coins <= 0) return savings;
  return { ...savings, coins: Math.max(0, savings.coins - Math.floor(coins)) };
}

export function goalMet(savings: Savings): boolean {
  return savings.goal > 0 && savings.coins >= savings.goal;
}
