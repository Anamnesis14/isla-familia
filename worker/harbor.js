// Session leases only. No currency, account or inventory data is stored here.
// A launched boat releases the boarding position once it leaves the pier.
export function reserveBoat(fleet, action, now, issue) {
  const { type, dock, token } = action;
  for (const [id, vessel] of Object.entries(fleet)) if (vessel.until <= now) delete fleet[id];
  if (type === 'summon') {
    if (dock !== 0 && dock !== 1) return { error: 'Unknown dock' };
    if (Object.keys(fleet).length >= 30) return { error: 'All 30 boats are out.' };
    if (Object.values(fleet).some((v) => v.dock === dock)) return { error: 'Dock busy. Try the next pier.' };
    const id = issue();
    fleet[id] = { dock, until: now + 90000 };
    return { token: id };
  }
  if (typeof token !== 'string' || !Object.hasOwn(fleet, token))
    return { error: 'The boat has returned to shore.' };
  const boat = fleet[token];
  if (type === 'return') delete fleet[token];
  else if (type === 'sail' || type === 'wait') {
    if (type === 'sail') boat.dock = null;
    boat.until = now + 90000;
  } else return { error: 'Unknown harbor action' };
  return { ok: true };
}
