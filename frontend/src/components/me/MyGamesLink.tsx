import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { t } from '@/lib/messages';

/** The way to the player's own games. It asks for nothing, so it is there whatever fails. */
export function MyGamesLink() {
  return (
    <div className="mt-3.5 border-y border-line">
      <Link
        href="/me/games"
        className="flex min-h-13 items-center gap-3 px-4 py-3 transition-colors hover:bg-fill/45 active:bg-fill/75"
      >
        <Icon name="calendar" size="small" className="shrink-0 text-ink" />
        <span className="min-w-0 flex-1 text-[0.9375rem] font-[620] tracking-[-0.012em] text-ink">
          {t('myGames.title')}
        </span>
        <Icon name="chevron" size="small" className="shrink-0 text-ink-2/60" />
      </Link>
    </div>
  );
}
