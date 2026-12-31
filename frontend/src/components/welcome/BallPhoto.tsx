'use client';

import Image from 'next/image';
import { useEffect } from 'react';
import ball from '@/assets/ball.jpg';
import { cx } from '@/lib/class-names';

/** The browser's bar is dark over the photo, and goes back to its colour with the next screen. */
function useDarkBar() {
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    const before = meta?.getAttribute('content');
    const ground = getComputedStyle(document.documentElement).getPropertyValue('--photo-ground');
    meta?.setAttribute('content', ground.trim());
    return () => {
      if (before) meta?.setAttribute('content', before);
    };
  }, []);
}

/**
 * The tennis ball behind the welcome and sign-in screens. It lies in the same place on both, so
 * going from one to the other moves only what is in front of it.
 */
export function BallPhoto({ motion }: { motion?: string }) {
  useDarkBar();
  return (
    <>
      <div className="absolute inset-x-0 -top-[17%] bottom-[48%] -z-10 mask-b-from-64%">
        <Image
          src={ball}
          alt=""
          fill
          sizes="105vh"
          preload
          className={cx('[transform:scale(1.06)] object-cover object-[65%_50%]', motion)}
        />
      </div>
      <div data-ball-photo className="absolute inset-0 -z-10 bg-(image:--photo-scrim)" />
      <div className="absolute inset-0 -z-10 court-grain" />
    </>
  );
}
