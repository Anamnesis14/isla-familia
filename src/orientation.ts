/**
 * Screen orientation is browser-controlled, not guaranteed by web apps.
 * Request fullscreen and landscape inside a real tap to satisfy browser policy.
 */
type LockableOrientation = ScreenOrientation & { lock?: (orientation: 'landscape' | 'landscape-primary') => Promise<void> };
export async function tryLandscape(): Promise<'locked' | 'unsupported' | 'denied'> {
  const orientation = screen.orientation as LockableOrientation | undefined;
  // Keep fullscreen and orientation requests in the same user-gesture call stack.
  const fullscreen = !document.fullscreenElement && document.documentElement.requestFullscreen
    ? document.documentElement.requestFullscreen().catch(() => undefined)
    : Promise.resolve();
  if (!orientation || typeof orientation.lock !== 'function') {
    await fullscreen;
    return 'unsupported';
  }
  try {
    await orientation.lock('landscape');
    await fullscreen;
    return 'locked';
  } catch {
    await fullscreen;
    // Some browsers only permit lock after fullscreen has finished.
    try {
      await orientation.lock('landscape');
      return 'locked';
    } catch {
      return 'denied';
    }
  }
}
export function enableLandscapeOnStart(): void {
  const button = document.querySelector<HTMLButtonElement>('#landscape-start');
  const warning = document.querySelector<HTMLElement>('#rotate-warning');
  const help = document.querySelector<HTMLElement>('#orientation-help');
  if (!button || !warning || !help) return;
  let pending = false;
  const refresh = () => {
    const landscape = window.matchMedia('(orientation: landscape)').matches;
    warning.style.display = landscape ? 'none' : '';
  };
  const attempt = async () => {
    if (pending) return;
    pending = true;
    button.disabled = true;
    help.textContent = 'Opening landscape mode…';
    const result = await tryLandscape();
    refresh();
    if (window.matchMedia('(orientation: portrait)').matches) {
      help.textContent = result === 'unsupported'
        ? 'Your browser does not support automatic rotation. Turn on Auto-rotate and turn your phone sideways.'
        : 'Your browser blocked landscape lock. Enable Auto-rotate and turn your phone sideways.';
    }
    pending = false;
    button.disabled = false;
  };
  button.addEventListener('click', () => { void attempt(); });
  window.addEventListener('orientationchange', refresh);
  window.addEventListener('resize', refresh);
  refresh();
}
