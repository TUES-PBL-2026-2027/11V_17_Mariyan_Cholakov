import { useAccount } from '@/components/account/AccountContext';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { ListRow } from '@/components/ListRow';
import type { Entrant } from '@/lib/api';
import { t } from '@/lib/messages';
import { YouTag } from './YouTag';

function ratingText({ rating, provisional, seed }: Entrant): string {
  const key = provisional ? 'tournaments.provisionalRating' : 'tournaments.rating';
  const text = t(key, { rating: Math.round(rating) });
  return seed === null ? text : `${t('tournaments.seed', { seed })} · ${text}`;
}

export function EntrantList({ entrants }: { entrants: Entrant[] }) {
  const { id } = useAccount();
  return (
    <ul>
      {entrants.map((entrant) => {
        const isOwn = entrant.userId === id;
        return (
          <ListRow
            key={entrant.userId}
            leading={<Avatar name={entrant.displayName} size="medium" />}
            title={
              <span className="flex flex-wrap items-center gap-x-2">
                <span className="min-w-0">{entrant.displayName}</span>
                {isOwn && <YouTag />}
              </span>
            }
            meta={<span className="tabular-nums">{ratingText(entrant)}</span>}
            href={isOwn ? undefined : `/players/${entrant.userId}`}
            trailing={!isOwn && <Icon name="chevron" size="small" className="text-ink-2" />}
          />
        );
      })}
    </ul>
  );
}
