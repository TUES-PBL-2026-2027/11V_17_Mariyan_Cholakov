import type { ComponentProps } from 'react';
import { cx } from '@/lib/class-names';

const DOT_CLASSES =
  'size-[22px] shrink-0 appearance-none rounded-full border-2 border-line-strong checked:border-0 forced-colors:appearance-auto';

// Peach marks the player's own numbers only, so any other choice is green.
const TONES = { green: 'checked:bg-green', accent: 'checked:bg-accent' };

interface RadioProps extends Omit<ComponentProps<'input'>, 'type'> {
  tone?: keyof typeof TONES;
}

export function Radio({ tone = 'green', className, ...input }: RadioProps) {
  return <input {...input} type="radio" className={cx(DOT_CLASSES, TONES[tone], className)} />;
}
