import { useEffect, useRef } from 'react';
import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Fact } from '@/components/Fact';
import type { GameDetails } from '@/lib/api';
import { t } from '@/lib/messages';
import { courtText, useCourtBooking, type CourtBookingListeners } from './useCourtBooking';

export interface CourtFactProps extends CourtBookingListeners {
  game: GameDetails;
  /** Only the author of a game that is still to come may say so. */
  canBook: boolean;
}

type BookingButtonProps = { isBooked: boolean; isPending: boolean; onPress: () => void };

// What is read out goes on after the visible words, so that it makes sense away from the row.
function BookingButton({ isBooked, isPending, onPress }: BookingButtonProps) {
  return (
    <Button variant="text" isPending={isPending} onClick={onPress}>
      {t(isBooked ? 'game.markNotBooked' : 'game.markBooked')}
      <span className="sr-only">
        {t(isBooked ? 'game.markNotBookedMore' : 'game.markBookedMore')}
      </span>
    </Button>
  );
}

/** The refusal takes the focus when the button that had it is gone. */
function useRefusalFocus(canBook: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!canBook && document.activeElement === document.body) ref.current?.focus();
  }, [canBook]);
  return ref;
}

export function CourtFact({ game, canBook, show, reload }: CourtFactProps) {
  const { mark, isPending, refusal, announcement } = useCourtBooking(game.id, { show, reload });
  const refusalRef = useRefusalFocus(canBook);
  const isBooked = game.courtBooked;
  const button = canBook && (
    // Pulled out by its padding, so that the words end where the rows do.
    <div className="-mr-4">
      <BookingButton isBooked={isBooked} isPending={isPending} onPress={() => mark(!isBooked)} />
    </div>
  );
  return (
    <Fact icon="court" aside={button}>
      {courtText(game)}
      {refusal && (
        <div ref={refusalRef} tabIndex={-1} className="mt-1 outline-hidden">
          <ErrorMessage>{refusal}</ErrorMessage>
        </div>
      )}
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </Fact>
  );
}
