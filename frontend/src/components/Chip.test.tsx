import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Chip } from './Chip';

describe('Chip', () => {
  it('says whether a toggle is pressed', () => {
    render(
      <Chip isPressed onClick={() => {}}>
        Nearby
      </Chip>,
    );

    expect(screen.getByRole('button', { name: 'Nearby', pressed: true })).toBeInTheDocument();
  });

  it('says whether its choice is open, without claiming to be a toggle', () => {
    render(
      <Chip isExpanded={false} isOn hasChevron onClick={() => {}}>
        This week
      </Chip>,
    );

    const chip = screen.getByRole('button', { name: 'This week', expanded: false });
    expect(chip).not.toHaveAttribute('aria-pressed');
  });
});
