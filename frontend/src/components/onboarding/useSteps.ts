import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { reachableStep, stepAt, type Answers } from './steps';

function stepHref(params: URLSearchParams, index: number): string {
  const query = new URLSearchParams(params);
  query.set('step', stepAt(index).name);
  return `/onboarding?${query}`;
}

/** Each step is its own history entry, so the phone's back button goes one step back. */
export function useSteps(answers: Answers) {
  const router = useRouter();
  const params = useSearchParams();
  const requested = params.get('step');
  const index = reachableStep(requested, answers);
  const step = stepAt(index);
  const isAhead = requested !== null && requested !== step.name;

  useEffect(() => {
    if (isAhead) router.replace(stepHref(params, index));
  }, [isAhead, index, params, router]);

  const goNext = () => router.push(stepHref(params, index + 1));
  return { index, step, goNext };
}

/** Moves to the title after a step change, so that a screen reader says where the player is. */
export function useTitleFocus(step: number) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(step);

  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    titleRef.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step]);

  return titleRef;
}
