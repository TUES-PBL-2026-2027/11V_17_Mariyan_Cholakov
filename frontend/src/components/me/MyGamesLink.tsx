import { Icon } from '@/components/Icon';
import { ListRow } from '@/components/ListRow';
import { t } from '@/lib/messages';

/** The way to the player's own games. It asks for nothing, so it is there whatever fails. */
export function MyGamesLink() {
  return (
    <ul className="mt-9 border-y border-line">
      <ListRow
        href="/me/games"
        leading={
          <span className="grid size-11 shrink-0 place-items-center rounded-[12px] bg-btn text-on-btn">
            <Icon name="calendar" />
          </span>
        }
        title={t('myGames.title')}
        trailing={<Icon name="chevron" size="small" className="text-ink-2" />}
      />
    </ul>
  );
}
