import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Avatar } from './Avatar';

describe('Avatar', () => {
  it('is hidden from screen readers by default', () => {
    render(<Avatar name="Stefan K." />);

    expect(screen.getByText('SK')).toHaveAttribute('aria-hidden', 'true');
  });

  it('is a named image where it stands alone', () => {
    render(<Avatar name="Stefan K." label="Your profile" />);

    expect(screen.getByRole('img', { name: 'Your profile' })).toBeInTheDocument();
  });
});
