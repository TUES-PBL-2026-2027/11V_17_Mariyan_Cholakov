import { Fact } from '@/components/Fact';
import { playersText } from '@/components/groups/group-text';
import { Header } from '@/components/Header';
import { Hint } from '@/components/Hint';
import type { PublicGroup } from '@/lib/api';
import { t } from '@/lib/messages';
import { JoinBar } from './JoinBar';

/** A group as anyone with its invite link sees it. */
export function InvitedGroupView({ code, group }: { code: string; group: PublicGroup }) {
  return (
    <>
      <Header eyebrow={t('join.eyebrow')} title={group.name} />
      <main className="pb-9">
        <ul className="px-4 pt-1.5">
          <Fact icon="groups">{playersText(group.memberCount)}</Fact>
        </ul>
        <div className="px-4 pt-4">
          <Hint>{t('join.hint')}</Hint>
        </div>
      </main>
      <JoinBar code={code} />
    </>
  );
}
