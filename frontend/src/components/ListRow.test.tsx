import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ListRow } from './ListRow';

describe('ListRow', () => {
  it('keeps a button in a linked row outside the link', () => {
    render(
      <ul>
        <ListRow href="/games/12" title="Borovo Courts" trailing={<button>Join</button>} />
      </ul>,
    );

    const link = screen.getByRole('link', { name: 'Borovo Courts' });
    expect(link).toHaveAttribute('href', '/games/12');
    expect(link).not.toContainElement(screen.getByRole('button', { name: 'Join' }));
  });
});
