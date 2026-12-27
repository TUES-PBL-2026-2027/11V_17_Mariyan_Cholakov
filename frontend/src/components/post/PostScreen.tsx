'use client';

import { useSearchParams } from 'next/navigation';
import { useProfile } from '@/components/account/AccountContext';
import { Header } from '@/components/Header';
import { SubmitBar } from '@/components/SubmitBar';
import { backTarget } from '@/lib/back-target';
import { t } from '@/lib/messages';
import { toId } from '@/lib/route-id';
import { ClubField } from './ClubField';
import { FormatField } from './FormatField';
import { GroupField } from './GroupField';
import { LevelRangeField } from './LevelRangeField';
import { NoteField } from './NoteField';
import { usePostForm } from './usePostForm';
import { WhenField } from './WhenField';

type Form = ReturnType<typeof usePostForm>;
type FieldsProps = Pick<Form, 'now' | 'draft' | 'groups' | 'edit' | 'failure'>;

function Fields({ now, draft, groups, edit, failure }: FieldsProps) {
  const { fieldErrors } = failure;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-[22px] px-4 pt-[22px] pb-6">
      <FormatField value={draft.format} onChange={(format) => edit({ format })} />
      <WhenField now={now} draft={draft} edit={edit} error={fieldErrors.startsAt} />
      <ClubField
        value={draft.clubId}
        onChange={(clubId) => edit({ clubId })}
        error={fieldErrors.clubId}
      />
      <LevelRangeField levels={draft.levels} onChange={(levels) => edit({ levels })} />
      <GroupField
        groups={groups}
        onChange={(groupId) => edit({ groupId })}
        error={fieldErrors.groupId}
      />
      <NoteField value={draft.note} onChange={(note) => edit({ note })} error={fieldErrors.note} />
    </div>
  );
}

function PostForm({ ntrp, groupId }: { ntrp: number; groupId: number | null }) {
  const { formRef, onSubmit, isPending, ...fields } = usePostForm(ntrp, groupId);
  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-1 flex-col">
      <Fields {...fields} />
      <SubmitBar label={t('post.submit')} isPending={isPending} error={fields.failure.formError} />
    </form>
  );
}

export function PostScreen() {
  const { profile } = useProfile();
  // Set by the button on a group's page.
  const groupId = toId(useSearchParams().get('group') ?? '');
  return (
    <>
      <Header
        title={t('post.title')}
        back={backTarget(groupId === null ? undefined : `/groups/${groupId}`)}
      />
      <main className="flex flex-1 flex-col">
        {/* The gate above lets nobody in without a profile; this tells the compiler. */}
        {profile && <PostForm ntrp={profile.ntrp} groupId={groupId} />}
      </main>
    </>
  );
}
