import { useRef, useState } from 'react';

/** `shared` went through the phone's share sheet. `manual` is for a device that can neither share nor copy, where the link is shown instead. */
export type ShareOutcome = 'idle' | 'shared' | 'copied' | 'manual';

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
    return 'shared';
  } catch (error) {
    // Any other failure still leaves the player wanting the link, so it is copied instead.
    return isClosedByPlayer(error) ? 'idle' : copyLink(link.url);
  }
}

/** Hands a link to the phone's share sheet or clipboard, or gets it to the player another way. */
export function useShareLink() {
  const [shared, setShared] = useState<{ outcome: ShareOutcome; url: string }>({
    outcome: 'idle',
    url: '',
  });
  // A second tap while the sheet is open would fail, and copy behind the sheet's back.
  const isBusy = useRef(false);
  const deliver = async (url: string, send: () => Promise<ShareOutcome>) => {
    if (isBusy.current) return;
    isBusy.current = true;
    // Emptied first, so that the same answer is read out again.
    setShared({ outcome: 'idle', url });
    const outcome = await send();
    setShared({ outcome, url });
    isBusy.current = false;
    return outcome;
  };
  const share = (link: SharedLink) => deliver(link.url, () => shareOrCopy(link));
  const copy = (url: string) => deliver(url, () => copyLink(url));
  return { ...shared, share, copy };
}
