import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ErrorMessage } from './ErrorMessage';

describe('ErrorMessage', () => {
  it('is an alert that can describe a field', () => {
    render(
      <>
        <input aria-label="Email" aria-describedby="email-error" />
        <ErrorMessage id="email-error">Enter a valid email address.</ErrorMessage>
      </>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email address.');
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Enter a valid email address.');
  });
});
