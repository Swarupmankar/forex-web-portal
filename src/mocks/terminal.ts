// Demo-only data for the web terminal (Xnoma plan Part 7). Nothing here reaches a server:
// demo accounts run on the browser's simulated practice engine. The shared account and
// permission rows come from xnoma-features.json, the same sample every app uses.
import shared from './xnoma-features.json';
import type { AccountAccess, AccountCategory, AccountPermissions, SessionType } from '@/lib/accountPermissions';
import type { PracticeAccount, PracticeOrder } from '@/lib/practice';
import type { PriceAlertRule } from '@/lib/priceAlerts';

export interface DemoAccount {
  tradingUsername: string;
  nickname: string;
  accountType: 'REAL' | 'DEMO';
  category: AccountCategory;
  balance: number;
  equity: number;
  leverage: number;
  server: string;
  readOnlyPasswordSet?: boolean;
  readOnlyLastUsedAt?: string;
  tradingAllowed?: boolean;
  strategyName?: string;
}
export const DEMO_ACCOUNTS = shared.accounts as DemoAccount[];
export const DEMO_PERMISSIONS = shared.permissions as Record<'normal' | 'readOnly' | 'copyAccount', AccountPermissions>;
export const demoAccount = (login?: string) => DEMO_ACCOUNTS.find(a => a.tradingUsername === login);

// Plan §2.2: a marketing account with trading switched off can't place, change or close trades,
// and marketing accounts never copy (§4.4).
const MARKETING_ON: AccountPermissions = { ...DEMO_PERMISSIONS.normal, canCopy: false };
const MARKETING_OFF: AccountPermissions = { ...MARKETING_ON, canPlace: false, canModify: false, canClose: false };

/** The permissions the server would send for this login on this account. */
export function demoAccess(login: string, sessionType: SessionType, tradingAllowed?: boolean): AccountAccess | undefined {
  const account = demoAccount(login);
  if (!account) return undefined;
  const allowed = tradingAllowed ?? account.tradingAllowed ?? true;
  const permissions = sessionType === 'READ_ONLY' ? DEMO_PERMISSIONS.readOnly
    : account.category === 'COPY' ? DEMO_PERMISSIONS.copyAccount
    : account.category === 'MARKETING' ? allowed ? MARKETING_ON : MARKETING_OFF
    : DEMO_PERMISSIONS.normal;
  return { permissions, category: account.category, tradingAllowed: account.category === 'MARKETING' ? allowed : undefined, strategyName: account.strategyName };
}

// Accounts the client portal would hand over in one "Trade" session.
export const DEMO_PORTAL_ACCOUNTS = DEMO_ACCOUNTS.map(a => a.tradingUsername);
export const DEMO_SERVERS = ['MM-Live-01', 'MM-Demo-01'];

// Read-only sign-ins accepted by the demo /view page. 7012399 shows the "disabled by Admin" message.
export const READ_ONLY_SIGN_INS = [
  { tradingUsername: '7012345', server: 'MM-Live-01', password: 'View#7012345' },
  { tradingUsername: '7012399', server: 'MM-Live-01', password: 'View#7012345', disabled: true },
];
export const READ_ONLY_MAX_TRIES = 5;
export const READ_ONLY_LOCK_MS = 15 * 60 * 1000;

// Simulated price levels, matching the plan's mockups (watchlist and position rows).
export const DEMO_QUOTE_LEVELS: Record<string, [bid: number, ask: number]> = {
  XAUUSD: [2388.40, 2388.72],
  EURUSD: [1.08398, 1.08401],
  GBPUSD: [1.26114, 1.26121],
  USDJPY: [154.982, 154.996],
  BTCUSD: [91420, 91455],
  ETHUSD: [3105.20, 3106.10],
  AUDUSD: [0.65210, 0.65224],
  XAGUSD: [30.412, 30.440],
};

type Row = {
  id: string; symbol: string; side: 'BUY' | 'SELL'; type?: 'MARKET' | 'LIMIT' | 'STOP'; lots: number;
  entry: number; sl?: number; tp?: number; openedMinutesAgo: number;
  exit?: number; pnl?: number; closedMinutesAgo?: number; reason?: string;
};
const CONTRACTS: Record<string, number> = { EURUSD: 100000, GBPUSD: 100000, AUDUSD: 100000, USDJPY: 100000, XAUUSD: 100, XAGUSD: 5000, BTCUSD: 1, ETHUSD: 1 };
const COPY_ROWS = { origin: 'COPY' as const, strategyName: 'Steady FX' };

