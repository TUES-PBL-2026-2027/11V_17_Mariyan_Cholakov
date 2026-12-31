'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { TextField } from '@/components/TextField';
import { login, register, type RegisterRequest } from '@/lib/api';
import { NAME_MAX_LENGTH } from '@/lib/limits';
import { t } from '@/lib/messages';
import { newAccount } from '@/lib/new-account';
import { withNext } from '@/lib/next-path';
import { sessionStore } from '@/lib/session';
import { GoogleSection } from './GoogleSection';
import { SwitchLine } from './SwitchLine';
import { useAuthForm } from './useAuthForm';

const FIELDS = ['displayName', 'email', 'password'] as const;
// The backend's limit, as for the name. A password has none here, so it is never cut silently.
const EMAIL_MAX_LENGTH = 254;

function useRegistration(loginHref: string) {
  const router = useRouter();

  return async (values: RegisterRequest) => {
    await register(values);
    try {
      const { token } = await login({ email: values.email, password: values.password });
      sessionStore.setToken(token);
    } catch {
      // The account exists now, so sending this form again would only say the email is taken.
      newAccount.remember(values.email);
      router.replace(loginHref);
    }
  };
}

function Fields({ errors }: { errors: Partial<Record<string, string>> }) {
  return (
    <>
      <TextField
        label={t('auth.name')}
        name="displayName"
        autoComplete="name"
        enterKeyHint="next"
        maxLength={NAME_MAX_LENGTH}
        error={errors.displayName}
      />
      <TextField
        label={t('auth.email')}
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        spellCheck={false}
        autoCapitalize="none"
        enterKeyHint="next"
        maxLength={EMAIL_MAX_LENGTH}
        error={errors.email}
      />
      <TextField
        label={t('auth.password')}
        name="password"
        type="password"
        autoComplete="new-password"
        enterKeyHint="go"
        hint={t('auth.passwordHint')}
        error={errors.password}
      />
    </>
  );
}

export function RegisterForm() {
  const next = useSearchParams().get('next');
  const loginHref = withNext('/login', next);
  const { formRef, onSubmit, isPending, fieldErrors, formError } = useAuthForm({
    fields: FIELDS,
    send: useRegistration(loginHref),
    errorTexts: { 409: 'errors.emailTaken' },
  });
  return (
    <>
      <GoogleSection />
      <form ref={formRef} onSubmit={onSubmit} noValidate className="grid gap-4">
        <Fields errors={fieldErrors} />
        {formError && <ErrorMessage>{formError}</ErrorMessage>}
        <Button type="submit" size="large" isPending={isPending}>
          {t('auth.register.submit')}
        </Button>
      </form>
      <SwitchLine
        text={t('auth.register.switch')}
        linkText={t('auth.register.switchLink')}
        href={loginHref}
      />
    </>
  );
}
