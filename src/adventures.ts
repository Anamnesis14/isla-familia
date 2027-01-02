export type CompanionEntry = {
  id: string; name: string; element: string; level: number; xp: number;
  xpIntoLevel: number; xpForNext: number; wins: number;
};

export type RideEntry = {
  id: string; name: string; count: number; firstAt: number | null;
  lastAt: number | null; completed: boolean;
};

export type AdventureSnapshot = {
  ok?: boolean;
  companions?: {
    active: string; companions: CompanionEntry[]; roster: string[]; totalWins: number;
  };
  companion?: CompanionEntry;
  rides?: { completed: string[]; total: number; rides: RideEntry[] };
  serverNow?: number;
  event?: string;
  petId?: string;
  wildId?: string;
  rideId?: string;
  firstTime?: boolean;
  gained?: number;
  levelBefore?: number;
  levelAfter?: number;
  leveledUp?: boolean;
  duplicate?: boolean;
  error?: string;
  status?: number;
  retryIn?: number;
  player?: any;
};

type EconomyLike = {
  state?: { session?: { token?: string; player?: any } | null } | null;
  applyAdventureResult?: (data: AdventureSnapshot) => void;
};

let counter = 0;
const prefix = 'adv-' + Math.random().toString(36).slice(2, 10) + '-';
const nextRequestId = (scope: string) => scope + '-' + prefix + (++counter).toString(36);

async function request(path: string, method: 'GET' | 'POST', token: string, body?: unknown): Promise<AdventureSnapshot> {
  const response = await fetch(path, {
    method,
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({})) as AdventureSnapshot;
  return { ...data, status: response.status };
}

/**
 * Client for server-owned companion and ride progress. The economy session
 * supplies the bearer token and receives the saved server player record.
 */
export function createAdventuresClient(economy?: EconomyLike) {
  const token = () => economy?.state?.session?.token || '';
  const call = async (path: string, method: 'GET' | 'POST', body?: unknown) => {
    if (!token()) return { ok: false, error: 'Sign in required.', status: 401 } as AdventureSnapshot;
    try {
      const result = await request(path, method, token(), body);
      if (result.ok && result.player) economy?.applyAdventureResult?.(result);
      return result;
    } catch {
      return { ok: false, error: 'Adventure sync failed. Try again.', status: 0 } as AdventureSnapshot;
    }
  };
  return {
    async load(): Promise<AdventureSnapshot | null> {
      if (!token()) return null;
      const result = await call('/api/adventures', 'GET');
      return result.ok && result.companions ? result : null;
    },
    selectCompanion(petId: string, requestId = nextRequestId('pet')):
      Promise<AdventureSnapshot> {
      return call('/api/adventures/companion', 'POST', { petId, requestId });
    },
    companionWin(petId: string, wildId: string, requestId = nextRequestId('win')):
      Promise<AdventureSnapshot> {
      return call('/api/adventures/companion/win', 'POST', { petId, wildId, requestId });
    },
    recordRide(rideId: string, requestId = nextRequestId('ride')):
      Promise<AdventureSnapshot> {
      return call('/api/adventures/ride', 'POST', { rideId, requestId });
    }
  };
}
