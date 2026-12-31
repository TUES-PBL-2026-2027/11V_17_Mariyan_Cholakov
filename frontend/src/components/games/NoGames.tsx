import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { filterQuery, type FeedFilters } from '@/lib/feed-filters';
import { t } from '@/lib/messages';

export function NoGames({ filters, onClear }: { filters: FeedFilters; onClear: () => void }) {
  if (filterQuery(filters)) {
    return (
      <EmptyState
        title={t('games.noMatchTitle')}
        action={
          <Button variant="secondary" onClick={onClear}>
            {t('games.clear')}
          </Button>
        }
      />
    );
  }
  return (
    <EmptyState
      title={t('games.emptyTitle')}
      action={<Button href="/games/new">{t('games.post')}</Button>}
    />
  );
}
