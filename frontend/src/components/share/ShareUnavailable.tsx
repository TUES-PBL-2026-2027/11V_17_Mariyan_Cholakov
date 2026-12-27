import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Header } from '@/components/Header';
import { errorText } from '@/lib/error-text';
import { t } from '@/lib/messages';

interface ShareUnavailableProps {
  title: string;
  /** The page's own address. */
  href: string;
  error: unknown;
}

/** For a link that could not be read. The retry is a link, so it works without JavaScript. */
export function ShareUnavailable({ title, href, error }: ShareUnavailableProps) {
  return (
    <>
      <Header title={title} />
      <main className="flex flex-col items-center gap-4 px-4 pt-9">
        <ErrorMessage>{errorText(error)}</ErrorMessage>
        <Button variant="secondary" href={href} isFullLoad>
          {t('account.retry')}
        </Button>
      </main>
    </>
  );
}
