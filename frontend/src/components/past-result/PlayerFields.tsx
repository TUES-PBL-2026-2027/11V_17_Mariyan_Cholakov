import { SelectField } from '@/components/SelectField';
import type { Member } from '@/lib/api';
import { t } from '@/lib/messages';
import { sortByName } from '@/lib/sort-by-name';
import { FIRST_PLACE, SECOND_PLACE, type PastResultForm } from './usePastResultForm';

const PLACES = [FIRST_PLACE, SECOND_PLACE] as const;

interface PlayerFieldProps {
  form: PastResultForm;
  side: 0 | 1;
  players: (Member & { name: string })[];
}

/** One player, out of everyone but the one chosen as the other. */
function PlayerField({ form, side, players }: PlayerFieldProps) {
  const { chosen, choose, entry } = form;
  const taken = chosen[side === 0 ? 1 : 0]?.userId;
  const place = PLACES[side];
  return (
    <SelectField
      name={place}
      autoComplete="off"
      label={t('pastResult.playerNumber', { number: side + 1 })}
      isLabelHidden
      data-place={place}
      error={entry.failure?.place === place ? entry.failure.message : undefined}
      value={chosen[side]?.userId ?? ''}
      onChange={(event) => choose(side, Number(event.target.value) || null)}
    >
      <option value="">{t('pastResult.choose')}</option>
      {players
        .filter(({ userId }) => userId !== taken)
        .map(({ userId, name }) => (
          <option key={userId} value={userId}>
            {name}
          </option>
        ))}
    </SelectField>
  );
}

export function PlayerFields({ form }: { form: PastResultForm }) {
  const players = sortByName(
    form.members.map((member) => ({ ...member, name: member.displayName })),
  );
  return (
    <fieldset className="@container">
      <legend className="mb-2 text-secondary font-[650]">{t('pastResult.players')}</legend>
      {/* Under each other where two names would not fit beside one another. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-2.5 @[20rem]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @[20rem]:items-start">
        <PlayerField form={form} side={0} players={players} />
        <span className="text-center font-semibold text-ink-2 @[20rem]:leading-[52px]">
          {t('pastResult.versus')}
        </span>
        <PlayerField form={form} side={1} players={players} />
      </div>
    </fieldset>
  );
}
