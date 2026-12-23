/** The few members of Google Identity Services that are used. */
export interface GoogleIdentity {
  initialize(options: {
    client_id: string;
    callback: (response: { credential: string }) => void;
  }): void;
  renderButton(
    parent: HTMLElement,
    options: {
      theme: 'outline';
      size: 'large';
      text: 'continue_with';
      logo_alignment: 'center';
      width: number;
      locale: 'en';
    },
  ): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

const MAX_BUTTON_WIDTH = 400;

const initialized = new WeakSet<GoogleIdentity>();
// Google takes one callback for the whole visit, so it passes on to the screen now shown.
let currentHandler: (idToken: string) => void = () => {};

interface ButtonSetup {
  clientId: string;
  onIdToken: (idToken: string) => void;
}

function initializeOnce(identity: GoogleIdentity, clientId: string) {
  if (initialized.has(identity)) return;
  identity.initialize({
    client_id: clientId,
    callback: ({ credential }) => currentHandler(credential),
  });
  initialized.add(identity);
}

export function showGoogleButton(parent: HTMLElement, { clientId, onIdToken }: ButtonSetup) {
  const identity = window.google?.accounts.id;
  if (!identity) return;
  currentHandler = onIdToken;
  initializeOnce(identity, clientId);
  parent.replaceChildren();
  identity.renderButton(parent, {
    theme: 'outline',
    size: 'large',
    text: 'continue_with',
    logo_alignment: 'center',
    width: Math.min(parent.offsetWidth, MAX_BUTTON_WIDTH),
    locale: 'en',
  });
}
