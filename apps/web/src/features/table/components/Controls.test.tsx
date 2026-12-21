import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makeLegal, makeSeat, makeView } from '@/test/fixtures';
import { AmountsProvider } from '@/shared/amounts';
import { Controls } from './Controls';

const setup = (view = makeView(), over: Partial<React.ComponentProps<typeof Controls>> = {}) => {
  const props = { view, onAction: vi.fn(), onRebuy: vi.fn(), ...over };
  const utils = render(<Controls {...props} />);
  return { ...props, ...utils, rerenderView: (v: typeof view) => utils.rerender(<Controls {...props} view={v} />) };
};
const myTurn = (legal = makeLegal(), bobBet = 20) =>
  makeView({
    toAct: 0,
    legal,
    seats: [makeSeat(0, { cards: ['As', 'Kd'] }), makeSeat(1, { bet: bobBet }), null, null, null, null],
  });

describe('Controls on your turn', () => {
  it('folds and calls with the buttons', async () => {
    const { onAction } = setup(myTurn());
    await userEvent.click(screen.getByRole('button', { name: /^Fold/ }));
    expect(onAction).toHaveBeenLastCalledWith({ type: 'fold' });
    await userEvent.click(screen.getByRole('button', { name: /^Call 20/ }));
    expect(onAction).toHaveBeenLastCalledWith({ type: 'call' });
  });

  it('offers Check instead of Call when checking is free', async () => {
    const { onAction } = setup(myTurn(makeLegal({ canCheck: true, callAmount: 0 }), 0));
    expect(screen.queryByRole('button', { name: /^Call/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^Check/ }));
    expect(onAction).toHaveBeenCalledWith({ type: 'check' });
  });

  it('raises to the size picked with a preset', async () => {
    const { onAction } = setup(myTurn());
    expect(screen.getByRole('button', { name: /^Raise to 40/ })).toBeInTheDocument(); // starts at the minimum
    await userEvent.click(screen.getByRole('button', { name: /^3x/ }));
    await userEvent.click(screen.getByRole('button', { name: /^Raise to 60/ }));
    expect(onAction).toHaveBeenCalledWith({ type: 'raise', to: 60 });
  });

  it('shows every opening size, including 3x, when you open from the small blind', () => {
    // 10 posted, 20 to call: a pot-sized raise is 60, which is also 3x. Both sizes mean the same amount.
    const view = myTurn(makeLegal({ callAmount: 10 }), 20);
    view.seats[0] = makeSeat(0, { cards: ['As', 'Kd'], bet: 10 });
    setup(view);
    for (const label of ['2x', '2.5x', '3x', '4x', 'All-in']) {
      expect(screen.getByRole('button', { name: new RegExp(`^${label}`) })).toBeInTheDocument();
    }
  });

  it('calls the first bet a bet and a maximum raise all-in', async () => {
    setup(myTurn(makeLegal({ canCheck: true, callAmount: 0, minRaiseTo: 20 }), 0));
    expect(screen.getByRole('button', { name: /^Bet 20/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^All-in/ }));
    expect(screen.getByRole('button', { name: /^All-in 1,?.?000/ })).toBeInTheDocument();
  });

  it('hides sizing when raising is not possible', () => {
    setup(myTurn(makeLegal({ canRaise: false })));
    expect(screen.queryByRole('button', { name: /^Raise/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
  });

  it('has keyboard shortcuts: F fold, C call or check, R raise, A all-in', async () => {
    const { onAction } = setup(myTurn());
    await userEvent.keyboard('f');
    expect(onAction).toHaveBeenLastCalledWith({ type: 'fold' });
    await userEvent.keyboard('c');
    expect(onAction).toHaveBeenLastCalledWith({ type: 'call' });
    await userEvent.keyboard('r');
    expect(onAction).toHaveBeenLastCalledWith({ type: 'raise', to: 40 });
    await userEvent.keyboard('a');
    expect(onAction).toHaveBeenLastCalledWith({ type: 'raise', to: 1000 });
  });

  it('does not fire shortcuts while typing an amount', async () => {
    const { onAction } = setup(myTurn());
    await userEvent.click(screen.getByRole('spinbutton'));
    await userEvent.keyboard('f');
    expect(onAction).not.toHaveBeenCalled();
  });

  it('starts every new street at the minimum again', async () => {
    const { rerenderView } = setup(myTurn());
    await userEvent.click(screen.getByRole('button', { name: /^4x/ }));
    expect(screen.getByRole('button', { name: /^Raise to 80/ })).toBeInTheDocument();
    rerenderView({ ...myTurn(), street: 'flop' });
    expect(await screen.findByRole('button', { name: /^Raise to 40/ })).toBeInTheDocument();
  });
});

describe('Controls while waiting', () => {
  const waiting = (over = {}) => makeView({ toAct: 1, ...over });

  it('says who the table is waiting for', () => {
    setup(waiting());
    expect(screen.getByText('Waiting for Bob…')).toBeInTheDocument();
  });

  it('arms Check/Fold and fires it as soon as it is your turn: check when free', async () => {
    const { onAction, rerenderView } = setup(waiting());
    await userEvent.click(screen.getByRole('button', { name: /Check \/ Fold/ }));
    expect(screen.getByText('Will check/fold on your turn')).toBeInTheDocument();
    expect(onAction).not.toHaveBeenCalled();
    rerenderView(myTurn(makeLegal({ canCheck: true, callAmount: 0 }), 0));
    expect(onAction).toHaveBeenCalledExactlyOnceWith({ type: 'check' });
  });

  it('works for one action only: the next turn needs arming again', async () => {
    const { onAction, rerenderView } = setup(waiting());
    await userEvent.keyboard('x');
    rerenderView(myTurn(makeLegal({ canCheck: true, callAmount: 0 }), 0));
    expect(onAction).toHaveBeenCalledTimes(1);

    // Next street: waiting again, and the button is no longer armed.
    rerenderView(waiting({ street: 'flop' }));
    expect(screen.getByText('Waiting for Bob…')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Check \/ Fold/ })).not.toHaveTextContent('✓');

    // Our turn again: nothing fires by itself, the action bar is simply there.
    rerenderView(myTurn(makeLegal({ canCheck: true, callAmount: 0 }), 0));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Check' })).toBeInTheDocument();

    // Arm it again and it works once more.
    rerenderView(waiting({ street: 'turn' }));
    await userEvent.keyboard('x');
    rerenderView(myTurn(makeLegal({ canCheck: true, callAmount: 0 }), 0));
    expect(onAction).toHaveBeenCalledTimes(2);
  });

  it('folds instead when there is something to call', async () => {
    const { onAction, rerenderView } = setup(waiting());
    await userEvent.keyboard('x');
    rerenderView(myTurn());
    expect(onAction).toHaveBeenCalledExactlyOnceWith({ type: 'fold' });
  });

  it('toggles the pre-action off again with X', async () => {
    setup(waiting());
    await userEvent.keyboard('x');
    expect(screen.getByText('Will check/fold on your turn')).toBeInTheDocument();
    await userEvent.keyboard('x');
    expect(screen.getByText('Waiting for Bob…')).toBeInTheDocument();
  });

  it('forgets the pre-action when a new hand starts', async () => {
    const { rerenderView } = setup(waiting());
    await userEvent.keyboard('x');
    rerenderView(waiting({ handNumber: 2 }));
    expect(await screen.findByText('Waiting for Bob…')).toBeInTheDocument();
  });

  it('never carries an armed pre-action into the next hand, even when it opens on your turn', async () => {
    const { onAction, rerenderView } = setup(waiting());
    await userEvent.keyboard('x');
    // The hand ends before your turn; the next one starts with you to act.
    rerenderView({ ...myTurn(), handNumber: 2 });
    expect(onAction).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Fold' })).toBeInTheDocument();
    // Waiting again in that hand: the button is not armed.
    rerenderView({ ...waiting({ handNumber: 2, street: 'flop' }) });
    expect(screen.getByRole('button', { name: /Check \/ Fold/ })).not.toHaveTextContent('✓');
  });

  it('offers no pre-action after you folded, and says so', () => {
    setup(makeView({ seats: [makeSeat(0, { folded: true }), makeSeat(1), null, null, null, null] }));
    expect(screen.queryByRole('button', { name: /Check \/ Fold/ })).not.toBeInTheDocument();
    expect(screen.getByText('You folded')).toBeInTheDocument();
  });

  it('tells spectators they are spectating', () => {
    setup(makeView({ you: null }));
    expect(screen.getByText('You are spectating')).toBeInTheDocument();
  });
});

describe('Controls between hands', () => {
  const between = (me = {}) =>
    makeView({
      phase: 'between-hands',
      seats: [makeSeat(0, { cards: ['As', 'Kd'], ...me }), makeSeat(1), null, null, null, null],
    });

  it('leaves showing your cards to your seat, not the action panel', () => {
    setup(between());
    expect(screen.queryByRole('button', { name: 'Left' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Both' })).not.toBeInTheDocument();
  });

  it('offers a refill only at exactly zero chips', async () => {
    const { onRebuy, rerenderView } = setup(between({ stack: 5 }));
    expect(screen.queryByRole('button', { name: /Refill/ })).not.toBeInTheDocument();
    rerenderView(between({ stack: 0 }));
    await userEvent.click(screen.getByRole('button', { name: /^Refill to/ }));
    expect(onRebuy).toHaveBeenCalledTimes(1);
  });

  it('never offers a refill when the table forbids them', () => {
    const view = between({ stack: 0 });
    setup({ ...view, settings: { ...view.settings, rebuys: { mode: 'off' } } });
    expect(screen.queryByRole('button', { name: /Refill/ })).not.toBeInTheDocument();
  });
});

describe('Controls in big blinds', () => {
  const inBlinds = (view: ReturnType<typeof myTurn>) => {
    const onAction = vi.fn();
    render(
      <AmountsProvider mode="bb" bigBlind={20}>
        <Controls view={view} onAction={onAction} onRebuy={vi.fn()} />
      </AmountsProvider>,
    );
    return onAction;
  };

  it('writes the call and the presets in big blinds', () => {
    inBlinds(myTurn());
    expect(screen.getByRole('button', { name: /^Call 1 BB/ })).toBeInTheDocument();
  });

  it('reads a typed size as big blinds and sends chips', async () => {
    const onAction = inBlinds(myTurn());
    const input = screen.getByRole('spinbutton');
    await userEvent.clear(input);
    await userEvent.type(input, '3');
    await userEvent.click(screen.getByRole('button', { name: /^Raise to 3 BB/ }));
    expect(onAction).toHaveBeenLastCalledWith({ type: 'raise', to: 60 });
  });
});
