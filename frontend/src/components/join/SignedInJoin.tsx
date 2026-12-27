import { useEffect, useRef } from 'react';
import { Button } from '@/components/Button';
import { ErrorMessage } from '@/components/ErrorMessage';
import { Sentence } from '@/components/Sentence';
import { t } from '@/lib/messages';
import { useJoinGroup } from './useJoinGroup';

const FINAL_TEXTS = { member: 'join.already', gone: 'join.gone' } as const;

/** Why there is nothing to join, and the way to the player's groups. Takes the button's focus. */
function Settled({ kind }: { kind: keyof typeof FINAL_TEXTS }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.querySelector<HTMLElement>('[data-focus]')?.focus(), []);
  return (
    <div ref={ref} className="grid gap-3">
      <Sentence>{t(FINAL_TEXTS[kind])}</Sentence>
      <Button href="/groups" size="large" isPinned>
        {t('group.toGroups')}
      </Button>
    </div>
  );
}

export function SignedInJoin({ code }: { code: string }) {
  const { join, isPending, refusal } = useJoinGroup(code);
  if (refusal && refusal.kind !== 'error') return <Settled kind={refusal.kind} />;
  return (
    <>
      {refusal && <ErrorMessage>{refusal.text}</ErrorMessage>}
      <Button size="large" isPinned isPending={isPending} onClick={join}>
        {t('join.submit')}
      </Button>
    </>
  );
}
