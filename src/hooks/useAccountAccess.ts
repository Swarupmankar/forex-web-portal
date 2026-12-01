"use client";
import { useMemo } from 'react';
import { accountRestriction, type AccountAccess } from '@/lib/accountPermissions';
import { DEMO_FEATURES } from '@/lib/demoFeatures';
import { demoAccess, demoAccount } from '@/mocks/terminal';
import { useDemoSession } from '@/store/useDemoSession';
import { usePracticeStore } from '@/store/usePracticeStore';

/**
 * Permissions of the current login (plan §2.2). Today only demo sessions supply them; once the
 * backend sends `permissions` on the web-session redeem and GET /users/trading/account, read them
 * here as well. Undefined means "no per-login limits": only the server-wide TRADING_MODE applies.
 */
export function useAccountAccess(): AccountAccess | undefined {
  const loaded = usePracticeStore(s => DEMO_FEATURES && s.demoLoaded);
  const login = useDemoSession(s => s.accountId);
  const sessionType = useDemoSession(s => s.sessionType);
  const allowed = useDemoSession(s => (login ? s.tradingAllowed[login] : undefined));
  return useMemo(() => loaded && login && sessionType ? demoAccess(login, sessionType, allowed) : undefined, [loaded, login, sessionType, allowed]);
}

export function useAccountRestriction() {
  return accountRestriction(useAccountAccess());
}

/** Demo only: the mock account loaded in the workspace, for labels. */
export function useDemoAccount() {
  const loaded = usePracticeStore(s => DEMO_FEATURES && s.demoLoaded);
  const login = useDemoSession(s => s.accountId);
  return loaded ? demoAccount(login) : undefined;
}
