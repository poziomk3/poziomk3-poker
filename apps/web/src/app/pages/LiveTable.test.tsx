import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { HandRecordView } from '@poker/table';
import type { User } from '@/shared/api';
import { FakeWebSocket } from '@/test/fakeWebSocket';
import { makeLegal, makeSeat, makeView } from '@/test/fixtures';
import { LiveTable } from './LiveTable';

vi.mock('@/shared/audio', () => ({
  isMuted: () => false,
  setMuted: vi.fn(),
  getVolume: () => 1,
  setVolume: vi.fn(),
  armAudioUnlock: () => () => {},
  sounds: new Proxy({}, { get: () => vi.fn() }),
  synth: { tone: vi.fn(), noise: vi.fn() },
}));

const alice = { id: 'p0', name: 'Alice', kind: 'google' as const };
const bob = { id: 'p1', name: 'Bob', kind: 'guest' as const };

beforeEach(() => {
  localStorage.clear();
  FakeWebSocket.install();
});
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

/** Renders the table, connects the fake socket and delivers one view. */
function open(view = makeView(), user: User = alice) {
  render(<LiveTable id="ABCDEF" user={user} />);
  act(() => FakeWebSocket.last.open());
  act(() => FakeWebSocket.last.receive({ t: 'state', view }));
  return FakeWebSocket.last;
}
const sent = (ws: FakeWebSocket) => ws.messages;

