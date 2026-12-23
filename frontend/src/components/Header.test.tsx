import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Header } from './Header';

const back = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ back }) }));

describe('Header', () => {
  it('shows the logo on a top-level screen', () => {
    render(<Header title="Games" />);

    expect(screen.getByRole('img', { name: 'Deuce' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Games' })).toBeInTheDocument();
  });

  it('links back to a given page', () => {
    render(<Header title="Settings" back={{ href: '/me' }} />);

    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/me');
    expect(screen.queryByRole('img', { name: 'Deuce' })).not.toBeInTheDocument();
  });

  it('goes back in history without one', async () => {
    render(<Header title="Settings" back={{}} />);

    await userEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect(back).toHaveBeenCalledOnce();
  });
});
