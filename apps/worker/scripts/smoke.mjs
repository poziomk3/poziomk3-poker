// Local end-to-end smoke test. Start `npm run dev -w @poker/worker` first (needs .dev.vars with DEV_LOGIN=1).
import WebSocket from 'ws';

const base = process.env.BASE ?? 'http://localhost:8787';
const wsBase = base.replace('http', 'ws');

async function login(path, init) {
  const res = await fetch(base + path, init);
  const cookie = (res.headers.get('set-cookie') ?? '').split(';')[0];
  if (!res.ok) throw new Error(`${path} -> ${res.status} ${await res.text()}`);
  return cookie;
}

const hostCookie = await login('/api/dev/login?name=Alice');
const guestCookie = await login('/api/guest', {
  method: 'POST',
  body: JSON.stringify({ name: 'Bob' }),
  headers: { 'content-type': 'application/json' },
});

const created = await fetch(base + '/api/tables', {
  method: 'POST',
  headers: { cookie: hostCookie, 'content-type': 'application/json' },
  body: JSON.stringify({
    maxSeats: 6,
    startingStack: 200,
    blinds: { small: 1, big: 2 },
    turnSeconds: 30,
    rebuys: { mode: 'unlimited' },
  }),
}).then((r) => r.json());
console.log('table', created);

const guestCreate = await fetch(base + '/api/tables', { method: 'POST', headers: { cookie: guestCookie }, body: '{}' });
console.log('guest create ->', guestCreate.status, '(expect 401)');

function connect(cookie, label) {
  const ws = new WebSocket(`${wsBase}/api/tables/${created.id}/ws`, { headers: { cookie } });
  const player = { label, ws, view: null };
  ws.on('message', (m) => {
    const msg = JSON.parse(m.toString());
    if (msg.t === 'state') player.view = msg.view;
    else console.log(label, 'error:', msg.message);
  });
  return new Promise((resolve) => ws.on('open', () => resolve(player)));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const send = (p, m) => p.ws.send(JSON.stringify(m));

const alice = await connect(hostCookie, 'alice');
const bob = await connect(guestCookie, 'bob');
send(alice, { t: 'join', name: 'Alice' });
send(bob, { t: 'join', name: 'Bob' });
await sleep(200);
send(alice, { t: 'start' });
await sleep(300);

const a = alice.view,
  b = bob.view;
console.log('phase', a.phase, 'street', a.street, 'toAct', a.toAct);
const mineA = a.seats[a.you],
  oppA = a.seats.find((s) => s && s.index !== a.you);
const mineB = b.seats[b.you],
  oppB = b.seats.find((s) => s && s.index !== b.you);
console.log('alice sees own cards', mineA.cards, '| opponent cards', oppA.cards);
console.log('bob sees own cards', mineB.cards, '| opponent cards', oppB.cards);
if (oppA.cards !== null || oppB.cards !== null) throw new Error('LEAK: opponent cards visible');
if (!mineA.cards || !mineB.cards) throw new Error('own cards missing');

// Play the hand out: whoever has the move calls/checks.
for (let i = 0; i < 20; i++) {
  const actor = [alice, bob].find((p) => p.view.legal);
  if (!actor) break;
  send(actor, { t: 'action', action: actor.view.legal.canCheck ? { type: 'check' } : { type: 'call' } });
  await sleep(120);
}
console.log('after play: phase', alice.view.phase, 'result', JSON.stringify(alice.view.result));
console.log(
  'stacks',
  alice.view.seats
    .filter(Boolean)
    .map((s) => `${s.name}:${s.stack}`)
    .join(' '),
);
if (alice.view.result?.showdown)
  console.log(
    'showdown reveals',
    alice.view.seats.filter(Boolean).map((s) => s.cards),
  );
alice.ws.close();
bob.ws.close();
console.log('SMOKE OK');
