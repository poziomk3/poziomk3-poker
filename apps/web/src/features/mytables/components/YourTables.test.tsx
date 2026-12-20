import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { RememberedTable } from '../lib/remembered';
import { YourTables } from './YourTables';

const table = (id: string, over: Partial<RememberedTable> = {}): RememberedTable => ({
  id,
  host: false,
  blinds: { small: 10, big: 20 },
  visitedAt: 1,
  ...over,
});

describe('YourTables', () => {
  it('shows nothing when there are no tables', () => {
    const { container } = render(<YourTables tables={[]} onForget={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('lists each table with its code, blinds and a way back in', () => {
    render(
      <YourTables
        tables={[table('ABC123', { host: true }), table('XYZ789', { blinds: { small: 5, big: 10 } })]}
        onForget={vi.fn()}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Your tables' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('ABC123')).toBeInTheDocument();
    expect(screen.getByText('Blinds 5/10')).toBeInTheDocument();
    const back = screen.getAllByRole('link', { name: 'Back to table' });
    expect(back.map((a) => a.getAttribute('href'))).toEqual(['/t/ABC123', '/t/XYZ789']);
  });

  it('marks the tables you host, and only those', () => {
    render(<YourTables tables={[table('ABC123', { host: true }), table('XYZ789')]} onForget={vi.fn()} />);
    expect(screen.getAllByText('Host')).toHaveLength(1);
  });

  it('forgets a table when asked', async () => {
    const onForget = vi.fn();
    render(<YourTables tables={[table('ABC123'), table('XYZ789')]} onForget={onForget} />);
    await userEvent.click(screen.getByRole('button', { name: 'Forget table XYZ789' }));
    expect(onForget).toHaveBeenCalledWith('XYZ789');
  });
});
