import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Header } from '@/components/Header';
import { errorText } from '@/lib/error-text';
import { t } from '@/lib/messages';

/** For a game that could not be read. The retry is a link, so it works without JavaScript. */
export function ShareUnavailable({ code, error }: { code: string; error: unknown }) {
  return (
    <>
      <Header title={t('game.tab')} />
      <main className="flex flex-col items-center gap-4 px-4 pt-9">
        <ErrorMessage>{errorText(error)}</ErrorMessage>
        <Button variant="secondary" href={`/g/${code}`} isFullLoad>
          {t('account.retry')}
        </Button>
      </main>
    </>
  );
}
