// TEMPORARY: on-page button for the one-time 10,000 coin grant. Remove after use.
const SESSION_KEY = 'isla-familia:session-v1';

function sessionToken(): string | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: string };
    return typeof parsed.token === 'string' && parsed.token ? parsed.token : null;
  } catch { return null; }
}

export function mountTempGrantButton(onGranted?: () => unknown): void {
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'isla-temp-grant';
  button.textContent = 'Claim 10,000 coins';
  button.style.cssText = 'position:fixed;z-index:100000;top:max(12px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);padding:12px 18px;background:#eecf81;color:#174251;border:2px solid #fff;border-radius:14px;font:800 15px system-ui;box-shadow:0 4px 12px #071b2850;touch-action:manipulation;cursor:pointer';
  const status = document.createElement('div');
  status.setAttribute('role', 'status');
  status.style.cssText = 'position:fixed;z-index:100000;top:calc(max(12px,env(safe-area-inset-top)) + 52px);left:50%;transform:translateX(-50%);max-width:90vw;padding:8px 12px;background:#153c4bdd;color:#fff;border-radius:10px;font:600 13px system-ui;text-align:center;display:none';
  document.body.appendChild(button);
  document.body.appendChild(status);

  const say = (text: string) => { status.textContent = text; status.style.display = 'block'; };

  button.addEventListener('click', async () => {
    const token = sessionToken();
    if (!token) { say('Sign in first, then tap again.'); return; }
    button.disabled = true;
    button.textContent = 'Claiming…';
    try {
      const response = await fetch('/api/economy/grant-10000', {
        method: 'POST',
        headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
        body: '{}'
      });
      const data = await response.json().catch(() => ({})) as { ok?: boolean; granted?: number; error?: string; wallet?: { coins?: number } };
      if (response.ok && data.ok) {
        say('Claimed +' + (data.granted ?? 10000) + ' coins. Coins now: ' + (data.wallet?.coins ?? '?') + '. Reloading…');
        button.textContent = 'Claimed';
        await onGranted?.();
        setTimeout(() => location.reload(), 1200);
        return;
      }
      say(data.error || ('Could not claim (HTTP ' + response.status + ').'));
      button.disabled = false;
      button.textContent = 'Claim 10,000 coins';
    } catch {
      say('Network error. Check your connection and try again.');
      button.disabled = false;
      button.textContent = 'Claim 10,000 coins';
    }
  });
}
