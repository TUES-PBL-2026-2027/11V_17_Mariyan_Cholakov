import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { tabPanelProps, Tabs } from './Tabs';

const TABS = [
  { value: 'one', label: 'One' },
  { value: 'two', label: 'Two' },
  { value: 'three', label: 'Three' },
] as const;

function Screen() {
  const [value, setValue] = useState<'one' | 'two' | 'three'>('one');
  return (
    <>
      <Tabs id="x" label="Sections" tabs={TABS} value={value} onChange={setValue} />
      <div {...tabPanelProps('x', value)}>Panel {value}</div>
    </>
  );
}

const tab = (name: string) => screen.getByRole('tab', { name });

function expectChosen(name: string) {
  expect(tab(name)).toHaveAttribute('aria-selected', 'true');
  expect(tab(name)).toHaveFocus();
  expect(screen.getByRole('tabpanel', { name })).toBeInTheDocument();
}

describe('Tabs', () => {
  it('ties the chosen tab to the panel and keeps the others out of the tab order', () => {
    render(<Screen />);

    expect(screen.getByRole('tablist', { name: 'Sections' })).toBeInTheDocument();
    const panel = screen.getByRole('tabpanel', { name: 'One' });
    expect(tab('One')).toHaveAttribute('aria-controls', panel.id);
    expect(tab('One')).toHaveAttribute('tabindex', '0');
    expect(tab('Two')).toHaveAttribute('tabindex', '-1');
    expect(tab('Two')).toHaveAttribute('aria-selected', 'false');
  });

  it('moves with the arrow keys, round the ends, and with Home and End', async () => {
    render(<Screen />);
    await userEvent.tab();
    expect(tab('One')).toHaveFocus();

    await userEvent.keyboard('{ArrowRight}');
    expectChosen('Two');
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    expectChosen('Three');
    await userEvent.keyboard('{ArrowRight}');
    expectChosen('One');
    await userEvent.keyboard('{End}');
    expectChosen('Three');
    await userEvent.keyboard('{Home}');
    expectChosen('One');
  });

  it('chooses a tab that is pressed', async () => {
    render(<Screen />);

    await userEvent.click(tab('Three'));

    expect(screen.getByText('Panel three')).toBeInTheDocument();
  });
});
