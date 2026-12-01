import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { SessionType } from '@/lib/accountPermissions';

// Demo only (NEXT_PUBLIC_DEMO_FEATURES). Which mock login this tab is "signed in" with.
// Kept in sessionStorage so a reload or the /view → terminal navigation keeps the session.
type Failures = Record<string, { count: number; lockedUntil?: number }>;
interface DemoSession {
  sessionType?: SessionType;
  accountId?: string;
  // Accounts this login can switch between (one for a read-only login).
  accountIds: string[];
  // Admin's trading switch per marketing account (plan §4); missing means the mock default.
  tradingAllowed: Record<string, boolean>;
  // Wrong read-only passwords in a row, per login (5 locks sign-in for 15 minutes).
  failures: Failures;
  start: (sessionType: SessionType, accountIds: string[], accountId: string) => void;
  select: (accountId: string) => void;
  setTradingAllowed: (accountId: string, allowed: boolean) => void;
  setFailures: (failures: Failures) => void;
  clear: () => void;
}
const storage = createJSONStorage(() => ({
  getItem: (name: string) => sessionStorage.getItem(name),
  setItem: (name: string, value: string) => { try { sessionStorage.setItem(name, value); } catch { /* This tab keeps working. */ } },
  removeItem: (name: string) => sessionStorage.removeItem(name),
}));
export const useDemoSession = create<DemoSession>()(persist(set => ({
  accountIds: [], tradingAllowed: {}, failures: {},
  start: (sessionType, accountIds, accountId) => set({ sessionType, accountIds, accountId }),
  select: accountId => set(s => s.accountIds.includes(accountId) ? { accountId } : {}),
  setTradingAllowed: (accountId, allowed) => set(s => ({ tradingAllowed: { ...s.tradingAllowed, [accountId]: allowed } })),
  setFailures: failures => set({ failures }),
  clear: () => set({ sessionType: undefined, accountId: undefined, accountIds: [] }),
}), { name: 'xnoma-demo-session-v1', version: 1, storage }));
