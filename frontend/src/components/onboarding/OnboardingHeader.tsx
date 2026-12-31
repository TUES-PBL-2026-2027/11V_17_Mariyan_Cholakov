import type { Ref } from 'react';
import { Header } from '@/components/Header';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';
import { sessionStore } from '@/lib/session';
import { STEPS, type StepName } from './steps';

function Progress({ current }: { current: number }) {
  return (
    <div aria-hidden="true" className="flex gap-1.5 pt-0.5 pb-3.5">
      {STEPS.map(({ name }, index) => (
        <i
          key={name}
          className={cx(
            'h-1 flex-1 rounded-full transition-colors',
            index < current && 'bg-ink',
            index === current && 'bg-accent',
            index > current && 'bg-step-rest',
          )}
        />
      ))}
    </div>
  );
}

// The way out for someone who is signed in to the wrong account.
function SignOut() {
  return (
    <button
      type="button"
      onClick={sessionStore.signOut}
      className="min-h-11 cursor-pointer rounded-full px-2 text-secondary font-semibold text-ink-2 transition-colors hover:bg-fill hover:text-ink active:bg-fill"
    >
      {t('onboarding.signOut')}
    </button>
  );
}

interface OnboardingHeaderProps {
  index: number;
  step: StepName;
  titleRef: Ref<HTMLHeadingElement>;
}

export function OnboardingHeader({ index, step, titleRef }: OnboardingHeaderProps) {
  return (
    <Header
      title={t(`onboarding.${step}.title`)}
      back={index > 0 ? {} : undefined}
      leading={<SignOut />}
      progress={<Progress current={index} />}
      titleRef={titleRef}
      actions={
        <span className="pr-2 text-[0.8125rem] tabular-nums">
          {t('onboarding.progress', { step: index + 1, total: STEPS.length })}
        </span>
      }
    />
  );
}
