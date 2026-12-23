'use client';

import Script from 'next/script';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorMessage } from '@/components/ErrorMessage';
import { loginWithGoogle } from '@/lib/api';
import { statusErrorText } from '@/lib/error-text';
import { t } from '@/lib/messages';
import { sessionStore } from '@/lib/session';
import { showGoogleButton } from './google-identity';

// Without `hl` the button follows the browser's language, whatever `locale` says.
const SCRIPT_URL = 'https://accounts.google.com/gsi/client?hl=en';

// A 409 has two causes, so the server's own sentence is shown for it.
const ERROR_TEXTS = {
  401: 'errors.googleRejected',
  503: 'errors.googleUnavailable',
} as const;

function useGoogleSignIn() {
  const [error, setError] = useState<string | null>(null);

  const signIn = useCallback(async (idToken: string) => {
    setError(null);
    try {
      const { token } = await loginWithGoogle(idToken);
      sessionStore.setToken(token);
    } catch (cause) {
      setError(statusErrorText(cause, ERROR_TEXTS));
    }
  }, []);

  return { error, signIn };
}

function GoogleButton({ clientId }: { clientId: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { error, signIn } = useGoogleSignIn();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    showGoogleButton(container, { clientId, onIdToken: (token) => void signIn(token) });
  }, [clientId, signIn]);

  return (
    <>
      <div ref={containerRef} className="flex min-h-11 w-full justify-center" />
      {error && (
        <div className="mt-2">
          <ErrorMessage>{error}</ErrorMessage>
        </div>
      )}
      <p className="my-3.5 flex items-center gap-3 text-secondary text-ink-2 before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        {t('auth.or')}
      </p>
    </>
  );
}

// Nothing shows until the script is there, so a blocked script leaves no empty space behind.
function LoadedGoogleButton({ clientId }: { clientId: string }) {
  const [isReady, setReady] = useState(false);
  const check = () => setReady(Boolean(window.google));
  return (
    <>
      {/* onReady misses a screen that mounts while the script is still loading; onLoad does not. */}
      <Script src={SCRIPT_URL} onReady={check} onLoad={check} />
      {isReady && <GoogleButton clientId={clientId} />}
    </>
  );
}

export function GoogleSection() {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  return clientId ? <LoadedGoogleButton clientId={clientId} /> : null;
}
