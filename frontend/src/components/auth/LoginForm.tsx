'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { TextField } from '@/components/TextField';
import { login } from '@/lib/api';
import { t } from '@/lib/messages';
import { newAccount } from '@/lib/new-account';
import { withNext } from '@/lib/next-path';
import { sessionStore } from '@/lib/session';
import { GoogleSection } from './GoogleSection';
import { SwitchLine } from './SwitchLine';
import { useAuthForm } from './useAuthForm';

const FIELDS = ['email', 'password'] as const;

async function signIn(values: Record<(typeof FIELDS)[number], string>) {
  const { token } = await login(values);
  sessionStore.setToken(token);
}

function EmailForm({ email }: { email: string }) {
  const { formRef, onSubmit, isPending, fieldErrors, formError } = useAuthForm({
    fields: FIELDS,
    send: signIn,
    errorTexts: { 401: 'errors.credentials', 429: 'errors.tooManyLogins' },
  });
  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="grid gap-4">
      <TextField
        label={t('auth.email')}
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        spellCheck={false}
        autoCapitalize="none"
        enterKeyHint="next"
        defaultValue={email}
        error={fieldErrors.email}
      />
      <TextField
        label={t('auth.password')}
        name="password"
        type="password"
        autoComplete="current-password"
        enterKeyHint="go"
        error={fieldErrors.password}
      />
      {formError && <ErrorMessage>{formError}</ErrorMessage>}
      <Button type="submit" size="large" isPending={isPending}>
        {t('auth.login.submit')}
      </Button>
    </form>
  );
}

export function LoginForm() {
  const next = useSearchParams().get('next');
  const [readyEmail] = useState(newAccount.email);
  useEffect(() => newAccount.forget, []);
  return (
    <>
      {readyEmail !== null && (
        <p role="status" className="mb-4 text-secondary font-semibold">
          {t('auth.login.ready')}
        </p>
      )}
      <GoogleSection />
      <EmailForm email={readyEmail ?? ''} />
      <SwitchLine
        text={t('auth.login.switch')}
        linkText={t('auth.login.switchLink')}
        href={withNext('/register', next)}
      />
    </>
  );
}
