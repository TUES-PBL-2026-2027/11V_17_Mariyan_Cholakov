import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { NotFoundScreen } from '@/components/not-found/NotFoundScreen';
import { ErrorScreen } from './ErrorScreen';
import { OfflineScreen } from './OfflineScreen';

const HOME = { href: '/games', label: 'Go to games' };

describe('ErrorScreen', () => {
  it('says what happened and tries again on request', async () => {
    const retry = vi.fn();
    render(<ErrorScreen onRetry={retry} home={HOME} />);

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
    expect(retry).toHaveBeenCalledOnce();
  });

  it('offers a way home', () => {
    render(<ErrorScreen onRetry={() => {}} home={HOME} />);

    expect(screen.getByRole('link', { name: 'Go to games' })).toHaveAttribute('href', '/games');
  });
});

describe('OfflineScreen', () => {
  it('says there is no connection and loads the same address again', () => {
    render(<OfflineScreen />);

    expect(screen.getByRole('heading', { name: 'No connection' })).toBeInTheDocument();
    // Testing Library gives an empty address no link role; a browser does.
    expect(screen.getByText('Try again').closest('a')).toHaveAttribute('href', '');
  });
});

describe('NotFoundScreen', () => {
  it('leads back to the games and to the start page', () => {
    render(<NotFoundScreen />);

    expect(screen.getByRole('link', { name: 'Back to games' })).toHaveAttribute('href', '/games');
    expect(screen.getByRole('link', { name: 'start page' })).toHaveAttribute('href', '/');
  });
});
