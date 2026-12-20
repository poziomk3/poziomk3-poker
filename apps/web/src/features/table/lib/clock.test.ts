import { describe, expect, it } from 'vitest';
import { makeView } from '@/test/fixtures';
import { localDeadline, withLocalClock } from './clock';

describe('localDeadline', () => {
  it('leaves the deadline alone when the clocks agree', () => {
    expect(localDeadline(130_000, 100_000, 100_000)).toBe(130_000);
  });

  it('moves it earlier when this browser is ahead of the server', () => {
    // The server says it is 100s and the turn ends at 130s: 30s to go. This browser thinks it is 105s.
    expect(localDeadline(130_000, 100_000, 105_000)).toBe(135_000);
  });

  it('moves it later when this browser is behind the server', () => {
    expect(localDeadline(130_000, 100_000, 95_000)).toBe(125_000);
  });

  it('keeps the time left the same whatever the skew', () => {
    for (const skew of [-3_600_000, -2_500, 0, 4_000, 90_000]) {
      const clientNow = 100_000 + skew;
      expect(localDeadline(130_000, 100_000, clientNow)! - clientNow).toBe(30_000);
    }
  });

  it('passes through no deadline, and servers that send no time', () => {
    expect(localDeadline(null, 100_000, 90_000)).toBeNull();
    expect(localDeadline(130_000, undefined, 90_000)).toBe(130_000);
  });
});

describe('withLocalClock', () => {
  it('returns the same view when there is nothing to adjust', () => {
    const view = makeView();
    expect(withLocalClock(view, 5_000, 1_000)).toBe(view);
  });

  it('adjusts only the deadline', () => {
    const view = makeView({ deadline: 130_000, pot: 40 });
    const out = withLocalClock(view, 100_000, 105_000);
    expect(out.deadline).toBe(135_000);
    expect(out.pot).toBe(40);
  });
});
