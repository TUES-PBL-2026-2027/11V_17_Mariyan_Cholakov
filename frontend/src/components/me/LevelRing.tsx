import type { LevelProgress } from '@/lib/api';
import { levelName } from '@/lib/level';
import { t } from '@/lib/messages';

const CENTRE = 44;
const CIRCLE = { cx: CENTRE, cy: CENTRE, r: 38, fill: 'none', strokeWidth: 7 };

function ringText({ level, nextLevel, percent }: LevelProgress) {
  if (nextLevel === null) {
    return {
      main: t('me.top'),
      note: t('me.topLevel'),
      caption: null,
      label: t('me.ringTopLabel', { level: levelName(level) }),
    };
  }
  const next = levelName(nextLevel);
  return {
    main: t('me.percent', { percent }),
    note: null,
    caption: t('me.toLevel', { level: next }),
    label: t('me.ringLabel', { percent, level: next }),
  };
}

function RingWords({ main, note }: { main: string; note: string | null }) {
  const centred = { x: CENTRE, textAnchor: 'middle' } as const;
  return (
    <>
      <text
        {...centred}
        y={note ? 44 : 50}
        fontSize="18"
        className="fill-ink font-extrabold tabular-nums"
      >
        {main}
      </text>
      {note && (
        <text {...centred} y="58" fontSize="10.5" className="fill-ink-2 font-semibold">
          {note}
        </text>
      )}
    </>
  );
}

/** How far the rating is to the next level. The top level has nowhere further, so it is full. */
export function LevelRing({ progress }: { progress: LevelProgress }) {
  const { main, note, caption, label } = ringText(progress);
  const percent = progress.nextLevel === null ? 100 : progress.percent;
  return (
    <div className="grid w-[84px] shrink-0 justify-items-center gap-1">
      {/* Sized in pixels, text included: at large text sizes it would outgrow the circle. */}
      <svg viewBox="0 0 88 88" role="img" aria-label={label} className="size-[82px]">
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
        <RingWords main={main} note={note} />
      </svg>
      {/* The next level's name does not fit in the circle. The ring's label already says it. */}
      {caption && (
        <p
          aria-hidden="true"
          className="text-center text-[0.71875rem] leading-tight font-semibold text-ink-2 wrap-break-word"
        >
          {caption}
        </p>
      )}
    </div>
  );
}