describe('LiveTable', () => {
  it('says it is connecting until the first table state arrives', () => {
    render(<LiveTable id="ABCDEF" user={alice} />);
    expect(screen.getByText('Connecting…')).toBeInTheDocument();
    act(() => FakeWebSocket.last.open());
    expect(screen.getByText('Loading table…')).toBeInTheDocument();
  });

  it('shows the lobby before the game starts, and the host starts it', async () => {
    const ws = open(makeView({ phase: 'lobby', seats: [makeSeat(0), makeSeat(1), null, null, null, null] }));
    expect(screen.getByText('Waiting for players')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Start game' }));
    expect(sent(ws)).toContainEqual({ t: 'start' });
  });

  it('keeps the code and the rules behind the info button, not in the header', async () => {
    open();
    expect(screen.queryByText('ABCDEF')).not.toBeInTheDocument();
    expect(screen.queryByText('Time to act')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Table info' }));
    expect(screen.getByText('ABCDEF')).toBeInTheDocument();
    expect(screen.getByText('Time to act')).toBeInTheDocument();
    expect(screen.getByText('30 seconds')).toBeInTheDocument();
    expect(screen.getByText('10 / 20')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByText('Time to act')).not.toBeInTheDocument();
  });

  it('copies the invite link from the info panel and says so', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    open();
    await userEvent.click(screen.getByRole('button', { name: 'Table info' }));
    await userEvent.click(screen.getByRole('button', { name: 'Copy invite link' }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('/t/ABCDEF'));
    expect(screen.getByRole('button', { name: 'Copied!' })).toBeInTheDocument();
  });

  it('keeps the volume behind one settings button', async () => {
    open();
    expect(screen.queryByRole('slider', { name: 'Volume' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByRole('slider', { name: 'Volume' })).toBeInTheDocument();
  });

  it('shows amounts in big blinds when asked, and remembers the choice', async () => {
    const seats = [makeSeat(0), makeSeat(1, { bet: 40 }), null, null, null, null];
    const ws = open(makeView({ toAct: 0, legal: makeLegal({ callAmount: 40 }), seats }));
    expect(screen.getByRole('button', { name: /^Call 40/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Big blinds' }));
    expect(screen.getByRole('button', { name: /^Call 2 BB/ })).toBeInTheDocument();
    expect(localStorage.getItem('poker.amounts')).toBe('bb');
    // What the server is sent is still chips.
    await userEvent.click(screen.getByRole('button', { name: /^Call 2 BB/ }));
    expect(sent(ws)).toContainEqual({ t: 'action', action: { type: 'call' } });
  });

  it('opens in big blinds when that was the saved choice', () => {
    localStorage.setItem('poker.amounts', 'bb');
    const seats = [makeSeat(0), makeSeat(1, { bet: 40 }), null, null, null, null];
    open(makeView({ toAct: 0, legal: makeLegal({ callAmount: 40 }), seats }));
    expect(screen.getByRole('button', { name: /^Call 2 BB/ })).toBeInTheDocument();
  });

  it('turns your click on Fold into a message to the server', async () => {
    const ws = open(makeView({ toAct: 0, legal: makeLegal() }));
    await userEvent.click(screen.getByRole('button', { name: /^Fold/ }));
    expect(sent(ws)).toContainEqual({ t: 'action', action: { type: 'fold' } });
  });

  it('turns a raise from the preset buttons into the right amount', async () => {
    // Bob has the big blind in: it is a raise, not an opening bet.
    const seats = [makeSeat(0), makeSeat(1, { bet: 20 }), null, null, null, null];
    const ws = open(makeView({ toAct: 0, legal: makeLegal(), seats }));
    await userEvent.click(screen.getByRole('button', { name: /^4x/ }));
    await userEvent.click(screen.getByRole('button', { name: /^Raise to 80/ }));
    expect(sent(ws)).toContainEqual({ t: 'action', action: { type: 'raise', to: 80 } });
  });

  it('sits a spectator down at the seat they click', async () => {
    const ws = open(makeView({ you: null }));
    await userEvent.click(screen.getAllByRole('button', { name: 'Sit' })[1]!);
    expect(sent(ws)).toContainEqual({ t: 'join', name: 'Alice', seat: 3 });
  });

  it('shows Host controls only to the host', () => {
    open();
    expect(screen.getByRole('button', { name: 'Host controls' })).toBeInTheDocument();
  });

  it('hides Host controls from other players', () => {
    open(makeView({ you: 1 }), bob);
    expect(screen.queryByRole('button', { name: 'Host controls' })).not.toBeInTheDocument();
  });

  it('opens the host drawer and sends a kick after confirmation', async () => {
    const ws = open();
    await userEvent.click(screen.getByRole('button', { name: 'Host controls' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(sent(ws)).toContainEqual({ t: 'kick', seat: 1 });
  });

  it('fetches hand history when the drawer opens and lists the hands that come back', async () => {
    const ws = open();
    await userEvent.click(screen.getByRole('button', { name: 'History' }));
    expect(sent(ws)).toContainEqual({ t: 'history' });
    const hand: HandRecordView = {
      number: 5,
      blinds: { small: 10, big: 20 },
      players: [{ name: 'Alice', stack: 1030, cards: ['As', 'Ad'], you: true }],
      blindsPosted: [],
      actions: [],
      board: [],
      showdown: false,
      results: [{ player: 'Alice', amount: 30, handName: null }],
    };
    act(() => ws.receive({ t: 'history', hands: [hand] }));
    expect(screen.getByText('#5')).toBeInTheDocument();
  });

  it('shows only one drawer at a time', async () => {
    open();
    await userEvent.click(screen.getByRole('button', { name: 'Host controls' }));
    expect(screen.getByText('Table settings')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'History' }));
    expect(screen.queryByText('Table settings')).not.toBeInTheDocument();
    expect(screen.getByText('Hand history')).toBeInTheDocument();
  });

  it('asks for the review when your hand is over, and the Review button can switch it off', async () => {
    const ws = open(makeView({ reviewReady: true }));
    expect(sent(ws)).toContainEqual({ t: 'review' });
    await userEvent.click(screen.getByRole('button', { name: /^Review/ }));
    expect(screen.getByRole('button', { name: 'Review: off' })).toBeInTheDocument();
    expect(localStorage.getItem('poker.review')).toBe('off');
  });

  it('sends an emote from the picker, which closes itself, and then makes you wait', async () => {
    const ws = open();
    await userEvent.click(screen.getByRole('button', { name: 'Emotes' }));
    await userEvent.click(screen.getByRole('button', { name: 'Ice cold' }));
    expect(sent(ws)).toContainEqual({ t: 'emote', id: 'cold' });
    expect(screen.queryByRole('button', { name: 'Ice cold' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Emotes' }));
    expect(screen.getByRole('button', { name: 'Ice cold' })).toBeDisabled();
  });

  it('shows an emote from the server over the right seat', () => {
    open();
    act(() => FakeWebSocket.last.receive({ t: 'emote', seat: 1, id: 'shark' }));
    expect(screen.getByRole('img', { name: 'Shark' })).toBeInTheDocument();
  });

  it('offers no emotes to someone who is only watching', () => {
    open(makeView({ you: null }), bob);
    expect(screen.queryByRole('button', { name: 'Emotes' })).not.toBeInTheDocument();
  });

  it('leaves the table', async () => {
    const ws = open();
    await userEvent.click(screen.getByRole('button', { name: 'Leave table' }));
    expect(sent(ws)).toContainEqual({ t: 'leave' });
  });

  it('shows server errors in a toast', () => {
    const ws = open();
    act(() => ws.receive({ t: 'error', message: 'not your turn' }));
    expect(screen.getByText('not your turn')).toBeInTheDocument();
  });

  it('warns while reconnecting', () => {
    const ws = open();
    act(() => ws.drop());
    expect(screen.getByText('Reconnecting…')).toBeInTheDocument();
  });
});