const ORDERS: Record<string, { rows: Row[]; origin?: typeof COPY_ROWS }> = {
  // Main account, as the read-only viewer sees it (plan §3.3 mockup).
  '7012345': { rows: [
    { id: 'D1042', symbol: 'EURUSD', side: 'BUY', lots: 1.00, entry: 1.08412, sl: 1.0810, tp: 1.0900, openedMinutesAgo: 135 },
    { id: 'D1043', symbol: 'XAUUSD', side: 'SELL', lots: 0.20, entry: 2401.10, tp: 2350.00, openedMinutesAgo: 52 },
    { id: 'D1044', symbol: 'GBPUSD', side: 'BUY', type: 'LIMIT', lots: 0.50, entry: 1.25800, sl: 1.2540, tp: 1.2650, openedMinutesAgo: 30 },
    { id: 'D1039', symbol: 'XAUUSD', side: 'BUY', lots: 0.10, entry: 2395.60, exit: 2391.20, pnl: -44.00, openedMinutesAgo: 900, closedMinutesAgo: 610, reason: 'Stop loss' },
    { id: 'D1036', symbol: 'EURUSD', side: 'BUY', lots: 0.30, entry: 1.08120, exit: 1.08305, pnl: 55.50, openedMinutesAgo: 1700, closedMinutesAgo: 1450, reason: 'Manual close' },
    { id: 'D1031', symbol: 'USDJPY', side: 'SELL', lots: 0.50, entry: 155.420, exit: 154.980, pnl: 141.95, openedMinutesAgo: 3100, closedMinutesAgo: 2880, reason: 'Take profit' },
  ] },
  // Campaign account (marketing).
  '7090011': { rows: [
    { id: 'D2011', symbol: 'XAUUSD', side: 'BUY', lots: 0.50, entry: 2380.50, sl: 2360.00, tp: 2420.00, openedMinutesAgo: 240 },
    { id: 'D2012', symbol: 'EURUSD', side: 'SELL', lots: 2.00, entry: 1.08520, sl: 1.0890, tp: 1.0790, openedMinutesAgo: 75 },
    { id: 'D2013', symbol: 'GBPUSD', side: 'SELL', type: 'LIMIT', lots: 1.00, entry: 1.26600, sl: 1.2700, tp: 1.2580, openedMinutesAgo: 20 },
    { id: 'D2004', symbol: 'BTCUSD', side: 'BUY', lots: 0.20, entry: 90100, exit: 91050, pnl: 190.00, openedMinutesAgo: 2600, closedMinutesAgo: 1900, reason: 'Take profit' },
  ] },
  // Copy account following Steady FX (plan §6.5 sample positions).
  '7031101': { origin: COPY_ROWS, rows: [
    { id: 'C3101', symbol: 'EURUSD', side: 'BUY', lots: 0.04, entry: 1.08415, sl: 1.0810, tp: 1.0900, openedMinutesAgo: 190 },
    { id: 'C3102', symbol: 'XAUUSD', side: 'SELL', lots: 0.01, entry: 2401.30, tp: 2350.00, openedMinutesAgo: 95 },
    { id: 'C3103', symbol: 'GBPUSD', side: 'BUY', lots: 0.02, entry: 1.26020, sl: 1.2560, openedMinutesAgo: 40 },
    { id: 'C3104', symbol: 'EURUSD', side: 'BUY', type: 'LIMIT', lots: 0.04, entry: 1.08200, sl: 1.0790, tp: 1.0880, openedMinutesAgo: 25 },
    { id: 'C3105', symbol: 'XAUUSD', side: 'SELL', type: 'STOP', lots: 0.01, entry: 2375.00, sl: 2392.00, tp: 2340.00, openedMinutesAgo: 12 },
    { id: 'C3099', symbol: 'EURUSD', side: 'BUY', lots: 0.04, entry: 1.08250, exit: 1.08390, pnl: 5.60, openedMinutesAgo: 1500, closedMinutesAgo: 1320, reason: 'Closed by strategy' },
    { id: 'C3096', symbol: 'GBPUSD', side: 'SELL', lots: 0.02, entry: 1.26480, exit: 1.26210, pnl: 5.40, openedMinutesAgo: 2900, closedMinutesAgo: 2700, reason: 'Take profit' },
  ] },
};

const margin = (r: Row) => Math.round(r.lots * CONTRACTS[r.symbol] * (r.symbol === 'USDJPY' ? 1 : r.entry) / 100 * 100) / 100;
/** A fresh copy of a demo account's book, with times relative to now. */
export function demoPracticeAccount(login: string, now = Date.now()): PracticeAccount {
  const book = ORDERS[login] ?? { rows: [] };
  const at = (minutes: number) => new Date(now - minutes * 60000).toISOString();
  const orders: PracticeOrder[] = book.rows.map(r => {
    const closed = r.exit !== undefined;
    const executionType = r.type ?? 'MARKET';
    return {
      symbol: r.symbol, orderType: r.side, executionType, lotSize: r.lots,
      ...(executionType !== 'MARKET' && { limitPrice: r.entry }),
      ...(r.sl !== undefined && { sl: r.sl }), ...(r.tp !== undefined && { tp: r.tp }),
      id: r.id, status: closed ? 'CLOSED' : executionType === 'MARKET' ? 'OPEN' : 'PENDING',
      openPrice: r.entry, margin: margin(r), createdAt: at(r.openedMinutesAgo),
      ...(executionType === 'MARKET' && { filledAt: at(r.openedMinutesAgo) }),
      ...(closed && { exitPrice: r.exit, closedAt: at(r.closedMinutesAgo ?? 0), reason: r.reason }),
      pnl: r.pnl ?? 0,
      ...book.origin,
    };
  });
  return { balance: demoAccount(login)?.balance ?? 0, orders, sequence: 1 };
}

// Price alerts the account owner saved; a read-only viewer can see them but not change them.
export const DEMO_ALERTS: Record<string, PriceAlertRule[]> = {
  '7012345': [
    { id: 'demo-alert-1', symbol: 'EURUSD', target: 1.0900, direction: 'above', mode: 'practice' },
    { id: 'demo-alert-2', symbol: 'XAUUSD', target: 2350.00, direction: 'below', mode: 'practice' },
  ],
};
