import { AGE_CHOICES } from '@/lib/ranking-filters';
import { t } from '@/lib/messages';
import { RankingBoard } from './RankingBoard';
import { ScopeFilter } from './ScopeFilter';

interface CityRankingProps {
  age: number | null;
  onChoose: (age: number | null) => void;
}

const ageText = (age: number | null) =>
  age === null ? t('ranking.allAges') : t('ranking.fromAge', { age });

/** The whole city, or those in it from an age up. */
export function CityRanking({ age, onChoose }: CityRankingProps) {
  const scope = age === null ? 'city' : 'age';
  return (
    <>
      <ScopeFilter<number | null>
        title={t('ranking.age')}
        heading={ageText(age)}
        isOn={age !== null}
        choices={[null, ...AGE_CHOICES].map((value) => ({ value, label: ageText(value) }))}
        value={age}
        onChange={onChoose}
      />
      {/* A new key drops the old list, so two leaderboards are never mixed. */}
      <RankingBoard
        key={`${scope}-${age}`}
        scope={scope}
        rankingKey={age ?? undefined}
        // Who is old enough is for the backend alone to say.
        isMember={age === null}
        isPinned
        onMissing={() => onChoose(null)}
      />
    </>
  );
}
