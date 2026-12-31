'use client';

import Link from 'next/link';
import type { MouseEvent, ReactNode } from 'react';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';

const VARIANTS = {
  primary:
    'bg-gradient-to-b from-btn-top to-btn text-on-btn shadow-[inset_0_1px_0_rgb(255_255_255/0.22)] hover:brightness-105 active:brightness-95',
  /** A grey fill and no outline, so that only the main button of a screen is solid. */
  secondary: 'bg-fill text-green hover:brightness-95 active:brightness-90',
  /** An aside that must not compete with the screen's buttons. */
  text: 'text-green hover:bg-fill active:bg-fill',
  /** The way back out of a question, which must not look like the thing to press. */
  neutral: 'bg-fill text-ink hover:brightness-95 active:brightness-90',
  danger: 'bg-fill text-error hover:brightness-95 active:brightness-90',
  onPhoto:
    'bg-on-photo-button text-ink shadow-[0_8px_28px_rgb(18_9_5/0.32)] hover:bg-on-photo-button/95 active:bg-on-photo-button/90',
};

const SIZES = {
  small: 'min-h-11 min-w-11 px-4 text-secondary',
  large: 'min-h-[46px] w-full px-5 text-body',
  /** A square for one icon, as tall as a large button. */
  icon: 'size-[46px]',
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
  const sizeRadius = size === 'small' ? 'rounded-full' : 'rounded-large';
  return cx(
    'relative inline-flex cursor-pointer items-center justify-center gap-2 text-center font-semibold transition-[background-color,transform] active:scale-[0.98]',
    SIZES[size],
    isPinned ? 'rounded-full' : sizeRadius,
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
