import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeSeat } from '@/test/fixtures';
import { AmountsProvider } from '@/shared/amounts';
import { Seat } from './Seat';

const base = { handNumber: 1, active: false, mine: false, winner: 0, board: [], showBadge: true, timer: null };

describe('Seat', () => {
  it('shows the player name and stack', () => {
    render(<Seat {...base} seat={makeSeat(1, { stack: 450 })} />);
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByText((450).toLocaleString())).toBeInTheDocument();
  });

  it('labels the last action', () => {
    const last = (action: 'fold' | 'check' | 'call' | 'raise', extra = {}) => ({
      action,
      amount: 20,
      to: 60,
      allIn: false,
      ...extra,
    });
    const { rerender } = render(<Seat {...base} seat={makeSeat(1, { lastAction: last('raise') })} />);
    expect(screen.getByText('Raise 60')).toBeInTheDocument();
    rerender(<Seat {...base} seat={makeSeat(1, { lastAction: last('call') })} />);
    expect(screen.getByText('Call 20')).toBeInTheDocument();
    rerender(<Seat {...base} seat={makeSeat(1, { lastAction: last('check') })} />);
    expect(screen.getByText('Check')).toBeInTheDocument();
    rerender(<Seat {...base} seat={makeSeat(1, { lastAction: last('raise', { allIn: true }) })} />);
    expect(screen.getByText('All-in')).toBeInTheDocument();
  });

  it('hides action badges after the hand but keeps a fold', () => {
    const { rerender } = render(
      <Seat
        {...base}
        showBadge={false}
        seat={makeSeat(1, { lastAction: { action: 'call', amount: 20, to: 20, allIn: false } })}
      />,
    );
    expect(screen.queryByText('Call 20')).not.toBeInTheDocument();
    rerender(
      <Seat
        {...base}
        showBadge={false}
        seat={makeSeat(1, { lastAction: { action: 'fold', amount: 0, to: 0, allIn: false } })}
      />,
    );
    expect(screen.getByText('Fold')).toBeInTheDocument();
  });

  it('shows ALL-IN instead of the stack, and a winner amount', () => {
    render(<Seat {...base} winner={120} seat={makeSeat(1, { allIn: true, stack: 0 })} />);
    expect(screen.getByText('ALL-IN')).toBeInTheDocument();
    expect(screen.getByText(`+${(120).toLocaleString()}`)).toBeInTheDocument();
  });

  it('stacks the action badge and hand name in one column, with the win amount under the plate', () => {
    const { container } = render(
      <Seat
        {...base}
        winner={120}
        seat={makeSeat(1, {
          handName: 'Pair',
          lastAction: { action: 'raise', amount: 60, to: 60, allIn: false },
        })}
      />,
    );
    const column = container.querySelector('.callouts');
    expect(column).not.toBeNull();
    // Bottom to top, nearest the cards first (the column is laid out in reverse).
    expect([...column!.children].map((el) => el.textContent)).toEqual(['Raise 60', 'Pair']);
    // The win amount hangs under the name plate, so it never competes with them for the room above the cards.
    const win = screen.getByText(`+${(120).toLocaleString()}`);
    expect(win.closest('.below')).not.toBeNull();
    expect(column).not.toContainElement(win);
  });

  it('hangs the show-cards buttons under your plate, with the win amount above them', () => {
    const { container } = render(<Seat {...base} mine winner={120} onShow={vi.fn()} seat={makeSeat(0)} />);
    const below = container.querySelector('.id > .below');
    expect(below).not.toBeNull();
    expect(below!.firstElementChild).toHaveTextContent(`+${(120).toLocaleString()}`);
    expect(below!.querySelector('[role="group"]')).not.toBeNull();
  });

  it('keeps the show-cards buttons out of what a fold dims, and usable', () => {
    const { container } = render(
      <Seat {...base} mine onShow={vi.fn()} seat={makeSeat(0, { folded: true, hasCards: false })} />,
    );
    // A folded seat greys out its avatar, plate and cards; the buttons must not be inside any of them.
    expect(container.querySelector('.seat.folded')).not.toBeNull();
    expect(container.querySelector('.plate .below, .avatar .below, .hole .below')).toBeNull();
    expect(screen.getByRole('button', { name: 'Both' })).toBeEnabled();
  });

  it('draws no empty column when there is nothing to say', () => {
    const { container } = render(<Seat {...base} seat={makeSeat(1)} />);
    expect(container.querySelector('.callouts')).toBeNull();
  });

  it('tells you what you currently hold, but never describes someone else', () => {
    const { rerender } = render(<Seat {...base} mine seat={makeSeat(0, { cards: ['Ks', 'Kd'] })} />);
    expect(screen.getByText('Pair')).toBeInTheDocument();
    rerender(<Seat {...base} mine={false} seat={makeSeat(1, { cards: ['Ks', 'Kd'] })} />);
    expect(screen.queryByText('Pair')).not.toBeInTheDocument();
  });

  it('stops describing your hand once you fold or the hand is over', () => {
    const { rerender } = render(<Seat {...base} mine seat={makeSeat(0, { cards: ['Ks', 'Kd'], folded: true })} />);
    expect(screen.queryByText('Pair')).not.toBeInTheDocument();
    rerender(<Seat {...base} mine showBadge={false} seat={makeSeat(0, { cards: ['Ks', 'Kd'] })} />);
    expect(screen.queryByText('Pair')).not.toBeInTheDocument();
  });

  it('flags a disconnected player and shows a made hand name at showdown', () => {
    render(<Seat {...base} seat={makeSeat(1, { connected: false, handName: 'Flush' })} />);
    expect(screen.getByTitle('Disconnected')).toBeInTheDocument();
    expect(screen.getByText('Flush')).toBeInTheDocument();
  });

  it("shows the player's own picture: a generated one for a guest, their saved one for a Google player", () => {
    const { container, rerender } = render(<Seat {...base} seat={makeSeat(1, { playerId: 'guest:b' })} />);
    expect(container.querySelector('img')?.getAttribute('src')).toMatch(/^data:image\/svg\+xml,/);
    rerender(<Seat {...base} seat={makeSeat(1, { playerId: 'google:7' })} />);
    expect(container.querySelector('img')?.getAttribute('src')).toBe('/api/avatar/google%3A7');
  });

  describe('turn timer', () => {
    afterEach(() => vi.useRealTimers());
    const fill = (c: HTMLElement) => c.querySelector('[class*="timerFill"]') as HTMLElement | null;

    it("shows no timer when it is not the seat's turn", () => {
      render(<Seat {...base} seat={makeSeat(1)} />);
      expect(screen.queryByRole('timer')).not.toBeInTheDocument();
    });

    it('puts the timer bar inside the name plate, not around the avatar', () => {
      const timer = { deadline: Date.now() + 10_000, totalMs: 10_000 };
      const { container } = render(<Seat {...base} active seat={makeSeat(1)} timer={timer} />);
      const bar = screen.getByRole('timer');
      expect(bar.closest('[class*="plate"]')).not.toBeNull();
      expect(container.querySelector('svg')).toBeNull();
    });

    it('runs the bar for exactly the time left, once, however often the seat re-renders', () => {
      vi.useFakeTimers();
      vi.setSystemTime(1_000_000);
      const timer = { deadline: 1_000_000 + 10_000, totalMs: 10_000 };
      const { container, rerender } = render(<Seat {...base} active seat={makeSeat(1)} timer={timer} />);
      expect(fill(container)?.style.animationDuration).toBe('10000ms');

      // Four seconds later the table re-renders (the countdown ticks twice a second). The animation is
      // already running with its original length, so changing it would make the bar empty too early.
      vi.setSystemTime(1_004_000);
      rerender(<Seat {...base} active seat={makeSeat(1)} timer={{ ...timer }} />);
      expect(fill(container)?.style.animationDuration).toBe('10000ms');
    });

    it('starts a new bar, full, for a new deadline', () => {
      vi.useFakeTimers();
      vi.setSystemTime(1_000_000);
      const { container, rerender } = render(
        <Seat {...base} active seat={makeSeat(1)} timer={{ deadline: 1_010_000, totalMs: 10_000 }} />,
      );
      vi.setSystemTime(1_020_000);
      rerender(<Seat {...base} active seat={makeSeat(1)} timer={{ deadline: 1_030_000, totalMs: 10_000 }} />);
      expect(fill(container)?.style.animationDuration).toBe('10000ms');
      expect(fill(container)?.style.transform).toBe('scaleX(1)');
    });

    it('joins a turn already under way with only the time that is left', () => {
      vi.useFakeTimers();
      vi.setSystemTime(1_000_000);
      const { container } = render(
        <Seat {...base} active seat={makeSeat(1)} timer={{ deadline: 1_003_000, totalMs: 10_000 }} />,
      );
      expect(fill(container)?.style.animationDuration).toBe('3000ms');
      expect(fill(container)?.style.transform).toBe('scaleX(0.3)');
    });
  });

  describe('emotes', () => {
    it('shows a reaction beside the avatar', () => {
      render(<Seat {...base} seat={makeSeat(1)} emote={{ id: 'clap', key: 1 }} />);
      expect(screen.getByRole('img', { name: 'Well played' })).toHaveTextContent('👏');
    });

    it('shows nothing without one', () => {
      render(<Seat {...base} seat={makeSeat(1)} />);
      expect(screen.queryByRole('img')).not.toBeInTheDocument();
    });

    it('freezes the seat and lets it snow for the freezing face', () => {
      const { container } = render(<Seat {...base} seat={makeSeat(1)} emote={{ id: 'cold', key: 1 }} />);
      expect(container.querySelector('[class*="seat"][class*="frozen"]')).not.toBeNull();
      expect(container.querySelectorAll('[class*="flake"]').length).toBeGreaterThan(3);
    });

    it('moves a different way each time the same emote is sent', () => {
      const { container, rerender } = render(<Seat {...base} seat={makeSeat(1)} emote={{ id: 'dead', key: 1 }} />);
      const first = container.querySelector('[class*="glyph"]')?.className;
      rerender(<Seat {...base} seat={makeSeat(1)} emote={{ id: 'dead', key: 2 }} />);
      expect(container.querySelector('[class*="glyph"]')?.className).not.toBe(first);
    });

    it('puts the emote button beside your own plate only, away from where reactions appear', () => {
      const onEmote = vi.fn();
      const { rerender, container } = render(<Seat {...base} mine seat={makeSeat(0)} onEmote={onEmote} />);
      expect(screen.getByRole('button', { name: 'Emotes' })).toBeInTheDocument();
      expect(container.querySelector('[class*="slotLeft"]')).not.toBeNull(); // reactions appear on the right
      rerender(<Seat {...base} mine seat={makeSeat(0)} onEmote={onEmote} emoteSide="left" />);
      expect(container.querySelector('[class*="slotRight"]')).not.toBeNull();
      rerender(<Seat {...base} seat={makeSeat(1)} onEmote={onEmote} />);
      expect(screen.queryByRole('button', { name: 'Emotes' })).not.toBeInTheDocument();
    });

    it('sends the emote you pick', async () => {
      const onEmote = vi.fn();
      render(<Seat {...base} mine seat={makeSeat(0)} onEmote={onEmote} />);
      await userEvent.click(screen.getByRole('button', { name: 'Emotes' }));
      await userEvent.click(screen.getByRole('button', { name: 'Shark' }));
      expect(onEmote).toHaveBeenCalledExactlyOnceWith('shark');
    });

    it('leaves an ordinary emote unfrozen, without snow', () => {
      const { container } = render(<Seat {...base} seat={makeSeat(1)} emote={{ id: 'laugh', key: 1 }} />);
      expect(container.querySelector('[class*="frozen"]')).toBeNull();
      expect(container.querySelector('[class*="flake"]')).toBeNull();
    });
  });
});

describe('Seat in big blinds', () => {
  it('shows the stack, the last action and a win in big blinds', () => {
    const seat = makeSeat(1, {
      stack: 450,
      lastAction: { action: 'raise', amount: 60, to: 60, allIn: false },
    });
    render(
      <AmountsProvider mode="bb" bigBlind={20}>
        <Seat {...base} seat={seat} winner={100} />
      </AmountsProvider>,
    );
    expect(screen.getByText('22.5 BB')).toBeInTheDocument();
    expect(screen.getByText('Raise 3 BB')).toBeInTheDocument();
    expect(screen.getByText('+5 BB')).toBeInTheDocument();
  });
});
