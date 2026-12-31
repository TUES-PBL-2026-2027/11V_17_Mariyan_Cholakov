'use client';

import { useEffect, useRef } from 'react';
import { useAccount } from '@/components/account/AccountContext';
import { EntryBoard } from '@/components/score/EntryBoard';
import { EntryControls } from '@/components/score/EntryControls';
import { team } from '@/components/score/names';
import { useScoreFocus } from '@/components/score/useScoreFocus';
import { SCORE_ERROR_ID } from '@/components/score/check';
import { SubmitBar } from '@/components/SubmitBar';
import { TextField } from '@/components/TextField';
import { AUTO_CONFIRM_HOURS } from '@/lib/limits';
import { t } from '@/lib/messages';
import { dayRange } from './played-at';
import { PlayerFields } from './PlayerFields';
import {
  DAY_PLACE,
  FIELD_PLACES,
  usePastResultForm,
  type FormProps,
  type PastResultForm as Form,
} from './usePastResultForm';

function DayField({ form }: { form: Form }) {
  const { failure } = form.entry;
  return (
    <TextField
      type="date"
      name="playedAt"
      autoComplete="off"
      label={t('pastResult.date')}
      data-place={DAY_PLACE}
      error={failure?.place === DAY_PLACE ? failure.message : undefined}
      {...dayRange(new Date())}
      value={form.day}
      onChange={(event) => form.changeDay(event.target.value)}
    />
  );
}

/** Who is asked to answer: the admin is not asked about their own result. */
function hintText({ chosen }: Form, adminId: number): string {
  const hours = AUTO_CONFIRM_HOURS;
  const own = chosen.findIndex((member) => member?.userId === adminId);
  if (own < 0) return t('pastResult.loserAsked', { hours });
  const other = chosen[own === 0 ? 1 : 0];
  if (!other) return t('pastResult.otherAsked', { hours });
  return t('pastResult.oneAsked', { name: other.displayName, hours });
}

/* The admin enters it for others, so the first row is a name and never "You". */
function Score({ form }: { form: Form }) {
  const { entry, chosen } = form;
  useScoreFocus(entry);
  const [first, second] = chosen.map(
    (member, side) => member?.displayName ?? t('pastResult.playerNumber', { number: side + 1 }),
  );
  const names = [first!, second!] as const;
  return (
    <>
      <EntryBoard form={entry} names={names} avatars={names} />
      <EntryControls form={entry} teams={[team([first!]), team([second!])]} />
    </>
  );
}

/** What was refused that no field above says for itself. */
function barError({ entry: { failure } }: Form) {
  return FIELD_PLACES.includes(failure?.place ?? '') ? undefined : failure?.message;
}

/** Where the bar is not pinned, a sentence added to it pushes the button out of sight. */
function useShowRefusal({ entry: { failure } }: Form) {
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    // What names a place gets the focus there instead.
    if (!failure || failure.place) return;
    formRef.current?.querySelector('[type="submit"]')?.scrollIntoView?.({ block: 'nearest' });
  }, [failure]);
  return formRef;
}

export function PastResultForm(props: FormProps) {
  const form = usePastResultForm(props);
  const { id } = useAccount();
  const formRef = useShowRefusal(form);
  return (
    <form ref={formRef} onSubmit={form.submit} noValidate className="flex flex-1 flex-col">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-[22px] px-4 py-[22px]">
        <PlayerFields form={form} />
        <DayField form={form} />
      </div>
      <Score form={form} />
      <p className="mt-auto px-4 py-5 text-[0.8125rem] text-ink-2 wrap-anywhere">
        {hintText(form, id)}
      </p>
      {/* Unpinned on a short screen with or without a refusal, so that one never moves the button. */}
      <SubmitBar
        label={t('pastResult.send')}
        isPending={form.isPending}
        error={barError(form)}
        errorId={SCORE_ERROR_ID}
        isTall
      />
    </form>
  );
}
