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
import { LevelRangeField } from '@/components/level-range/LevelRangeField';
import { NoteField } from './NoteField';
import { SECTION } from './sections';
import { useClubs } from './useClubs';
import { usePostForm } from './usePostForm';
import { WhenField } from './WhenField';

type Form = ReturnType<typeof usePostForm>;
type FieldsProps = Pick<Form, 'now' | 'draft' | 'groups' | 'edit' | 'failure'>;

function Fields({ now, draft, groups, edit, failure }: FieldsProps) {
  const { fieldErrors } = failure;
  const clubs = useClubs();
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] divide-y divide-line pb-2">
      <FormatField value={draft.format} onChange={(format) => edit({ format })} />
      <WhenField now={now} draft={draft} edit={edit} error={fieldErrors.startsAt} />
      <div className={SECTION}>
        <ClubField
          clubs={clubs}
          value={draft.clubId}
          onChange={(clubId) => edit({ clubId })}
          error={fieldErrors.clubId}
        />
      </div>
      <div className={SECTION}>
        <LevelRangeField levels={draft.levels} onChange={(levels) => edit({ levels })} />
      </div>
      <GroupField
        groups={groups}
        onChange={(groupId) => edit({ groupId })}
        error={fieldErrors.groupId}
      />
      <div className={SECTION}>
        <NoteField
          value={draft.note}
          onChange={(note) => edit({ note })}
          error={fieldErrors.note}
        />
      </div>
    </div>
  );
}

function PostForm({ groupId }: { groupId: number | null }) {
  const { formRef, onSubmit, isPending, ...fields } = usePostForm(groupId);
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
        {profile && <PostForm groupId={groupId} />}
      </main>
    </>
  );
}
