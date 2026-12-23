import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TabBar, TabBarView } from './TabBar';

vi.mock('next/navigation', () => ({ usePathname: () => '/rankings' }));

function currentTabs() {
  return screen
    .getAllByRole('link')
    .filter((link) => link.getAttribute('aria-current') === 'page')
    .map((link) => link.textContent);
}

describe('TabBar', () => {
  it.each([
    ['/games', ['Games']],
    ['/games/12', ['Games']],
    ['/games/new', ['Post']],
    ['/groups', ['Groups']],
    ['/me', ['Me']],
    ['/members', []],
    ['/', []],
  ])('marks the tab of %s', (pathname, expected) => {
    render(<TabBarView pathname={pathname} />);

    expect(currentTabs()).toEqual(expected);
  });

  it('follows the current path', () => {
    render(<TabBar />);

    expect(currentTabs()).toEqual(['Rankings']);
  });

  it('adds the meaning of the dot to the name of its tab', () => {
    render(<TabBarView pathname="/games" badge={{ tab: 'groups', label: '2 new games' }} />);

    expect(screen.getByRole('link', { name: /Groups\s*2 new games/ })).toBeInTheDocument();
  });
});
