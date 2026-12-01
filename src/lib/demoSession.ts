// Demo only (NEXT_PUBLIC_DEMO_FEATURES). Opens the Xnoma mock accounts on the simulated practice
// engine. Nothing here calls the server: no sign-in, order or account endpoint is involved.
import { clearTradingWorkspace } from '@/lib/accountSwitching';
import { accountRestriction, restrictionReason, type SessionType } from '@/lib/accountPermissions';
import { DEMO_FEATURES } from '@/lib/demoFeatures';
import { DEMO_PORTAL_ACCOUNTS, READ_ONLY_LOCK_MS, READ_ONLY_MAX_TRIES, READ_ONLY_SIGN_INS, demoAccess, demoAccount, demoPracticeAccount } from '@/mocks/terminal';
import { useAccountStore } from '@/store/useAccountStore';
import { useDemoSession } from '@/store/useDemoSession';
import { usePracticeStore } from '@/store/usePracticeStore';
import { useTradingStatus } from '@/store/useTradingStatus';
import { useUIStore } from '@/store/useUIStore';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';

// The same refusal the server gives (403 TRADING_READ_ONLY and friends), checked again in the
// practice store in case a control was missed. TRADING_MODE applies too: the stricter one wins.
function refusal(action: 'place' | 'manage') {
  const { accountId, sessionType, tradingAllowed } = useDemoSession.getState();
  const access = accountId && sessionType ? demoAccess(accountId, sessionType, tradingAllowed[accountId]) : undefined;
  if (!access) return 'This demo session has ended.';
  const p = access.permissions, restriction = accountRestriction(access);
  if (action === 'place' ? !p.canPlace : !(p.canModify && p.canClose)) return restriction ? restrictionReason(restriction, access) : 'Trading isn’t available on this account.';
  const mode = useTradingStatus.getState().status?.mode;
  if (mode !== 'enabled' && !(action === 'manage' && mode === 'close-only')) return 'Trading is temporarily unavailable. Your account remains accessible.';
  return null;
}

/** Shows the demo session's active account in the workspace. Returns false without a session. */
export function enterDemoSession() {
  if (!DEMO_FEATURES) return false;
  const { accountId, sessionType } = useDemoSession.getState();
  if (!accountId || !sessionType || !demoAccount(accountId)) return false;
  clearTradingWorkspace();
  // A new generation remounts the panels, as a real account switch does.
  useAccountStore.getState().invalidate();
  usePracticeStore.getState().loadDemo(demoPracticeAccount(accountId), refusal);
  useUIStore.setState({ isAuthenticated: false, tradingAccountNo: accountId, oneClickTrading: false, oneClickClose: false });
  useUIStore.getState().grantAccess();
  return true;
}

export function startDemoSession(sessionType: SessionType, accountId: string) {
  useDemoSession.getState().start(sessionType, sessionType === 'READ_ONLY' ? [accountId] : DEMO_PORTAL_ACCOUNTS, accountId);
  return enterDemoSession();
}

export function switchDemoAccount(accountId: string) {
  useDemoSession.getState().select(accountId);
  enterDemoSession();
  const a = demoAccount(accountId);
  useWorkspaceStore.getState().notify(`Switched to ${a?.nickname ?? 'account'} ${accountId}.`, 'info');
}

/** Admin's trading switch on a marketing account. Open terminals lock or unlock at once (plan §2.5). */
export function setDemoTradingAllowed(accountId: string, allowed: boolean) {
  useDemoSession.getState().setTradingAllowed(accountId, allowed);
  useWorkspaceStore.getState().notify(allowed ? 'Admin switched trading on for this account.' : 'Admin switched trading off on this account. Trading is locked.', allowed ? 'success' : 'warning');
}

/** Ends the demo and shows the session-ended screen, or the welcome screen without a message. */
export function endDemoSession(message?: string) {
  clearTradingWorkspace();
  usePracticeStore.getState().leaveDemo();
  useDemoSession.getState().clear();
  useAccountStore.getState().invalidate();
  useUIStore.setState({ isAuthenticated: false, tradingAccountNo: '' });
  if (message) useUIStore.getState().endSession(message);
  else useUIStore.getState().welcome();
}

/** The /view sign-in, checked against mock data only. Returns an error message, or null when signed in. */
export function signInReadOnly(login: string, server: string, password: string, now = Date.now()): string | null {
  const id = login.trim();
  const store = useDemoSession.getState();
  const failures = { ...store.failures };
  const tries = failures[id];
  const locked = 'Too many tries. Read-only sign-in for this account is locked for 15 minutes.';
  if (tries?.lockedUntil && tries.lockedUntil > now) return locked;
  const match = READ_ONLY_SIGN_INS.find(s => s.tradingUsername === id && s.server === server);
  if (!match || match.password !== password) {
    const count = (tries?.lockedUntil && tries.lockedUntil <= now ? 0 : tries?.count ?? 0) + 1;
    failures[id] = count >= READ_ONLY_MAX_TRIES ? { count, lockedUntil: now + READ_ONLY_LOCK_MS } : { count };
    store.setFailures(failures);
    return count >= READ_ONLY_MAX_TRIES ? locked : 'Login ID or read-only password is wrong.';
  }
  if (match.disabled) return 'This account isn’t available.';
  delete failures[id];
  store.setFailures(failures);
  store.start('READ_ONLY', [id], id);
  return null;
}
