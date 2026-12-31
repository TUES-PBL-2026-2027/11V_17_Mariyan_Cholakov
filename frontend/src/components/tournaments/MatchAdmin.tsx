import { useState } from 'react';
import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { RadioRow } from '@/components/RadioRow';
import { TextField } from '@/components/TextField';
import {
  ApiError,
  CONFLICT_STATUS,
  confirmTournamentMatch,
  giveWalkover,
  moveTournamentMatch,
  type BracketMatch,
  type BracketPlayer,
} from '@/lib/api';
import { errorText } from '@/lib/error-text';
import { COURT_LABEL_MAX_LENGTH } from '@/lib/limits';
import { t } from '@/lib/messages';
import { dayOf, instantAt, timeText } from '@/lib/sofia-time';
import { useAsk } from '@/lib/useAsk';
import { FormSheet } from './FormSheet';
import type { Loaded } from './TournamentLoader';
import { useSheet } from './useSheet';

interface ActionProps {
  match: BracketMatch;
  tournamentId: number;
  /** Reads the tournament again, after a change and after a refusal. */
  act: (control: string, change: () => Promise<unknown>) => Promise<void>;
}

/** What tells one control from another; a moved match gets a new form, so a new name. */
const CONTROLS = {
  confirm: () => 'confirm',
  walkover: () => 'walkover',
  move: ({ courtLabel, startsAt }: BracketMatch) => `move ${courtLabel} ${startsAt}`,
};

function Confirm({ match, tournamentId, act }: ActionProps) {
  const send = () => act(CONTROLS.confirm(), () => confirmTournamentMatch(tournamentId, match.id));
  const { ask, isPending, refusal } = useAsk({ askId: match.id, send });
  return (
    <>
      {refusal && <ErrorMessage>{refusal}</ErrorMessage>}
      <Button size="large" isPending={isPending} onClick={ask}>
        {t('tournaments.confirm')}
      </Button>
    </>
  );
}

function Walkover({ match, tournamentId, act }: ActionProps) {
  const sheet = useSheet();
  const [chosen, setChosen] = useState<number | null>(null);
  const players = [match.player1, match.player2].filter((one): one is BracketPlayer => !!one);
  const send = () => act(CONTROLS.walkover(), () => giveWalkover(tournamentId, match.id, chosen!));
  return (
    <>
      <Button size="large" variant="secondary" onClick={sheet.open}>
        {t('tournaments.walkoverButton')}
      </Button>
      <FormSheet
        isOpen={sheet.isOpen}
        askId={sheet.askId}
        onClose={sheet.close}
        title={t('tournaments.walkoverTitle')}
        submitLabel={t('tournaments.walkoverSubmit')}
        send={send}
        isReady={chosen !== null}
      >
        <fieldset>
          <legend className="sr-only">{t('tournaments.walkoverTitle')}</legend>
          {players.map((player) => (
            <RadioRow
              key={player.userId}
              name="walkover"
              isChecked={chosen === player.userId}
              onChange={() => setChosen(player.userId)}
            >
              {player.displayName}
            </RadioRow>
          ))}
        </fieldset>
        <p className="text-secondary text-ink-2">{t('tournaments.walkoverText')}</p>
      </FormSheet>
    </>
  );
}

const MINUTES_PER_HOUR = 60;

/** Sofia's day and time as a moment, or nothing while one of them is empty. */
function startOf(day: string, time: string): string {
  // Empty is for the server to name as missing.
  if (!day || !time) return '';
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return instantAt(day, hours * MINUTES_PER_HOUR + minutes).toISOString();
}

function Move({ match, tournamentId, act }: ActionProps) {
  const sheet = useSheet();
  const [court, setCourt] = useState(match.courtLabel);
  const [day, setDay] = useState(() => dayOf(match.startsAt));
  const [time, setTime] = useState(() => timeText(match.startsAt));
  const send = () =>
    act(CONTROLS.move(match), () =>
      moveTournamentMatch(tournamentId, match.id, {
        courtLabel: court,
        startsAt: startOf(day, time),
      }),
    );
  return (
    <>
      <Button size="large" variant="secondary" onClick={sheet.open}>
        {t('tournaments.move')}
      </Button>
      <FormSheet
        isOpen={sheet.isOpen}
        askId={sheet.askId}
        onClose={sheet.close}
        title={t('tournaments.move')}
        submitLabel={t('tournaments.moveSubmit')}
        send={send}
      >
        <TextField
          name="courtLabel"
          label={t('tournaments.court')}
          maxLength={COURT_LABEL_MAX_LENGTH}
          autoComplete="off"
          value={court}
          onChange={(event) => setCourt(event.target.value)}
        />
        <TextField
          type="date"
          name="date"
          label={t('tournaments.date')}
          autoComplete="off"
          value={day}
          onChange={(event) => setDay(event.target.value)}
        />
        <TextField
          type="time"
          name="time"
          label={t('tournaments.time')}
          autoComplete="off"
          value={time}
          onChange={(event) => setTime(event.target.value)}
        />
      </FormSheet>
    </>
  );
}

export interface Refusal {
  control: string;
  text: string;
}

interface AdminProps extends Loaded {
  match: BracketMatch;
  /** The last refusal. Kept by the screen, which outlives the controls. */
  refused: Refusal | null;
  onRefused: (refusal: Refusal | null) => void;
}

/** The controls the server allows just now. */
function offered(match: BracketMatch): string[] {
  return [
    match.canConfirm && CONTROLS.confirm(),
    match.canGiveWalkover && CONTROLS.walkover(),
    match.canMove && CONTROLS.move(match),
  ].filter((control) => control !== false);
}

/** What an admin may do with the match, each only where the server says so. */
export function MatchAdmin({ match, tournament, reload, refused, onRefused }: AdminProps) {
  const act = async (control: string, change: () => Promise<unknown>) => {
    onRefused(null);
    try {
      await change();
    } catch (error) {
      if (error instanceof ApiError && error.status === CONFLICT_STATUS) {
        onRefused({ control, text: errorText(error) });
      }
      // The control shows the refusal itself, for as long as it is there.
      throw error;
    } finally {
      await reload();
    }
  };
  const action = { match, tournamentId: tournament.id, act };
  const controls = offered(match);
  // The read that follows a refusal may take the control away, and its sheet with it.
  const orphaned = refused && !controls.includes(refused.control) ? refused.text : null;
  if (!orphaned && controls.length === 0) return null;
  return (
    <div className="grid gap-3 px-4 pt-6 pb-6">
      {orphaned && <ErrorMessage>{orphaned}</ErrorMessage>}
      {match.canConfirm && <Confirm {...action} />}
      {match.canGiveWalkover && <Walkover {...action} />}
      {match.canMove && <Move key={CONTROLS.move(match)} {...action} />}
    </div>
  );
}
