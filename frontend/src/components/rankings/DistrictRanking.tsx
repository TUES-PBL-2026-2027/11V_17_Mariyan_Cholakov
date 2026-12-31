import { useProfile } from '@/components/account/AccountContext';
import { FactsSkeleton } from '@/components/FactsSkeleton';
import { LoadError } from '@/components/LoadError';
import { listDistricts, type DistrictSummary, type Profile } from '@/lib/api';
import { t } from '@/lib/messages';
import { sortByName } from '@/lib/sort-by-name';
import { useLoad } from '@/lib/useLoad';
import { RankingBoard } from './RankingBoard';
import { ScopeFilter } from './ScopeFilter';

interface DistrictRankingProps {
  /** Null for the player's own district. */
  chosenId: number | null;
  onChoose: (districtId: number | null) => void;
}

interface DistrictFilterProps {
  profile: Profile;
  districtId: number;
  onChoose: (districtId: number) => void;
}

/** The player's own district is known from the profile, the others once the list has arrived. */
function DistrictFilter({ profile, districtId, onChoose }: DistrictFilterProps) {
  const { result, retry } = useLoad(listDistricts);
  const own: DistrictSummary = { id: profile.districtId, name: profile.districtName };
  const districts = result && 'value' in result ? sortByName(result.value) : [own];
  const chosen = [own, ...districts].find((district) => district.id === districtId);
  return (
    <ScopeFilter<number>
      title={t('ranking.district')}
      heading={chosen?.name ?? t('ranking.district')}
      choices={districts.map(({ id, name }) => ({ value: id, label: name }))}
      value={districtId}
      onChange={onChoose}
    >
      {!result && <FactsSkeleton label={t('district.loading')} />}
      {result && 'error' in result && <LoadError error={result.error} onRetry={retry} />}
    </ScopeFilter>
  );
}

export function DistrictRanking({ chosenId, onChoose }: DistrictRankingProps) {
  const { profile } = useProfile();
  // Only a player with a profile gets this far.
  if (!profile) return null;
  const districtId = chosenId ?? profile.districtId;
  return (
    <>
      <DistrictFilter profile={profile} districtId={districtId} onChoose={onChoose} />
      <RankingBoard
        key={`district-${districtId}`}
        scope="district"
        rankingKey={districtId}
        isMember={districtId === profile.districtId}
        isPinned
        onMissing={() => onChoose(null)}
      />
    </>
  );
}
