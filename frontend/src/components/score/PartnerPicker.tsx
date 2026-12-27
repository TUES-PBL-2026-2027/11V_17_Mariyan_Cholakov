import { RadioRow } from '@/components/RadioRow';
import type { Player } from '@/lib/api';
import { t } from '@/lib/messages';
import { PARTNER_PLACE } from './check';

interface PartnerPickerProps {
  others: Player[];
  partnerId: number | null;
  onChange: (partnerId: number) => void;
}

export function PartnerPicker({ others, partnerId, onChange }: PartnerPickerProps) {
  return (
    // The first radio takes the focus when the partner was left out.
    <fieldset tabIndex={-1} data-place={PARTNER_PLACE} className="mx-4 mt-5 min-w-0 outline-hidden">
      <legend className="text-secondary font-[650]">{t('score.partner')}</legend>
      {others.map((player) => (
        <RadioRow
          key={player.userId}
          name="partner"
          isChecked={player.userId === partnerId}
          onChange={() => onChange(player.userId)}
        >
          <span className="min-w-0">{player.displayName}</span>
        </RadioRow>
      ))}
    </fieldset>
  );
}
