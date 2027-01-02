export type RecoverySlot = { id: string; name: string; kind: 'manual' | 'auto' | 'before-restore'; createdAt: number };

export type RecoverySnapshot = {
  ok?: boolean;
  slots?: RecoverySlot[];
  slot?: RecoverySlot;
  duplicate?: boolean;
  error?: string;
  status?: number;
  player?: any;
  wallet?: { coins: number; currencies: Record<string, number> };
  inventory?: Record<string, number>;
  equipment?: Record<string, string>;
};

type EconomyLike = {
  state?: { session?: { token?: string; player?: any } | null } | null;
  applyServerState?: (data: RecoverySnapshot) => void;
};

let counter = 0;
const prefix = 'save-' + Math.random().toString(36).slice(2, 10) + '-';
const nextRequestId = (scope: string) => scope + '-' + prefix + (++counter).toString(36);

/** Client for server-held save slots, backup metadata and safe recovery. */
export function createRecoveryClient(economy?: EconomyLike) {
  const token = () => economy?.state?.session?.token || '';
  const call = async (path: string, method: 'GET' | 'POST', body?: unknown) => {
    if (!token()) return { ok: false, error: 'Sign in required.', status: 401 } as RecoverySnapshot;
    try {
      const response = await fetch(path, {
        method,
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token() },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      const data = await response.json().catch(() => ({})) as RecoverySnapshot;
      const result = { ...data, status: response.status };
      if (result.ok && result.player) economy?.applyServerState?.(result);
      return result;
    } catch {
      return { ok: false, error: 'Save service failed. Try again.', status: 0 } as RecoverySnapshot;
    }
  };
  return {
    async list(): Promise<RecoverySlot[]> {
      const result = await call('/api/save/slots', 'GET');
      return result.ok && Array.isArray(result.slots) ? result.slots : [];
    },
    save(name: string, requestId = nextRequestId('slot')): Promise<RecoverySnapshot> {
      return call('/api/save/slots', 'POST', { name, requestId });
    },
    restore(slotId: string, requestId = nextRequestId('restore')): Promise<RecoverySnapshot> {
      return call('/api/save/restore', 'POST', { slotId, requestId });
    }
  };
}
