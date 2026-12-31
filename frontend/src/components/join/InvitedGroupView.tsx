import { Fact } from '@/components/Fact';
import { playersText } from '@/components/groups/group-text';
import { Header } from '@/components/Header';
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
          <Fact icon="groups">
            <span className="tabular-nums">{playersText(group.memberCount)}</span>
          </Fact>
        </ul>
      </main>
      <JoinBar code={code} />
    </>
  );
}
