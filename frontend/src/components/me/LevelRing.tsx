import type { LevelProgress } from '@/lib/api';
import { t } from '@/lib/messages';

const CENTRE = 52;
const CIRCLE = { cx: CENTRE, cy: CENTRE, r: 46, fill: 'none', strokeWidth: 9 };

function ringText({ level, nextLevel, percent }: LevelProgress) {
  if (nextLevel === null) {
    const top = level.toFixed(1);
    return { main: top, note: t('me.topLevel'), label: t('me.ringTopLabel', { level: top }) };
  }
  const next = nextLevel.toFixed(1);
  return {
    main: t('me.percent', { percent }),
    note: t('me.toLevel', { level: next }),
    label: t('me.ringLabel', { percent, level: next }),
  };
}

/** How far the rating is to the next level. The top level has nowhere further, so it is full. */
export function LevelRing({ progress }: { progress: LevelProgress }) {
  const { main, note, label } = ringText(progress);
  const percent = progress.nextLevel === null ? 100 : progress.percent;
  return (
    // Sized in pixels, text included: at large text sizes it would outgrow the circle.
    <svg viewBox="0 0 104 104" role="img" aria-label={label} className="size-[104px] shrink-0">
      <circle {...CIRCLE} className="stroke-ring-track" />
      {/* A round cap would draw a dot for no progress at all. */}
      {percent > 0 && (
        <circle
          {...CIRCLE}
          pathLength={100}
          strokeDasharray={`${percent} 100`}
          strokeLinecap="round"
          transform={`rotate(-90 ${CENTRE} ${CENTRE})`}
          className="stroke-ring-fill motion-safe:animate-ring"
        />
      )}
      <text x={CENTRE} y="53" textAnchor="middle" fontSize="22" className="fill-ink font-extrabold">
        {main}
      </text>
      <text x={CENTRE} y="70" textAnchor="middle" fontSize="12" className="fill-ink font-bold">
        {note}
      </text>
    </svg>
  );
}
