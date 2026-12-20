import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ChipArt } from './ChipArt';

describe('ChipArt', () => {
  it('is a decorative picture in the colour and size it is given', () => {
    const { container } = render(<ChipArt color="#c0392b" size={90} />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('width', '90');
    expect(container.querySelector('circle')).toHaveAttribute('fill', '#c0392b');
  });
});
