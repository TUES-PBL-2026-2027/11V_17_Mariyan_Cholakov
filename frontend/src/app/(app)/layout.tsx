import { AuthGuard } from '@/components/account/AuthGuard';

export default function AppLayout({ children }: LayoutProps<'/'>) {
  return <AuthGuard>{children}</AuthGuard>;
}
