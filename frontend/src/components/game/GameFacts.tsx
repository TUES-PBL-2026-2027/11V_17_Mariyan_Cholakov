import { useProfile } from '@/components/account/AccountContext';
import { hoursText } from '@/components/games/game-text';
import { LevelWords } from '@/components/games/LevelWords';
import { Fact } from '@/components/Fact';
import { listClubs, type ClubSummary, type GameDetails } from '@/lib/api';
import { t } from '@/lib/messages';
import { useLoad } from '@/lib/useLoad';
import { CourtFact, type CourtFactProps } from './CourtFact';

// The address comes from the database, and a link must not be able to run a script.
const WEB_ADDRESS = /^https?:\/\//i;

function LevelFact({ game }: { game: GameDetails }) {
  const ntrp = useProfile().profile?.ntrp;
  const isFit = ntrp !== undefined && ntrp >= game.levelMin && ntrp <= game.levelMax;
  const fits = isFit && (
    <span className="text-[0.8125rem] font-[650] text-green">{t('game.fits')}</span>
  );
  return (
    <Fact icon="rankings" aside={fits}>
      <LevelWords min={game.levelMin} max={game.levelMax} />
    </Fact>
  );
}

/** The booking page where the club has one, otherwise its own site. */
function bookingLink({ clickplayUrl, websiteUrl }: ClubSummary) {
  const url = clickplayUrl || websiteUrl;
  if (!url || !WEB_ADDRESS.test(url)) return null;
  return { url, label: clickplayUrl ? ('game.book' as const) : ('game.website' as const) };
}

function ClubFact({ club }: { club: ClubSummary }) {
  const link = bookingLink(club);
  return (
    <Fact icon="pin">
      <span className="block">{club.address}</span>
      {link && (
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center text-secondary font-semibold text-green underline underline-offset-2 transition-colors hover:text-green/80"
        >
          {t(link.label)}
        </a>
      )}
    </Fact>
  );
}

export function GameFacts(props: CourtFactProps) {
  const { game } = props;
  // Without the clubs only the address is missing, so a failure here is not shown.
  const { result } = useLoad(listClubs);
  const clubs = result && 'value' in result ? result.value : [];
  const club = clubs.find((one) => one.id === game.clubId);
  return (
    <div className="px-4 pt-1.5">
      <ul>
        <LevelFact game={game} />
        <Fact icon="clock">
          <span className="tabular-nums">{hoursText(game.startsAt, game.endsAt)}</span>
        </Fact>
        {club && <ClubFact club={club} />}
        <CourtFact {...props} />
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
