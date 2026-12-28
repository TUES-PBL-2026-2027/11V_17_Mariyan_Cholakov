import { useState } from 'react';

export function useSheet() {
  const [state, setState] = useState({ isOpen: false, askId: 0 });
  return {
    ...state,
    open: () => setState((old) => ({ isOpen: true, askId: old.askId + 1 })),
    close: () => setState((old) => ({ ...old, isOpen: false })),
  };
}
