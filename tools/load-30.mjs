// Load check: 30 concurrent world clients against a local or remote worker.
const BASE = process.env.STAGE03_BASE || 'http://127.0.0.1:8787';
const COUNT = Number(process.env.STAGE03_CLIENTS || 30);
const clients = [];

function connect(i) {
  return new Promise((resolve, reject) => {
    const name = 'Load-' + i;
    const ws = new WebSocket(BASE.replace('http', 'ws') + '/api/world?name=' + encodeURIComponent(name));
    const inbox = [];
    ws.addEventListener('message', e => { try { inbox.push(JSON.parse(e.data)); } catch {} });
    ws.addEventListener('open', () => resolve({ i, ws, inbox }));
    ws.addEventListener('error', reject);
    setTimeout(() => reject(new Error('ws timeout ' + i)), 10000);
  });
}

const start = Date.now();
for (let i = 0; i < COUNT; i++) {
  try { clients.push(await connect(i)); }
  catch (e) { console.log('CONNECT FAIL', i, e.message); }
}
console.log('connected', clients.length, '/', COUNT, 'in', Date.now() - start, 'ms');

let welcomeCount = 0;
const waitStart = Date.now();
while (welcomeCount < clients.length && Date.now() - waitStart < 10000) {
  welcomeCount = clients.filter(c => c.inbox.some(p => p.t === 'welcome')).length;
  await new Promise(r => setTimeout(r, 50));
}
console.log('welcome', welcomeCount, '/', clients.length);

const moveStart = Date.now();
for (const c of clients) c.ws.send(JSON.stringify({ t: 'move', x: Math.random() * 10, z: Math.random() * 10, rot: 0 }));
await new Promise(r => setTimeout(r, 1000));
const moveSeen = clients.reduce((n, c) => n + c.inbox.filter(p => p.t === 'move').length, 0);
console.log('move packets seen', moveSeen, 'in', Date.now() - moveStart, 'ms');

for (const c of clients) try { c.ws.close(); } catch {}
console.log('done');
process.exit(clients.length === COUNT && welcomeCount === COUNT ? 0 : 1);