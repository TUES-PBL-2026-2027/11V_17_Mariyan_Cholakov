'use client';

import { BirthYearField } from '@/components/profile/BirthYearField';
import { LevelPicker } from '@/components/profile/LevelPicker';
import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { listDistricts, type DistrictSummary } from '@/lib/api';
import { t } from '@/lib/messages';
import { useLoad } from '@/lib/useLoad';
import { DistrictList } from './DistrictList';
import { OnboardingHeader } from './OnboardingHeader';
import { useOnboarding } from './useOnboarding';
import { useTitleFocus } from './useSteps';

type Flow = ReturnType<typeof useOnboarding>;
type Districts = ReturnType<typeof useLoad<DistrictSummary[]>>;

function Choice({ flow, districts }: { flow: Flow; districts: Districts }) {
  const { answers, answer, step, missing } = flow;
  if (step.name === 'level') {
    return <LevelPicker value={answers.ntrp} onChange={(ntrp) => answer({ ntrp })} />;
  }
  if (step.name === 'year') {
    const choose = (birthYear: number) => answer({ birthYear });
    return <BirthYearField value={answers.birthYear} onChange={choose} error={missing} />;
  }
  return (
    <DistrictList
      districts={districts.result}
      onRetry={districts.retry}
      value={answers.districtId}
      onChange={(districtId) => answer({ districtId })}
    />
  );
}

// The message is in the pinned bar, where it shows however long the list above it is.
function Footer({ flow }: { flow: Flow }) {
  const { step, missing, saveError, isPending } = flow;
  // The year has a field of its own to show its message under.
  const error = step.name === 'year' ? saveError : (missing ?? saveError);
  return (
    <div className="sticky bottom-0 mt-auto grid gap-3 border-t border-line bg-bar px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+16px)] backdrop-blur-xl backdrop-saturate-180">
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <Button type="submit" size="large" isPinned isPending={isPending}>
        {step.name === 'year' ? t('onboarding.finish') : t('onboarding.continue')}
      </Button>
    </div>
  );
}

export function Onboarding() {
  const flow = useOnboarding();
  const titleRef = useTitleFocus(flow.index);
  // Loaded here, so that going back to the first step does not load them again.
  const districts = useLoad(listDistricts);
  return (
    <>
      <OnboardingHeader index={flow.index} step={flow.step.name} titleRef={titleRef} />
      <main className="flex flex-1 flex-col">
        <form onSubmit={flow.onSubmit} noValidate className="flex flex-1 flex-col">
          <div className="px-4 pt-3.5 pb-4">
            <Choice flow={flow} districts={districts} />
          </div>
          <Footer flow={flow} />
        </form>
      </main>
    </>
  );
}
