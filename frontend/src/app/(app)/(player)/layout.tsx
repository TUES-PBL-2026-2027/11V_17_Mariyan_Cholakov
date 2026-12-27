import { RequireProfile } from '@/components/account/RequireProfile';

export default function PlayerLayout({ children }: LayoutProps<'/'>) {
  return <RequireProfile>{children}</RequireProfile>;
}
