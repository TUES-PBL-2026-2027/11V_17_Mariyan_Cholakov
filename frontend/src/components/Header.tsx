import type { ReactNode, Ref } from 'react';
import { cx } from '@/lib/class-names';
import { BackButton } from './BackButton';
import { Logo } from './Logo';

interface HeaderProps {
  title: string;
  /** A line that leads into the title, such as who the title is an invitation to. */
  eyebrow?: string;
  sub?: ReactNode;
  /** Stands beside the title, such as the avatar of the player it names. */
  portrait?: ReactNode;
  /** A screen reached from another one shows a back button where the logo would be. */
  back?: { href?: string };
  /** Takes the place of the logo on a screen that has no way back. */
  leading?: ReactNode;
  actions?: ReactNode;
  /** For a screen whose content runs on from the title, with no line between. */
  isBare?: boolean;
  /** Tabs, a segmented control or a scoreboard, flush with the bottom edge. */
  children?: ReactNode;
  /** A progress bar between the top bar and the title. */
  progress?: ReactNode;
  /** For a screen that moves focus to its title when the content changes. */
  titleRef?: Ref<HTMLHeadingElement>;
}

function Bar({ back, leading, actions }: Pick<HeaderProps, 'back' | 'leading' | 'actions'>) {
  const logo = leading ?? <Logo className="ml-2 h-6 w-auto" />;
  return (
    // At a large text size on a narrow screen the actions move to a line of their own.
    <div className="-mr-1.5 -ml-2 flex min-h-12 flex-wrap items-center gap-1 pt-1.5">
      {back ? <BackButton href={back.href} /> : logo}
      <div className="ml-auto flex items-center gap-1">{actions}</div>
    </div>
  );
}

type TitleProps = Pick<HeaderProps, 'title' | 'eyebrow' | 'sub' | 'titleRef'>;

function Title({ title, eyebrow, sub, titleRef }: TitleProps) {
  return (
    <>
      {eyebrow && <p className="mt-0.5 text-secondary">{eyebrow}</p>}
      <h1
        ref={titleRef}
        tabIndex={titleRef ? -1 : undefined}
        className="mt-0.5 text-title wrap-break-word outline-hidden"
      >
        {title}
      </h1>
      {sub && <p className="mt-1.5 text-secondary">{sub}</p>}
    </>
  );
}

export function Header(props: HeaderProps) {
  const { portrait, children, progress, isBare } = props;
  return (
    <header
      className={cx(
        'bg-header px-4 pt-[calc(env(safe-area-inset-top)+10px)]',
        !isBare && 'border-b border-line',
        !children && 'pb-3.5',
      )}
    >
      <Bar {...props} />
      {progress}
      {portrait ? (
        <div className="mt-4 flex flex-wrap items-center gap-x-3.5 gap-y-2">
          {portrait}
          <div className="min-w-0 flex-[1_1_9rem]">
            <Title {...props} />
          </div>
        </div>
      ) : (
        <div className="mt-3">
          <Title {...props} />
        </div>
      )}
      {children && <div className="mt-3">{children}</div>}
    </header>
  );
}
