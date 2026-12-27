import { TabBar } from '@/components/TabBar';

export default function TabsLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      {children}
      <TabBar />
    </>
  );
}
