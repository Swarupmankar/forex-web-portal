// What one login may do on one trading account (Xnoma plan §2.1–2.2). The server sends a
// `permissions` object with every session; the terminal only shows the result by locking or
// hiding controls. The server still refuses anything that isn't allowed.
export type SessionType = 'TRADING' | 'READ_ONLY';
export type AccountCategory = 'STANDARD' | 'MARKETING' | 'COPY' | 'DEMO';
export interface AccountPermissions {
  sessionType: SessionType;
  canPlace: boolean;
  canModify: boolean;
  canClose: boolean;
  canCopy: boolean;
  canAutoTrade: boolean;
}
export interface AccountAccess {
  permissions: AccountPermissions;
  category?: AccountCategory;
  // Marketing accounts only: Admin's trading switch.
  tradingAllowed?: boolean;
  // Copy accounts only: the strategy this account follows.
  strategyName?: string;
}
// Why this login can't trade, when the reason is the account or login rather than the server-wide TRADING_MODE.
export type AccountRestriction = 'read-only' | 'copy' | 'trading-off';

export function accountRestriction(access?: AccountAccess): AccountRestriction | undefined {
  if (!access) return undefined;
  if (access.permissions.sessionType === 'READ_ONLY') return 'read-only';
  if (access.category === 'COPY') return 'copy';
  if (access.category === 'MARKETING' && access.tradingAllowed === false) return 'trading-off';
  return undefined;
}

const strategy = (access?: AccountAccess) => access?.strategyName || 'its strategy';

/** Banner across the top of the workspace. */
export function restrictionBanner(restriction: AccountRestriction, access?: AccountAccess) {
  if (restriction === 'read-only') return 'You’re viewing this account with a read-only password. You can’t open, change or close trades.';
  if (restriction === 'copy') return `This copy account follows ${strategy(access)}. The strategy opens, changes and closes its trades. To stop, use Copy trading in the Client Portal.`;
  return 'Trading is switched off on this account.';
}

/** Short reason shown on the locked order ticket and disabled controls. */
export function restrictionReason(restriction: AccountRestriction, access?: AccountAccess) {
  if (restriction === 'read-only') return 'Trading isn’t available with read-only access.';
  if (restriction === 'copy') return `${strategy(access)} opens, changes and closes this account’s trades.`;
  return 'Trading is switched off on this account.';
}

export const READ_ONLY_EDIT_BLOCKED = 'Not available with read-only access.';
export const READ_ONLY_REVOKED = 'This read-only access was turned off by the account owner.';

/** Tag shown on trades a copy account received from its strategy. */
export const copiedTag = (strategyName?: string) => `Copied · ${strategyName || 'strategy'}`;
