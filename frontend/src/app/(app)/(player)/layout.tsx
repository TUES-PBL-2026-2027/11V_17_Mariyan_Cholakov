import { RequireProfile } from '@/components/account/RequireProfile';
import { UnreadProvider } from '@/components/notifications/UnreadProvider';

export default function PlayerLayout({ children }: LayoutProps<'/'>) {
  return (
    <RequireProfile>
      <UnreadProvider>{children}</UnreadProvider>
    </RequireProfile>
  );
}
