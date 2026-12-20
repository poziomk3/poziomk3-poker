import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Avatar } from './Avatar';

const img = (c: HTMLElement) => c.querySelector('img');

describe('Avatar', () => {
  it('is a coloured disc with the initial when it only has a name', () => {
    const { container } = render(<Avatar name="alice" />);
    expect(container).toHaveTextContent('A');
    expect(img(container)).toBeNull();
  });

  it("loads a Google player's saved picture, with a version so a new one replaces the cached one", () => {
    const { container, rerender } = render(<Avatar name="Alice" playerId="google:42" />);
    expect(img(container)!.getAttribute('src')).toBe('/api/avatar/google%3A42');
    rerender(<Avatar name="Alice" playerId="google:42" version={7} />);
    expect(img(container)!.getAttribute('src')).toBe('/api/avatar/google%3A42?v=7');
  });

  it('draws a generated picture for a guest without asking the server', () => {
    const { container } = render(<Avatar name="Zed" playerId="guest:abc" />);
    expect(img(container)!.getAttribute('src')).toMatch(/^data:image\/svg\+xml,/);
  });

  it('gives the same guest the same picture, and different guests different ones', () => {
    const src = (id: string) => img(render(<Avatar name="x" playerId={id} />).container)!.getAttribute('src');
    expect(src('guest:abc')).toBe(src('guest:abc'));
    expect(src('guest:abc')).not.toBe(src('guest:xyz'));
  });

  it('falls back to a generated picture when a Google player has none saved', () => {
    const { container } = render(<Avatar name="Alice" playerId="google:42" />);
    fireEvent.error(img(container)!);
    expect(img(container)!.getAttribute('src')).toMatch(/^data:image\/svg\+xml,/);
  });

  it('tries again for the next player, and after the picture changes', () => {
    const { container, rerender } = render(<Avatar name="Alice" playerId="google:42" />);
    fireEvent.error(img(container)!);
    rerender(<Avatar name="Bob" playerId="google:43" />);
    expect(img(container)!.getAttribute('src')).toBe('/api/avatar/google%3A43');
    rerender(<Avatar name="Bob" playerId="google:43" version={2} />);
    expect(img(container)!.getAttribute('src')).toBe('/api/avatar/google%3A43?v=2');
  });

  it('shows a picture it is given as it is, ahead of everything else', () => {
    const { container } = render(<Avatar name="Alice" playerId="google:42" src="blob:preview" />);
    expect(img(container)!.getAttribute('src')).toBe('blob:preview');
  });
});
