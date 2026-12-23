import { cx } from '@/lib/class-names';

const SCORES = [
  { points: 15, animation: 'animate-tick-15' },
  { points: 30, animation: 'animate-tick-30' },
  { points: 40, animation: 'animate-tick-40' },
];

export function Splash() {
  return (
    <div
      aria-hidden="true"
      data-testid="splash"
      className="pointer-events-none fixed inset-0 z-50 grid animate-splash-out place-items-center bg-btn text-on-btn motion-reduce:hidden"
    >
      <div className="relative h-[1em] w-full text-[5.5rem] leading-none font-[850] tracking-[-0.035em] tabular-nums">
        {SCORES.map(({ points, animation }) => (
          <span
            key={points}
            className={cx('absolute inset-0 flex justify-center opacity-0', animation)}
          >
            {points}
            <i className="mx-[0.04em] font-medium not-italic opacity-55">–</i>
            {points}
          </span>
        ))}
      </div>
    </div>
  );
}
