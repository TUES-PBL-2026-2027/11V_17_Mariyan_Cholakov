import { useRouter } from 'next/navigation';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { ErrorMessage } from '@/components/ErrorMessage';
import { deleteTournament, type TournamentDetails } from '@/lib/api';
import { errorText } from '@/lib/error-text';
import { t } from '@/lib/messages';
import { useSheet } from './useSheet';

export interface DeleteProps {
  tournament: TournamentDetails;
  reload: () => Promise<void>;
  /** Why deleting was refused. Kept by the screen, which outlives the button and either view. */
  refused: string | null;
  onRefused: (text: string | null) => void;
}

/** Deleting, where the server allows it, or why it was refused once it no longer does. */
export function DeleteTournament({ tournament, reload, refused, onRefused }: DeleteProps) {
  const router = useRouter();
  const sheet = useSheet();
  const send = async () => {
    onRefused(null);
    try {
      await deleteTournament(tournament.id);
    } catch (error) {
      onRefused(errorText(error));
      await reload();
      throw error;
    }
    router.replace(`/groups/${tournament.groupId}?tab=tournaments`);
    return 'leaving' as const;
  };
  if (!tournament.canDelete) {
    return refused ? (
      <div className="px-4 pt-6">
        <ErrorMessage>{refused}</ErrorMessage>
      </div>
    ) : null;
  }
  return (
    <div className="px-4 pt-6">
      <Button variant="danger" onClick={sheet.open}>
        {t('tournaments.delete')}
      </Button>
      <ConfirmSheet
        isOpen={sheet.isOpen}
        askId={sheet.askId}
        title={t('tournaments.deleteTitle')}
        confirmLabel={t('tournaments.delete')}
        keepLabel={t('tournaments.keep')}
        send={send}
        onClose={sheet.close}
      >
        <p>{t('tournaments.deleteText')}</p>
      </ConfirmSheet>
    </div>
  );
}
