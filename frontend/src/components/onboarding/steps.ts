export interface Answers {
  districtId: number | null;
  ntrp: number | null;
  birthYear: number | null;
}

export const NO_ANSWERS: Answers = { districtId: null, ntrp: null, birthYear: null };

// In the order they are asked. The name is what the address shows as ?step=.
export const STEPS = [
  { name: 'district', answer: 'districtId' },
  { name: 'level', answer: 'ntrp' },
  { name: 'year', answer: 'birthYear' },
] as const;

export type StepName = (typeof STEPS)[number]['name'];

export function stepAt(index: number) {
  return STEPS[index] ?? STEPS[0];
}

/** The step the address asks for, unless an earlier one still has no answer. */
export function reachableStep(requested: string | null, answers: Answers): number {
  const asked = Math.max(
    STEPS.findIndex((step) => step.name === requested),
    0,
  );
  const unanswered = STEPS.findIndex((step) => answers[step.answer] === null);
  return unanswered === -1 ? asked : Math.min(asked, unanswered);
}
