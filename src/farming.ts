import type { GardenState } from './garden-state.ts';

export type FarmAction = 'plant' | 'water' | 'harvest';

export type FarmReward = { coins: number; produce: number; seeds: number; firstHarvest: boolean };

export type FarmingSnapshot = {
  ok?: boolean;
  garden?: GardenState;
  serverNow?: number;
  event?: FarmAction | 'wait' | 'invalid' | string;
  reward?: FarmReward;
  duplicate?: boolean;
  error?: string;
  code?: string;
  retryIn?: number;
  status?: number;
  inventory?: Record<string, number>;
  wallet?: { coins: number; currencies: Record<string, number> };
  player?: any;
};

type EconomyLike = {
  state?: { session?: { token?: string; player?: any } | null };
  applyFarmResult?: (data: FarmingSnapshot) => void;
};

let requestCounter = 0;
const requestPrefix = 'farm-' + Math.random().toString(36).slice(2, 10) + '-';

async function farmRequest(path: string, method: 'GET' | 'POST', body?: unknown): Promise<FarmingSnapshot> {
  const response = await fetch(path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({})) as FarmingSnapshot;
  return { ...data, status: response.status };
}

/**
 * Client for the server-owned garden. The economy session supplies the bearer
 * token; the server is the only writer of garden, inventory and wallet state.
 */
export function createFarmingClient(economy?: EconomyLike) {
  const token = () => economy?.state?.session?.token || '';
  const authorized = async (path: string, method: 'GET' | 'POST', body?: unknown): Promise<FarmingSnapshot> => {
    if (!token()) return { ok: false, error: 'Sign in required.', status: 401 };
    const response = await fetch(path, {
      method,
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token() },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const data = await response.json().catch(() => ({})) as FarmingSnapshot;
    const result = { ...data, status: response.status };
    if (result.ok && result.garden) economy?.applyFarmResult?.(result);
    return result;
  };
  return {
    async load(): Promise<FarmingSnapshot | null> {
      if (!token()) return null;
      try {
        const result = await authorized('/api/farming', 'GET');
        return result.ok && result.garden ? result : null;
      } catch { return null; }
    },
    async act(plot: number, action: FarmAction): Promise<FarmingSnapshot> {
      const requestId = requestPrefix + (++requestCounter).toString(36);
      try {
        return await authorized('/api/farming/action', 'POST', { plot, action, requestId });
      } catch {
        return { ok: false, error: 'Garden sync failed. Try again.', status: 0 };
      }
    }
  };
}
