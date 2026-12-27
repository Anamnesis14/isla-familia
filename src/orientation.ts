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
  const notice=document.querySelector<HTMLElement>('#rotate-warning');
  if(!notice)return;
  const portrait=matchMedia('(orientation: portrait) and (pointer: coarse)');
  let attempted=false;
  const refresh=()=>{ notice.hidden=!attempted || !portrait.matches; };
  const orientation=screen.orientation as LockableOrientation|undefined;
  if(portrait.matches){
    void (async()=>{
      try { await orientation?.lock?.('landscape'); } catch { /* Start retries in fullscreen. */ }
      attempted=true;refresh();
    })();
  }
  window.addEventListener('resize',refresh);
  document.addEventListener('click',event=>{
    if((event.target as Element)?.closest?.('[data-act="start"],[data-act="continue"]')){
      attempted=true;refresh();
    }
  });
  refresh();
}
