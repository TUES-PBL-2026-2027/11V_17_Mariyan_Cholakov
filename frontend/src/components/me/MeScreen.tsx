'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useAccount, useProfile } from '@/components/account/AccountContext';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { Header } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { LoadError } from '@/components/LoadError';
import { RatingChart } from '@/components/rating/RatingChart';
import type { PlayerPage } from '@/lib/api';
import { initials } from '@/lib/initials';
import { t } from '@/lib/messages';
import { valueOf, type Loaded } from '@/lib/useLoad';
import { FormStrip } from './FormStrip';
import { MyGamesLink } from './MyGamesLink';
import { RatingSummary } from './RatingSummary';
import { RecentMatches } from './RecentMatches';
import { ShareProfileCard } from './ShareProfileCard';
import { UnagreedLine } from './UnagreedLine';
import { useProfilePage } from './useProfilePage';

function SettingsLink() {
  return (
    <Link
      href="/settings"
      aria-label={t('me.settings')}
      className="grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-fill active:bg-fill"
    >
      <Icon name="settings" />
    </Link>
  );
}

function ProfilePortrait({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-13 shrink-0 place-items-center rounded-full bg-card text-[1rem] font-bold tracking-[-0.01em] text-ink shadow-card ring-1 ring-card-ring ring-inset"
    >
      {initials(name)}
    </span>
  );
}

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

function ProfileHeader({ player, rank }: PartProps) {
  const { displayName } = useAccount();
  const { profile } = useProfile();
  const loaded = valueOf(player.result);
  return (
    <Header
      title={displayName}
      sub={subLine(profile?.districtName, loaded, rank)}
      portrait={<ProfilePortrait name={displayName} />}
      actions={
        <div className="flex items-center gap-0.5">
          {loaded && <ShareProfileCard player={loaded} displayName={displayName} rank={rank} />}
          <SettingsLink />
        </div>
      }
    />
  );
}

function HeroStats({ playerId, player, rank, matches }: PartProps) {
  const loaded = valueOf(player.result);
  const recent = valueOf(matches.result);
  const hasForm = Boolean(recent?.length);
  if (!loaded && !hasForm) return null;
  return (
    <section className="px-4 pt-3 pb-2">
      <div className="fluted-clay on-fluted relative overflow-hidden rounded-[20px] p-5 text-ink shadow-card ring-1 ring-white/15 ring-inset">
        <div aria-hidden="true" className="court-grain pointer-events-none absolute inset-0" />
        <div className="relative z-10">
          {loaded && <RatingSummary player={loaded} rank={rank} />}
          {recent && hasForm && (
            <div className={loaded ? 'mt-4 border-t border-white/12 pt-3.5' : undefined}>
              <FormStrip matches={recent} playerId={playerId} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function ProfileSections(props: PartProps) {
  const { playerId, player, matches, history } = props;
  const loaded = valueOf(player.result);
  return (
    <main className="pb-6">
      <HeroStats {...props} />
      {/* The rating above and the unagreed matches below come from one request, with one retry. */}
      {!loaded && (
        <Section load={player} loading={t('me.loading')}>
          {() => null}
        </Section>
      )}
      {loaded && <UnagreedLine count={loaded.unagreedMatches} className="px-4 pt-3" />}
      <Section load={history} loading={t('me.loadingHistory')}>
        {(value) => <RatingChart history={value} />}
      </Section>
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
