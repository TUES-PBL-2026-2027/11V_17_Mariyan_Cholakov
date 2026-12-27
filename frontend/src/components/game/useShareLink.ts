import { useRef, useState } from 'react';

/** `manual` is for a device that can neither share nor copy, where the link is shown instead. */
export type ShareOutcome = 'idle' | 'copied' | 'manual';

interface SharedLink {
  text: string;
  url: string;
}

const isClosedByPlayer = (error: unknown) =>
  error instanceof DOMException && error.name === 'AbortError';

async function copyLink(url: string): Promise<ShareOutcome> {
  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    // Missing on plain http, or refused: the player is told by being shown the link.
    return 'manual';
  }
}

// Nothing may be awaited before `share`, or the browser no longer counts it as the player's tap.
async function shareOrCopy(link: SharedLink): Promise<ShareOutcome> {
  if (!navigator.share) return copyLink(link.url);
  try {
    await navigator.share(link);
    return 'idle';
  } catch (error) {
    // Any other failure still leaves the player wanting the link, so it is copied instead.
    return isClosedByPlayer(error) ? 'idle' : copyLink(link.url);
  }
}

/** Hands a link to the phone's share sheet, or gets it to the player another way. */
export function useShareLink() {
  const [shared, setShared] = useState<{ outcome: ShareOutcome; url: string }>({
    outcome: 'idle',
    url: '',
  });
  // A second tap while the sheet is open would fail, and copy behind the sheet's back.
  const isBusy = useRef(false);
  const share = async (link: SharedLink) => {
    if (isBusy.current) return;
    isBusy.current = true;
    // Emptied first, so that the same answer is read out again.
    setShared({ outcome: 'idle', url: link.url });
    const outcome = await shareOrCopy(link);
    setShared({ outcome, url: link.url });
    isBusy.current = false;
  };
  return { ...shared, share };
}
