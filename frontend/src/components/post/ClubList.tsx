import { useId } from 'react';
import { Icon } from '@/components/Icon';
import type { ClubSummary } from '@/lib/api';
import { t } from '@/lib/messages';
import type { ClubGroup } from './club-groups';

const ROW_CLASSES =
  'relative flex min-h-13 cursor-pointer items-center justify-between gap-3 border-b border-line py-3 transition-colors wrap-anywhere hover:bg-fill/50 active:bg-fill has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 has-focus-visible:outline-ink';

interface ClubListProps {
  groups: ClubGroup[];
  value: number | null;
  onChange: (clubId: number) => void;
}

interface ClubRowProps {
  name: string;
  club: ClubSummary;
  isChecked: boolean;
  onChange: (clubId: number) => void;
}

function ClubRow({ name, club, isChecked, onChange }: ClubRowProps) {
  return (
    <label className={ROW_CLASSES}>
      <input
        type="radio"
        name={name}
        checked={isChecked}
        onChange={() => onChange(club.id)}
        className="sr-only"
      />
      <span className="min-w-0">
        <b className={`block font-[650] ${isChecked ? 'text-green' : ''}`}>{club.name}</b>
        <span className="block text-[0.8125rem] text-ink-2">{club.address}</span>
      </span>
      {isChecked && <Icon name="check" size="small" className="text-green" />}
    </label>
  );
}

export function ClubList({ groups, value, onChange }: ClubListProps) {
  const name = useId();
  if (groups.length === 0) return <p className="text-secondary text-ink-2">{t('post.noClubs')}</p>;
  return (
    <div className="grid gap-4">
      {groups.map((group) => (
        <fieldset key={group.name} className="min-w-0">
          <legend className="mb-1 text-label tracking-[0.06em] text-ink-2 uppercase">
            {group.name}
          </legend>
          {group.clubs.map((club) => (
            <ClubRow
              key={club.id}
              name={name}
              club={club}
              isChecked={club.id === value}
              onChange={onChange}
            />
          ))}
        </fieldset>
      ))}
    </div>
  );
}
