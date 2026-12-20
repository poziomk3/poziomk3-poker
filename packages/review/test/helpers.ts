import { type Action, type Card, type HandEvent, applyAction, createHand, newDeck, visibleEvents } from '@poker/engine';

export const fold: Action = { type: 'fold' };
export const call: Action = { type: 'call' };
export const check: Action = { type: 'check' };
export const raise = (to: number): Action => ({ type: 'raise', to });

/** Deal seat i the given hole cards (dealing starts at the small blind) and fix the board. */
export function deckFor(sb: number, holes: [Card, Card][], board: Card[]): Card[] {
  const n = holes.length;
  const d: Card[] = [];
  for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) d.push(holes[(sb + k) % n]![r]!);
  d.push(...board);
  return [...d, ...newDeck().filter((c) => !d.includes(c))];
}

/** Play actions, then return the events `hero` may see, cut where their hand ended (as the server does). */
export function play(
  players: number,
  button: number,
  holes: [Card, Card][],
  board: Card[],
  actions: Action[],
  hero: number,
) {
  const sb = players === 2 ? button : (button + 1) % players;
  let s = createHand({
    players: Array.from({ length: players }, (_, i) => ({ id: `P${i}`, stack: 200 })),
    button,
    blinds: { small: 1, big: 2 },
    deck: deckFor(sb, holes, board),
  });
  for (const a of actions) s = applyAction(s, a);
  let events: HandEvent[] = visibleEvents(s, hero);
  if (s.seats[hero]!.folded) {
    const i = events.findIndex((e) => e.type === 'action' && e.seat === hero && e.action === 'fold');
    events = events.slice(0, i + 1);
  }
  return { events, names: Array.from({ length: players }, (_, i) => `P${i}`) };
}

export const pad = (n: number): [Card, Card][] => Array.from({ length: n }, () => ['2c', '3d'] as [Card, Card]);
