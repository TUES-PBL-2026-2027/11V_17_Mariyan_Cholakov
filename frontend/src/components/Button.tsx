'use client';

import Link from 'next/link';
import type { MouseEvent, ReactNode } from 'react';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';

const VARIANTS = {
  primary: 'bg-btn text-on-btn active:bg-btn-press',
  secondary: 'bg-control text-green ring-1 ring-inset ring-line-strong',
  danger: 'bg-control text-error ring-1 ring-inset ring-line-strong',
  onPhoto: 'bg-on-photo-button text-green',
};

const SIZES = {
  small: 'min-h-11 min-w-11 px-[18px] text-secondary',
  large: 'min-h-[52px] w-full px-5 text-body',
  /** A square for one icon, as tall as a large button. */
  icon: 'size-[52px]',
};

interface CommonProps {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  /** For a large button at the bottom of the screen, whose corners follow the screen's. */
  isPinned?: boolean;
  children: ReactNode;
}

interface ActionProps extends CommonProps {
  href?: never;
  type?: 'button' | 'submit';
  /** The id of the form that a button outside it submits. */
  form?: string;
  onClick?: () => void;
  disabled?: boolean;
  isPending?: boolean;
  /** The name of a button that shows only an icon. */
  label?: string;
}

interface LinkProps extends CommonProps {
  href: string;
  /** Loads the page anew, its title and tags included, instead of moving inside the app. */
  isFullLoad?: boolean;
  /** Takes this screen's place in the history. */
  isReplace?: boolean;
  type?: never;
  form?: never;
  onClick?: never;
  disabled?: never;
  isPending?: never;
  /** The name of a link that shows only an icon. */
  label?: string;
}

export type ButtonProps = ActionProps | LinkProps;

function classesFor({ variant = 'primary', size = 'small', isPinned, disabled }: ButtonProps) {
  const sizeRadius = size === 'small' ? 'rounded-small' : 'rounded-large';
  return cx(
    'relative inline-flex items-center justify-center gap-2 text-center font-semibold',
    SIZES[size],
    isPinned ? 'rounded-edge' : sizeRadius,
    disabled ? 'cursor-not-allowed bg-disabled text-on-disabled' : VARIANTS[variant],
  );
}

// Keeps a second tap from submitting the form again. The disabled attribute would drop focus.
function block(event: MouseEvent) {
  event.preventDefault();
}

function ActionButton(props: ActionProps) {
  const { type = 'button', form, onClick, disabled, isPending, label, children } = props;
  return (
    <>
      <button
        type={type}
        form={form}
        className={classesFor(props)}
        disabled={disabled}
        aria-label={label}
        aria-disabled={isPending || undefined}
        aria-busy={isPending || undefined}
        onClick={isPending ? block : onClick}
      >
        {/* Invisible rather than removed, so the button keeps its width and name. */}
        <span className={cx('inline-flex items-center gap-2', isPending && 'opacity-0')}>
          {children}
        </span>
        {isPending && <Spinner />}
      </button>
      <span role="status" className="sr-only">
        {isPending && t('button.pending')}
      </span>
    </>
  );
}

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-0 m-auto size-5 animate-spin rounded-full border-2 border-current border-r-transparent"
    />
  );
}

export function Button(props: ButtonProps) {
  if (props.href === undefined) return <ActionButton {...props} />;
  const link = {
    href: props.href,
    className: classesFor(props),
    'data-button': true,
    'aria-label': props.label,
    children: props.children,
  };
  return props.isFullLoad ? <a {...link} /> : <Link {...link} replace={props.isReplace} />;
}
