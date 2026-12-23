import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { TextField } from './TextField';

describe('TextField', () => {
  it('is named by its label and described by its hint', () => {
    render(<TextField label="Password" hint="At least 8 characters" />);

    const input = screen.getByLabelText('Password');

    expect(input).toHaveAccessibleDescription('At least 8 characters');
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('is invalid and described by the hint and the error', () => {
    render(<TextField label="Password" hint="Hint." error="Too short." />);

    const input = screen.getByLabelText('Password');

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Hint. Too short.');
  });

  it('hands its input to a ref', () => {
    const ref = createRef<HTMLInputElement>();

    render(<TextField label="Name" ref={ref} />);

    expect(ref.current).toBe(screen.getByLabelText('Name'));
  });
});
