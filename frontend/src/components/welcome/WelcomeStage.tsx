'use client';

import { Icon } from '@/components/Icon';
import { cx } from '@/lib/class-names';

/**
 * A game, a rating and a city rank, tilted like cards on a table below the ball. Screen readers
 * skip it, and short screens drop it so the ball stays in view.
 */
export function WelcomeStage({ isCold }: { isCold: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cx(
        'pointer-events-none relative mt-auto pt-7 pb-9 select-none [@media(max-height:780px)]:hidden',
        isCold && 'animate-rise',
      )}
    >
      <div className="relative mx-auto max-w-[336px] [perspective:1100px]">
        {/* The city rank */}
        <div
          className="relative z-10 mb-1.5 ml-1 inline-flex items-center gap-1.5 rounded-full bg-[#161817]/90 px-3 py-1.5 text-[0.75rem] text-on-photo shadow-[0_12px_28px_rgb(0_0_0/0.55),inset_0_1px_0_rgb(255_255_255/0.16)] ring-1 ring-on-photo/15 backdrop-blur-xl [&_svg]:size-3.5"
          style={{ transform: 'rotateX(6deg) rotateY(8deg) rotateZ(-4deg)' }}
        >
          <Icon name="games" size="small" className="text-[#e87a5e]" />
          <span className="font-[800] text-[#e87a5e] tabular-nums">#7</span>
          <span className="font-medium text-on-photo/85">in Sofia</span>
        </div>

        {/* The rating and how it has moved */}
        <div
          className="absolute -top-6 right-0 z-30 flex items-center gap-2.5 rounded-[14px] bg-gradient-to-br from-[#ffffff] via-[#faf9f5] to-[#efede7] px-3 py-2 text-ink shadow-[0_18px_36px_-6px_rgb(0_0_0/0.64),inset_0_1px_0_rgb(255_255_255/0.95)] ring-1 ring-on-photo/70"
          style={{ transform: 'rotateX(10deg) rotateY(-12deg) rotateZ(4.5deg)' }}
        >
          <div className="tabular-nums">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[1.0625rem] leading-none font-[820] tracking-[-0.035em] text-ink">
                1523
              </span>
              <span className="text-[0.6875rem] leading-none font-bold text-green">+26</span>
            </div>
            <span className="mt-0.5 block text-[0.625rem] leading-none font-medium text-ink-2">
              Intermediate
            </span>
          </div>
          <svg
            viewBox="0 0 46 22"
            fill="none"
            className="h-[20px] w-[42px] shrink-0 overflow-visible"
          >
            <defs>
              <linearGradient id="welcome-spark" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#c84b2f" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#c84b2f" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M2 17 L11 13 L19 15 L29 8 L37 10 L44 3 L44 21 L2 21 Z"
              fill="url(#welcome-spark)"
            />
            <path
              d="M2 17 L11 13 L19 15 L29 8 L37 10 L44 3"
              stroke="#b84024"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="44" cy="3" r="2.6" fill="#ffffff" stroke="#b84024" strokeWidth="1.6" />
          </svg>
        </div>

        {/* The game */}
        <div
          className="relative z-20 rounded-[20px] bg-gradient-to-br from-[#ffffff] via-[#fbfaf7] to-[#f1efe9] p-3.5 text-ink shadow-[0_32px_68px_-14px_rgb(0_0_0/0.76),0_10px_22px_-8px_rgb(0_0_0/0.48),inset_0_1px_0_rgb(255_255_255/0.98)] ring-1 ring-on-photo/60"
          style={{
            transform: 'rotateX(10deg) rotateY(-9deg) rotateZ(-3deg)',
            transformStyle: 'preserve-3d',
          }}
        >
          {/* A reflection across the top left corner */}
          <div
            className="pointer-events-none absolute inset-0 rounded-[20px]"
            style={{
              background:
                'linear-gradient(128deg, rgb(255 255 255 / 0.72) 0%, rgb(255 255 255 / 0.08) 38%, transparent 56%)',
            }}
          />

          <div className="relative">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-1 tabular-nums">
                <span className="text-[1.1875rem] leading-none font-[780] tracking-[-0.035em] text-ink">
                  08:00
                </span>
                <span className="text-[0.75rem] font-medium text-ink-2">– 09:00</span>
              </div>
              <span className="text-[0.71875rem] font-semibold text-green">Fits you</span>
            </div>

            <div className="mt-1.5 text-[0.875rem] leading-tight font-[640] tracking-[-0.015em] text-ink">
              Lozenets Tennis Club
            </div>
            <div className="mt-1 inline-flex items-center gap-1 text-[0.6875rem] font-medium text-ink-2 [&_svg]:size-3">
              <Icon name="check" size="small" className="text-ink" />
              Court booked · Singles
            </div>

            {/* The two sides */}
            <div className="mt-2.5 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-[12px] bg-[#f3f2ed]/90 px-2.5 py-2 ring-1 ring-[#0f1110]/[0.05] ring-inset">
              <div className="flex items-center gap-2">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-card text-[0.625rem] font-bold text-ink shadow-[0_1px_2px_rgb(15_17_16/0.08)] ring-1 ring-[#0f1110]/[0.06]">
                  DS
                </span>
                <div className="min-w-0 leading-tight">
                  <span className="block text-[0.75rem] font-semibold text-ink">Dimitar</span>
                  <span className="block text-[0.65625rem] text-ink-2">Skilled</span>
                </div>
              </div>
              <span className="h-6 w-px border-l border-dashed border-[#0f1110]/18" />
              <div className="flex items-center gap-2">
                <span className="grid size-7 shrink-0 place-items-center rounded-full border border-dashed border-green/45 bg-card/85 text-green [&_svg]:size-3">
                  <Icon name="plus" size="small" />
                </span>
                <span className="text-[0.75rem] font-medium text-ink-2">Open</span>
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span className="text-[0.6875rem] font-medium text-ink-2">
                Intermediate – Advanced
              </span>
              <span className="inline-flex h-7 items-center rounded-[8px] bg-gradient-to-b from-btn-top to-btn px-3 text-[0.75rem] font-semibold text-on-btn shadow-[inset_0_1px_0_rgb(255_255_255/0.22)]">
                Join
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
