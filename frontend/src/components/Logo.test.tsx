import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Logo } from './Logo';

const BALL_PATHS = 2;
const WORDMARK_PATHS = 3;

describe('Logo', () => {
  it('is an image named Deuce', () => {
    render(<Logo />);

    expect(screen.getByRole('img', { name: 'Deuce' })).toBeInTheDocument();
  });

  it('draws the whole wordmark by default', () => {
    const { container } = render(<Logo />);

    expect(container.querySelectorAll('path')).toHaveLength(WORDMARK_PATHS);
  });

  it('draws only the split ball as a symbol', () => {
    const { container } = render(<Logo variant="symbol" />);

    expect(container.querySelectorAll('path')).toHaveLength(BALL_PATHS);
  });

  it('colours the segment with the logo token', () => {
    const { container } = render(<Logo />);

    expect(container.querySelector('path')).toHaveClass('fill-logo-seg');
  });
});
