import Image, { type StaticImageData } from 'next/image';
import { cx } from '@/lib/class-names';

interface CourtPhotoProps {
  src: StaticImageData;
  /** The width the covering photo is drawn at, which follows the screen's height. */
  sizes: string;
  /** Where the photo's box lies on the screen. */
  className?: string;
  motion?: string;
  isPreloaded?: boolean;
}

export function CourtPhoto({ src, sizes, className, motion, isPreloaded }: CourtPhotoProps) {
  return (
    <div className={cx('absolute inset-0 -z-10', className)}>
      <Image
        src={src}
        alt=""
        fill
        sizes={sizes}
        preload={isPreloaded}
        className={cx('[transform:scale(1.06)] object-cover object-[30%_50%] court-grade', motion)}
      />
    </div>
  );
}
