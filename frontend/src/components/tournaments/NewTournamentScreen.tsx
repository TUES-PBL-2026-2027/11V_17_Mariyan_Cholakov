'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { GroupLoader } from '@/components/groups/GroupLoader';
import { Button } from '@/components/Button';
import { Header } from '@/components/Header';
import { NotAvailable } from '@/components/NotAvailable';
import { Segmented } from '@/components/Segmented';
import { SubmitBar } from '@/components/SubmitBar';
import { TextField } from '@/components/TextField';
import { createTournament, type CreateTournamentRequest, type GroupDetails } from '@/lib/api';
import { backTarget } from '@/lib/back-target';
import { NO_FAILURE, toFailure } from '@/lib/form-failure';
import { TOURNAMENT_DAYS_AHEAD, TOURNAMENT_NAME_MAX_LENGTH } from '@/lib/limits';
import { t } from '@/lib/messages';
import { addDays, dayOf } from '@/lib/sofia-time';
import { useFocusOnFailure } from '@/lib/useFocusOnFailure';
import { useSendState } from '@/lib/useSendState';
import { formatText } from './tournament-text';

const FORMATS = (['SINGLE_ELIMINATION', 'ROUND_ROBIN'] as const).map((value) => ({
  value,
  label: formatText(value),
}));

/** The days a tournament can start on. */
function dayRange() {
  const today = dayOf(new Date());
  return { min: today, max: addDays(today, TOURNAMENT_DAYS_AHEAD) };
}

function useNewTournament(groupId: number) {
  const router = useRouter();
  const [draft, setDraft] = useState<CreateTournamentRequest>(() => ({
    name: '',
    format: 'SINGLE_ELIMINATION',
    startsOn: dayOf(new Date()),
  }));
  const [failure, setFailure] = useState(NO_FAILURE);
  const { isSending, isPending, setSending } = useSendState();
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSending.current) return;
    const { min, max } = dayRange();
    if (draft.startsOn < min || draft.startsOn > max) {
      setFailure({ fieldErrors: { startsOn: t('tournaments.startsOnRange') } });
      return;
    }
    setSending(true);
    setFailure(NO_FAILURE);
    try {
      const { id } = await createTournament(groupId, draft);
      // Stays pending: the screen is being left.
      router.replace(`/tournaments/${id}`);
    } catch (error) {
      setFailure(toFailure(['name', 'startsOn'], error, {}));
      setSending(false);
    }
  };
  const edit = (change: Partial<CreateTournamentRequest>) =>
    setDraft((old) => ({ ...old, ...change }));
  const formRef = useFocusOnFailure(failure);
  return { formRef, draft, edit, failure, submit, isPending };
}

function Form({ groupId }: { groupId: number }) {
  const { formRef, draft, edit, failure, submit, isPending } = useNewTournament(groupId);
  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex flex-1 flex-col">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-[22px] px-4 pt-[22px] pb-6">
        <TextField
          name="name"
          label={t('tournaments.name')}
          error={failure.fieldErrors.name}
          maxLength={TOURNAMENT_NAME_MAX_LENGTH}
          autoComplete="off"
          value={draft.name}
          onChange={(event) => edit({ name: event.target.value })}
        />
        <Segmented
          legend={t('tournaments.format')}
          options={FORMATS}
          value={draft.format}
          onChange={(format) => edit({ format })}
        />
        <TextField
          type="date"
          name="startsOn"
          label={t('tournaments.startsOn')}
          error={failure.fieldErrors.startsOn}
          autoComplete="off"
          {...dayRange()}
          value={draft.startsOn}
          onChange={(event) => edit({ startsOn: event.target.value })}
        />
      </div>
      <SubmitBar label={t('tournaments.create')} isPending={isPending} error={failure.formError} />
    </form>
  );
}

function ForRole({ group }: { group: GroupDetails }) {
  const back = `/groups/${group.id}?tab=tournaments`;
  if (group.myRole !== 'ADMIN') {
    return (
      <NotAvailable
        header={t('tournaments.new')}
        backTo={back}
        title={t('tournaments.adminsOnlyTitle')}
        action={<Button href={back}>{t('tournaments.backToGroup')}</Button>}
      />
    );
  }
  return (
    <>
      <Header
        title={t('tournaments.new')}
        sub={<span className="wrap-anywhere">{group.name}</span>}
        back={backTarget(back)}
      />
      <main className="flex flex-1 flex-col">
        <Form groupId={group.id} />
      </main>
    </>
  );
}

/** `id` is the group's, as the address says it. */
export function NewTournamentScreen({ id }: { id: string }) {
  return <GroupLoader id={id}>{(group) => <ForRole group={group} />}</GroupLoader>;
}
