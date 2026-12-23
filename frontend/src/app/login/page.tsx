import type { Metadata } from 'next';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { LoginForm } from '@/components/auth/LoginForm';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('auth.login.title') };

export default function LoginPage() {
  return (
    <AuthScreen title={t('auth.login.title')}>
      <LoginForm />
    </AuthScreen>
  );
}
