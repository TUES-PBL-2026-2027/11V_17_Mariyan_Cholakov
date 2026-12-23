import { render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { Sheet } from './Sheet';

// jsdom has no modal dialogs. What the browser adds on top is covered in e2e/design.spec.ts.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
});

function renderSheet(isOpen: boolean) {
  return (
    <Sheet isOpen={isOpen} onClose={() => {}} title="Leave the game?">
      <p>Your spot opens up.</p>
    </Sheet>
  );
}

describe('Sheet', () => {
  it('opens and closes with isOpen, named by its title', () => {
    const { rerender } = render(renderSheet(false));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(renderSheet(true));
    expect(screen.getByRole('dialog', { name: 'Leave the game?' })).toBeInTheDocument();

    rerender(renderSheet(false));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
