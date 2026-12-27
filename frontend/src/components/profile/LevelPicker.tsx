import { Radio } from '@/components/Radio';
import { cx } from '@/lib/class-names';
import { t } from '@/lib/messages';

const LEVELS = [
  { ntrp: 2.5, key: 'newcomer' },
  { ntrp: 3, key: 'consistent' },
  { ntrp: 3.5, key: 'club' },
  { ntrp: 4, key: 'solid' },
  { ntrp: 4.5, key: 'strong' },
  { ntrp: 5, key: 'advanced' },
] as const;

const CARD_CLASSES =
  'grid scroll-mb-24 cursor-pointer grid-cols-[minmax(3.25rem,auto)_minmax(0,1fr)_22px] items-center gap-3 rounded-group bg-option px-3.5 py-4 wrap-break-word ring-1 ring-line-strong ring-inset has-checked:bg-tint has-checked:text-green has-checked:ring-[1.5px] has-checked:ring-green has-focus-visible:outline-3 has-focus-visible:outline-ink';

export function levelTitle(ntrp: number): string {
  const level = LEVELS.find((one) => one.ntrp === ntrp);
  const name = `NTRP ${ntrp.toFixed(1)}`;
  return level ? `${name} · ${t(`levels.${level.key}.title`)}` : name;
}

interface LevelPickerProps {
  value: number | null;
  onChange: (ntrp: number) => void;
}

interface LevelCardProps {
  level: (typeof LEVELS)[number];
  isChecked: boolean;
  onChange: (ntrp: number) => void;
}

function LevelCard({ level, isChecked, onChange }: LevelCardProps) {
  const { ntrp, key } = level;
  return (
    <label className={CARD_CLASSES}>
      <span className="text-[1.75rem] font-extrabold tracking-[-0.02em] tabular-nums">
        {ntrp.toFixed(1)}
      </span>
      <span className="text-[0.875rem] leading-[1.3]">
        <b className="block font-bold">{t(`levels.${key}.title`)}</b>
        <span className={cx(!isChecked && 'text-ink-2')}>{t(`levels.${key}.text`)}</span>
      </span>
      <Radio
        tone="accent"
        name="ntrp"
        checked={isChecked}
        onChange={() => onChange(ntrp)}
        className="focus-visible:outline-0"
      />
    </label>
  );
}

export function LevelPicker({ value, onChange }: LevelPickerProps) {
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{t('levels.legend')}</legend>
      <div className="grid gap-2">
        {LEVELS.map((level) => (
          <LevelCard
            key={level.ntrp}
            level={level}
            isChecked={level.ntrp === value}
            onChange={onChange}
          />
        ))}
      </div>
    </fieldset>
  );
}
