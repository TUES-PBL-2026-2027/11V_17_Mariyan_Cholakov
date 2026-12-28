'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useAccount, useProfile } from '@/components/account/AccountContext';
import { Avatar } from '@/components/Avatar';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { Header } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { LoadError } from '@/components/LoadError';
import { RatingChart } from '@/components/rating/RatingChart';
import type { PlayerPage } from '@/lib/api';
import { t } from '@/lib/messages';
import type { Loaded } from '@/lib/useLoad';
import { FormStrip } from './FormStrip';
import { MyGamesLink } from './MyGamesLink';
import { RatingSummary } from './RatingSummary';
import { RecentMatches } from './RecentMatches';
import { Reliability } from './Reliability';
import { useProfilePage } from './useProfilePage';

function SettingsLink() {
  return (
    <Link
      href="/settings"
      aria-label={t('me.settings')}
      className="grid size-11 place-items-center rounded-full"
    >
      <Icon name="settings" />
    </Link>
  );
}

const valueOf = <T,>(result: Loaded<T>): T | null =>
  result && 'value' in result ? result.value : null;

/** The district, and where the player stands once that is known. */
function subLine(district: string | undefined, player: PlayerPage | null, rank: number | null) {
  const position = player && !player.provisional ? rank : null;
  const ranked = position === null ? null : t('me.rank', { position });
  const standing = player?.provisional ? t('me.provisional') : ranked;
  if (!district || !standing) return district ?? standing;
  return t('me.sub', { district, standing });
}

interface SectionProps<T> {
  load: { result: Loaded<T>; retry: () => void };
  loading: string;
  children: (value: T) => ReactNode;
}

/** One request's share of the screen: waited for, failed with a retry, or shown. */
function Section<T>({ load: { result, retry }, loading, children }: SectionProps<T>) {
  if (!result) return <FactsSkeleton label={loading} />;
  if ('value' in result) return children(result.value);
  return (
    <div className="pt-9">
      <LoadError error={result.error} onRetry={retry} />
    </div>
  );
}

type Page = ReturnType<typeof useProfilePage>;

interface PartProps extends Page {
  playerId: number;
}

function ProfileHeader({ playerId, player, rank, matches }: PartProps) {
  const { displayName } = useAccount();
  const { profile } = useProfile();
  const loaded = valueOf(player.result);
  const recent = valueOf(matches.result);
  const hasNumbers = loaded !== null || Boolean(recent?.length);
  return (
    <Header
      title={displayName}
      sub={subLine(profile?.districtName, loaded, rank)}
      portrait={<Avatar name={displayName} size="large" tone="header" />}
      actions={<SettingsLink />}
    >
      {hasNumbers && (
        <div className="pb-5">
          {loaded && <RatingSummary player={loaded} rank={rank} />}
          {recent && <FormStrip matches={recent} playerId={playerId} />}
        </div>
      )}
    </Header>
  );
}

function ProfileSections({ playerId, player, matches, history }: PartProps) {
  const loaded = valueOf(player.result);
  return (
    <main className="pb-6">
      {/* The rating above and the reliability below come from one request, with one retry. */}
      {!loaded && (
        <Section load={player} loading={t('me.loading')}>
          {() => null}
        </Section>
      )}
      <Section load={history} loading={t('me.loadingHistory')}>
        {(value) => <RatingChart history={value} />}
      </Section>
      {loaded && <Reliability player={loaded} />}
      <MyGamesLink />
      <Section load={matches} loading={t('me.loadingMatches')}>
        {(value) => (
          <RecentMatches matches={value} playerId={playerId} history={valueOf(history.result)} />
        )}
      </Section>
    </main>
  );
}

export function MeScreen() {
  const { id } = useAccount();
  const page = useProfilePage(id);
  return (
    <>
      <ProfileHeader playerId={id} {...page} />
      <ProfileSections playerId={id} {...page} />
    </>
  );
}
