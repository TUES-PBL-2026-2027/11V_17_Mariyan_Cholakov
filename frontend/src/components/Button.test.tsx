import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';

describe('Button', () => {
  it('is a button that does not submit unless asked to', () => {
    render(<Button>Join</Button>);

    expect(screen.getByRole('button', { name: 'Join' })).toHaveAttribute('type', 'button');
  });

  it('is a link when it has a destination', () => {
    render(<Button href="/games">Back to games</Button>);

    expect(screen.getByRole('link', { name: 'Back to games' })).toHaveAttribute('href', '/games');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('does not fire when disabled', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Join
      </Button>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Join' }));

    expect(onClick).not.toHaveBeenCalled();
  });

  it('neither fires nor submits while pending, and says so', async () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <Button type="submit" isPending onClick={onClick}>
          Save
        </Button>
      </form>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(onClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('Please wait');
  });
});
