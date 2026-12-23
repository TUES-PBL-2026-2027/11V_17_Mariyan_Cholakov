import type { Metadata } from 'next';
import { Avatar } from '@/components/Avatar';
import { Header } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { TabBarView } from '@/components/TabBar';
import { ButtonsDemo } from './ButtonsDemo';
import { HEADER, PAGE_TITLE } from './content';
import { ControlsDemo } from './ControlsDemo';
import { FeedbackDemo } from './FeedbackDemo';
import { HeaderDemo } from './HeaderDemo';
import { RowsDemo } from './RowsDemo';
import { SheetDemo } from './SheetDemo';
import { ThemeDemo } from './ThemeDemo';

export const metadata: Metadata = {
  title: PAGE_TITLE,
  robots: { index: false, follow: false },
};

function HeaderActions() {
  return (
    <>
      <span className="grid size-11 place-items-center">
        <Icon name="bell" />
      </span>
      <Avatar name={HEADER.user} tone="header" label={HEADER.user} />
    </>
  );
}

export default function DesignPage() {
  return (
    <>
      <Header title={PAGE_TITLE} actions={<HeaderActions />} />
      <main className="pb-9">
        <ThemeDemo />
        <RowsDemo />
        <ButtonsDemo />
        <ControlsDemo />
        <SheetDemo />
        <FeedbackDemo />
        <HeaderDemo />
      </main>
      {/* This page has no tab of its own, so it shows the bar as the games screen would. */}
      <TabBarView pathname="/games" badge={{ tab: 'groups', label: HEADER.badge }} />
    </>
  );
}
