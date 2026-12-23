import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Segmented } from './Segmented';

const OPTIONS = [
  { value: 'singles', label: 'Singles' },
  { value: 'doubles', label: 'Doubles' },
] as const;

function GameType() {
  const [value, setValue] = useState<'singles' | 'doubles'>('singles');
  return <Segmented legend="Game type" options={OPTIONS} value={value} onChange={setValue} />;
}

describe('Segmented', () => {
  it('is one tab stop whose arrow keys move the choice', async () => {
    render(<GameType />);
    expect(screen.getByRole('group', { name: 'Game type' })).toBeInTheDocument();

    await userEvent.tab();
    expect(screen.getByRole('radio', { name: 'Singles' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');

    expect(screen.getByRole('radio', { name: 'Doubles' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Doubles' })).toHaveFocus();
  });
});
