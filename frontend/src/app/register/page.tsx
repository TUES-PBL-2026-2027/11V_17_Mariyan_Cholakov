import type { Metadata } from 'next';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { t } from '@/lib/messages';

export const metadata: Metadata = { title: t('auth.register.title') };

export default function RegisterPage() {
  return (
    <AuthScreen title={t('auth.register.title')}>
      <RegisterForm />
    </AuthScreen>
  );
}
