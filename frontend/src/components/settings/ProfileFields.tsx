import { BirthYearField } from '@/components/profile/BirthYearField';
import { TextField } from '@/components/TextField';
import type { Profile } from '@/lib/api';
import type { FieldErrors } from '@/lib/form-failure';
import { NAME_MAX_LENGTH } from '@/lib/limits';
import { t } from '@/lib/messages';
import { DistrictField } from './DistrictField';
import type { Draft } from './draft';
import { LevelField } from './LevelField';

interface ProfileFieldsProps {
  profile: Profile;
  draft: Draft;
  edit: (change: Partial<Draft>) => void;
  errors: FieldErrors;
}

export function ProfileFields({ profile, draft, edit, errors }: ProfileFieldsProps) {
  return (
    <div className="grid gap-[22px] px-4 pt-[22px]">
      <TextField
        label={t('settings.name')}
        autoComplete="name"
        maxLength={NAME_MAX_LENGTH}
        value={draft.displayName}
        onChange={(event) => edit({ displayName: event.target.value })}
        error={errors.displayName}
      />
      <DistrictField
        profile={profile}
        value={draft.districtId}
        onChange={(districtId) => edit({ districtId })}
        error={errors.districtId}
      />
      <BirthYearField
        note={t('settings.birthYearNote')}
        value={draft.birthYear}
        onChange={(birthYear) => edit({ birthYear })}
        error={errors.birthYear}
      />
      <LevelField value={draft.ntrp} onChange={(ntrp) => edit({ ntrp })} error={errors.ntrp} />
    </div>
  );
}
