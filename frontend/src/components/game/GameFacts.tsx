import type { ReactNode } from 'react';
import { useProfile } from '@/components/account/AccountContext';
import { levelRange } from '@/components/games/game-text';
import { Icon } from '@/components/Icon';
import { listClubs, type ClubSummary, type GameDetails } from '@/lib/api';
import { t } from '@/lib/messages';
import { timeText } from '@/lib/sofia-time';
import { useLoad } from '@/lib/useLoad';

// The address comes from the database, and a link must not be able to run a script.
const WEB_ADDRESS = /^https?:\/\//i;

interface FactProps {
  icon: 'rankings' | 'clock' | 'pin' | 'court';
  aside?: ReactNode;
  children: ReactNode;
}

function Fact({ icon, aside, children }: FactProps) {
  return (
    <li className="flex gap-3 border-b border-line py-[1.125rem]">
      <Icon name={icon} />
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="min-w-0 font-bold wrap-anywhere">{children}</div>
        {aside}
      </div>
    </li>
  );
}

function LevelFact({ game }: { game: GameDetails }) {
  const ntrp = useProfile().profile?.ntrp;
  const isFit = ntrp !== undefined && ntrp >= game.levelMin && ntrp <= game.levelMax;
  const fits = isFit && (
    <span className="flex items-center gap-2 text-[0.8125rem] font-[650] text-green">
      <span aria-hidden="true" className="size-2 rounded-full bg-accent" />
      {t('game.fits')}
    </span>
  );
  return (
    <Fact icon="rankings" aside={fits}>
      {t('game.level', { range: levelRange(game.levelMin, game.levelMax) })}
    </Fact>
  );
}

function ClubFact({ club }: { club: ClubSummary }) {
  const url = club.clickplayUrl;
  return (
    <Fact icon="pin">
      {club.address}
      {url && WEB_ADDRESS.test(url) && (
        <a
          href={url}
          target="_blank"
          rel="noopener"
          className="flex min-h-11 items-center text-secondary font-semibold text-green underline"
        >
          {t('game.book')}
        </a>
      )}
    </Fact>
  );
}

export function GameFacts({ game }: { game: GameDetails }) {
  // Without the clubs only the address is missing, so a failure here is not shown.
  const { result } = useLoad(listClubs);
  const clubs = result && 'value' in result ? result.value : [];
  const club = clubs.find((one) => one.id === game.clubId);
  return (
    <div className="px-4 pt-1.5">
      <ul>
        <LevelFact game={game} />
        <Fact icon="clock">
          {t('game.hours', { from: timeText(game.startsAt), to: timeText(game.endsAt) })}
        </Fact>
        {club && <ClubFact club={club} />}
        <Fact icon="court">{t(game.courtBooked ? 'game.booked' : 'game.notBooked')}</Fact>
      </ul>
      {game.note && (
        <p className="pt-4 whitespace-pre-wrap wrap-anywhere">
          <span className="sr-only">{t('game.note')}: </span>
          {game.note}
        </p>
      )}
    </div>
  );
}
