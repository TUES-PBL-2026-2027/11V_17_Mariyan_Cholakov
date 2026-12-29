import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { PointsField } from './PointsField';

function Held() {
  const [value, setValue] = useState('');
  return (
    <PointsField
      label="Points"
      place="points-0"
      isInError={false}
      value={value}
      onChange={setValue}
    />
  );
}

describe('PointsField', () => {
  const type = async (text: string) => {
    render(<Held />);
    await userEvent.type(screen.getByLabelText('Points'), text);
    return screen.getByLabelText('Points');
  };

  // The winner has two points more, and nobody's tiebreak goes above 99.
  it.each([
    ['97', '97'],
    ['98', '9'],
    ['99', '9'],
  ])('takes %s as %s', async (typed, kept) => {
    expect(await type(typed)).toHaveValue(kept);
  });
});
