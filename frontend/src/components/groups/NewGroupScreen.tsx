'use client';

import { Header } from '@/components/Header';
import { Hint } from '@/components/Hint';
import { SubmitBar } from '@/components/SubmitBar';
import { TextAreaField } from '@/components/TextAreaField';
import { TextField } from '@/components/TextField';
import { backTarget } from '@/lib/back-target';
import { GROUP_DESCRIPTION_MAX_LENGTH, GROUP_NAME_MAX_LENGTH } from '@/lib/limits';
import { t } from '@/lib/messages';
import { useGroupForm } from './useGroupForm';

type FieldsProps = Pick<ReturnType<typeof useGroupForm>, 'draft' | 'edit' | 'failure'>;

function Fields({ draft, edit, failure }: FieldsProps) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-[22px] px-4 pt-[22px] pb-6">
      <TextField
        label={t('groupForm.name')}
        error={failure.fieldErrors.name}
        maxLength={GROUP_NAME_MAX_LENGTH}
        autoComplete="off"
        value={draft.name}
        onChange={(event) => edit({ name: event.target.value })}
      />
      <TextAreaField
        label={t('groupForm.description')}
        note={t('field.optional')}
        error={failure.fieldErrors.description}
        maxLength={GROUP_DESCRIPTION_MAX_LENGTH}
        placeholder={t('groupForm.descriptionPlaceholder')}
        value={draft.description}
        onChange={(event) => edit({ description: event.target.value })}
      />
      <Hint icon="groups">{t('groupForm.hint')}</Hint>
    </div>
  );
}

export function NewGroupScreen() {
  const { formRef, onSubmit, isPending, ...fields } = useGroupForm();
  return (
    <>
      <Header title={t('groupForm.title')} sub={t('groupForm.sub')} back={backTarget('/groups')} />
      <main className="flex flex-1 flex-col">
        <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-1 flex-col">
          <Fields {...fields} />
          <SubmitBar
            label={t('groupForm.submit')}
            isPending={isPending}
            error={fields.failure.formError}
          />
        </form>
      </main>
    </>
  );
}
