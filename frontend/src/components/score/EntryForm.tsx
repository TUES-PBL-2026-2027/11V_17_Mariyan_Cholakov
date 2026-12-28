import { Button } from '@/components/Button';
import { PinnedBar } from '@/components/PinnedBar';
import { SubmitBar } from '@/components/SubmitBar';
import type { GameDetails } from '@/lib/api';
import { t } from '@/lib/messages';
import { SCORE_ERROR_ID } from './check';
import { EntryBoard } from './EntryBoard';
import { EntryControls } from './EntryControls';
import { PartnerPicker } from './PartnerPicker';
import type { Team } from './names';
import { useScoreFocus } from './useScoreFocus';
import { useScoreForm, type ScoreForm } from './useScoreForm';
import { useTeams } from './useTeams';

/** Another player was faster: the way to their score takes the place of sending this one. */
function TakenBar({ matchId }: { matchId: number }) {
  return (
    <PinnedBar>
      <p role="alert" className="text-center font-semibold">
        {t('score.taken')}
      </p>
      <Button size="large" isPinned isReplace href={`/matches/${matchId}`}>
        {t('score.seeTheirs')}
      </Button>
    </PinnedBar>
  );
}

function SendBar({ form, opponent }: { form: ScoreForm; opponent: Team }) {
  if (form.takenBy !== null) return <TakenBar matchId={form.takenBy} />;
  const label = opponent.isPair ? t('score.sendPair') : t('score.send', { name: opponent.name });
  // A long name is cut short, or the bar would cover the keys on a small screen.
  const short = (
    <span className="line-clamp-2 wrap-anywhere @max-[14em]:line-clamp-none">{label}</span>
  );
  return (
    <SubmitBar
      label={short}
      isPending={form.isPending}
      error={form.failure?.message}
      errorId={SCORE_ERROR_ID}
    />
  );
}

export function EntryForm({ game }: { game: GameDetails }) {
  const form = useScoreForm(game);
  const { others, teams, avatars } = useTeams(game, form.draft.partnerId);
  useScoreFocus(form);
  return (
    <form onSubmit={form.submit} noValidate className="flex flex-1 flex-col">
      <div className="pb-6">
        {game.format === 'DOUBLES' && (
          <PartnerPicker
            others={others}
            partnerId={form.draft.partnerId}
            onChange={(partnerId) => form.edit((old) => ({ ...old, partnerId }))}
          />
        )}
        <EntryBoard form={form} names={[teams[0].name, teams[1].name]} avatars={avatars} />
        <EntryControls form={form} teams={teams} />
      </div>
      <SendBar form={form} opponent={teams[1]} />
    </form>
  );
}
