import { useState } from 'react';
import { setCourtBooked, type GameDetails } from '@/lib/api';
import { errorText } from '@/lib/error-text';
import { t } from '@/lib/messages';
import { useSendState } from '@/lib/useSendState';

export interface CourtBookingListeners {
  show: (game: GameDetails) => void;
  reload: () => void;
}

const NOTHING_SAID = { refusal: '', announcement: '' };

/** What the row says, on the screen and to a screen reader. */
export function courtText({ courtBooked }: GameDetails): string {
  return t(courtBooked ? 'game.booked' : 'game.notBooked');
}

/** Says whether the court is booked, one request at a time. */
export function useCourtBooking(id: number, { show, reload }: CourtBookingListeners) {
  const { isSending, isPending, setSending } = useSendState();
  const [said, setSaid] = useState(NOTHING_SAID);

  const mark = async (booked: boolean) => {
    if (isSending.current) return;
    setSending(true);
    setSaid(NOTHING_SAID);
    try {
      const game = await setCourtBooked(id, booked);
      show(game);
      setSaid({ ...NOTHING_SAID, announcement: courtText(game) });
    } catch (error) {
      setSaid({ ...NOTHING_SAID, refusal: errorText(error) });
      // The game may have been cancelled or have started since it was read.
      reload();
    } finally {
      setSending(false);
    }
  };
  return { mark, isPending, ...said };
}
