import { Button } from '@/components/Button';
import { PinnedBar } from '@/components/PinnedBar';
import type { TournamentLink } from '@/lib/api';
import { t } from '@/lib/messages';
import { useTapGuard } from '@/lib/useTapGuard';

interface AfterBarProps {
  /** These appeared while the screen was open, maybe under a finger. */
  hasChanged: boolean;
  /** For a tournament match, whose tournament is what comes next. */
  tournament: TournamentLink | null;
}

export function AfterBar({ hasChanged, tournament }: AfterBarProps) {
  const isGuarded = useTapGuard(hasChanged);
  return (
    <PinnedBar>
      <div className="grid gap-2" inert={isGuarded}>
        {tournament === null ? (
          <>
            <Button href="/games/new" size="large" isPinned>
              {t('match.rematch')}
            </Button>
            <Button href="/games" size="large" variant="secondary" isPinned>
              {t('match.findGame')}
            </Button>
          </>
        ) : (
          <Button href={`/tournaments/${tournament.id}`} size="large" isPinned>
            <span className="line-clamp-2 wrap-anywhere @max-[14em]:line-clamp-none">
              {t('match.toTournament', { name: tournament.name })}
            </span>
          </Button>
        )}
      </div>
    </PinnedBar>
  );
}
