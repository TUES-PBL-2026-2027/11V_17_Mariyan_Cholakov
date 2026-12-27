'use client';

import { useEffect } from 'react';
import { configureApi } from '@/lib/api';
import { boot } from '@/lib/boot';
import { sessionStore } from '@/lib/session';
import { followTheme } from '@/lib/theme';

// At module level, not in an effect: a screen's own effects run before its parents' and
// would send the first request without the token.
configureApi({ getToken: sessionStore.getToken, onUnauthorized: sessionStore.clear });

export function AppSetup() {
  useEffect(() => boot.finish(), []);
  useEffect(followTheme, []);
  return null;
}
