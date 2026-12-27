import { Segmented } from '@/components/Segmented';
import type { GameFormat } from '@/lib/api';
import { t } from '@/lib/messages';

interface FormatFieldProps {
  value: GameFormat;
  onChange: (format: GameFormat) => void;
}

export function FormatField({ value, onChange }: FormatFieldProps) {
  return (
    <div className="grid gap-2">
      <Segmented
        legend={t('post.format')}
        options={[
          { value: 'SINGLES', label: t('game.singles') },
          { value: 'DOUBLES', label: t('game.doubles') },
        ]}
        value={value}
        onChange={onChange}
      />
      <p className="text-secondary text-ink-2">{t('post.doublesHint')}</p>
    </div>
  );
}
