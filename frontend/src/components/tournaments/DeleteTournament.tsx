import { useRouter } from 'next/navigation';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { deleteTournament, type TournamentDetails } from '@/lib/api';
import { t } from '@/lib/messages';
import { useSheet } from './useSheet';

export function DeleteTournament({ tournament }: { tournament: TournamentDetails }) {
  const router = useRouter();
  const sheet = useSheet();
  const send = async () => {
    await deleteTournament(tournament.id);
    router.replace(`/groups/${tournament.groupId}?tab=tournaments`);
    return 'leaving' as const;
  };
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
