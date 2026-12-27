import { useState } from 'react';
import { useProfile } from '@/components/account/AccountContext';
import { LoadError } from '@/components/LoadError';
import { Sheet } from '@/components/Sheet';
import { t } from '@/lib/messages';
import type { Loaded } from '@/lib/useLoad';
import { useClosingChoice } from '@/lib/useClosingChoice';
import { groupClubs, type Clubs } from './club-groups';
import { ClubList } from './ClubList';
import { ClubSearchInput } from './ClubSearchInput';

interface ClubSheetProps {
  isOpen: boolean;
  onClose: () => void;
  loaded: Loaded<Clubs>;
  onRetry: () => void;
  value: number | null;
  onChange: (clubId: number) => void;
}

/*
 * A modal dialog focuses what has this attribute, and otherwise its first field, which here would
 * open the keyboard of a phone. React's autoFocus does not write the attribute.
 */
function takeFocus(element: HTMLElement | null) {
  element?.setAttribute('autofocus', '');
}

type ResultsProps = ClubSheetProps & {
  query: string;
  choice: ReturnType<typeof useClosingChoice>;
};

function Results({ loaded, onRetry, value, onChange, query, choice }: ResultsProps) {
  const ownDistrictId = useProfile().profile?.districtId ?? 0;
  if (!loaded) {
    return (
      <p role="status" className="text-secondary text-ink-2">
        {t('post.loadingClubs')}
      </p>
    );
  }
  if ('error' in loaded) return <LoadError error={loaded.error} onRetry={onRetry} />;
  const search = { query, ownDistrictId, otherName: t('post.otherDistrict') };
  // Only the list closes the sheet, so that Enter on "Try again" above does not.
  return (
    <div {...choice}>
      <ClubList groups={groupClubs(loaded.value, search)} value={value} onChange={onChange} />
    </div>
  );
}

export function ClubSheet(props: ClubSheetProps) {
  const { isOpen, onClose, loaded } = props;
  const [query, setQuery] = useState('');
  const close = () => {
    setQuery('');
    onClose();
  };
  const choice = useClosingChoice(isOpen, close);
  return (
    <Sheet isOpen={isOpen} onClose={close} title={t('post.club')}>
      {loaded && 'value' in loaded && (
        <ClubSearchInput count={loaded.value.clubs.length} value={query} onChange={setQuery} />
      )}
      {/* A set height, so that the sheet does not jump while the list is filtered. */}
      <div
        ref={takeFocus}
        tabIndex={-1}
        className="-mx-4 h-[52dvh] overflow-y-auto overscroll-contain px-4 outline-hidden"
      >
        <Results {...props} query={query} choice={choice} />
      </div>
    </Sheet>
  );
}
