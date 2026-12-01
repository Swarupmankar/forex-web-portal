'use client';
// Demo only (NEXT_PUBLIC_DEMO_FEATURES): account switcher, controls and entry points for the
// Xnoma mock accounts. Everything here changes local mock state; nothing calls the server.
import { useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { ArrowUpRight, Check, ChevronDown, Eye, FlaskConical, LogOut, Power, Wallet } from 'lucide-react';
import { Dialog } from '@/components/terminal/Dialog';
import { ToolbarMenu } from '@/components/terminal/ToolbarMenu';
import type { AccountSummary } from '@/components/terminal/AccountSwitcher';
import { useDemoAccount } from '@/hooks/useAccountAccess';
import { READ_ONLY_REVOKED } from '@/lib/accountPermissions';
import { endDemoSession, setDemoTradingAllowed, startDemoSession, switchDemoAccount } from '@/lib/demoSession';
import { CLIENT_PORTAL } from '@/lib/market';
import { demoAccount, type DemoAccount } from '@/mocks/terminal';
import { useDemoSession } from '@/store/useDemoSession';

const money = (value?: number) => value === undefined || !Number.isFinite(value) ? '—' : value.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const kind = (a: DemoAccount) => a.accountType === 'REAL' ? 'Live' : 'Demo';

export function DemoDataPill() {
  return <span className="demo-data-pill"><FlaskConical aria-hidden="true" />Demo data</span>;
}

/** "7012345 · Live [Read-only]", "7090011 · Live [Marketing]", "7031101 · Copy · Steady FX". */
export function AccountLine({ account, readOnly }: { account: DemoAccount; readOnly: boolean }) {
  if (account.category === 'COPY') return <>{account.tradingUsername} · <span className="access-pill is-copy">Copy · {account.strategyName}</span></>;
  return <>{account.tradingUsername} · {kind(account)}{readOnly ? <span className="access-pill is-read-only">Read-only</span> : account.category === 'MARKETING' ? <span className="access-pill is-marketing">Marketing</span> : null}</>;
}

export function DemoAccountSwitcher(summary: AccountSummary) {
  const [open, setOpen] = useState(false);
  const account = useDemoAccount();
  const readOnly = useDemoSession(s => s.sessionType === 'READ_ONLY');
  const ids = useDemoSession(useShallow(s => s.accountIds));
  const tradingAllowed = useDemoSession(useShallow(s => s.tradingAllowed));
  if (!account) return null;
  const others = ids.map(demoAccount).filter((a): a is DemoAccount => !!a);
  return <>
    <button className="account-selector demo-account-selector" aria-haspopup="dialog" aria-expanded={open} aria-label={`Account ${account.tradingUsername}${readOnly ? ', read-only access' : ''}. Open account details`} onClick={() => setOpen(true)}>
      <span className="account-type-dot is-real" />
      <span className="account-selector-text"><strong>{money(summary.balance)}</strong><small><AccountLine account={account} readOnly={readOnly} /></small></span>
      <ChevronDown />
    </button>
    {open && <Dialog title={readOnly ? 'Read-only access' : 'Switch account'} className="account-switch-dialog" onClose={() => setOpen(false)}>
      <div className="account-summary">
        <div className="account-summary-title"><span className="account-kind-tag is-real">{kind(account)}</span><span>{account.nickname}</span><DemoDataPill /></div>
        <p className="demo-account-line"><AccountLine account={account} readOnly={readOnly} /> · {account.server}</p>
        <dl className="switcher-metrics"><div><dt>Balance (USD)</dt><dd>{money(summary.balance)}</dd></div><div><dt>Equity</dt><dd>{money(summary.equity)}</dd></div><div><dt>Free margin</dt><dd>{money(summary.freeMargin)}</dd></div></dl>
        <p>{readOnly ? 'Signed in with a read-only password. You can see this account, but you can’t trade.' : 'Opened from the Client Portal'}</p>
      </div>
      {readOnly ? <>
        <p className="notice-note">To trade, the account owner signs in to the Client Portal and presses Trade.</p>
        <button className="button button-outline full-width" onClick={() => { endDemoSession(); window.location.assign('/view'); }}><LogOut />Sign out of read-only view</button>
      </> : <>
        <div className="account-list-heading"><h3>Real accounts</h3><span>{others.length} accounts</span></div>
        {others.map(a => {
          const active = a.tradingUsername === account.tradingUsername;
          const off = a.category === 'MARKETING' && (tradingAllowed[a.tradingUsername] ?? a.tradingAllowed) === false;
          return <button key={a.tradingUsername} className={`switch-account-row ${active ? 'is-active' : ''}`} aria-pressed={active} onClick={() => { setOpen(false); if (!active) switchDemoAccount(a.tradingUsername); }}>
            <span className="switch-account-icon"><Wallet /></span>
            <span className="switch-account-copy"><strong>{a.nickname}</strong><small><AccountLine account={a} readOnly={false} />{off ? ' · Trading off' : ''}</small></span>
            <span className="switch-account-end"><strong>{money(a.balance)}</strong>{active && <Check aria-label="Current account" />}</span>
          </button>;
        })}
        <div className="account-switch-footer"><a href={`${CLIENT_PORTAL}/accounts`}>Manage accounts <ArrowUpRight /></a></div>
      </>}
    </Dialog>}
  </>;
}

/** Header control: the "Demo data" label plus what the demo can simulate from other apps. */
export function DemoControls() {
  const account = useDemoAccount();
  const readOnly = useDemoSession(s => s.sessionType === 'READ_ONLY');
  const allowed = useDemoSession(s => account ? s.tradingAllowed[account.tradingUsername] ?? account.tradingAllowed : undefined);
  if (!account) return null;
  return <ToolbarMenu label="Demo data" icon={<FlaskConical />} className="demo-controls">
    <p className="demo-controls-note">Mock accounts from the Xnoma plan. Nothing here is sent to the server.</p>
    {account.category === 'MARKETING' && !readOnly && <button onClick={() => setDemoTradingAllowed(account.tradingUsername, !allowed)}><Power />Admin: switch trading {allowed ? 'off' : 'on'}<strong>{allowed ? 'On' : 'Off'}</strong></button>}
    {readOnly && <button onClick={() => endDemoSession(READ_ONLY_REVOKED)}><Power />Owner turns off read-only access</button>}
    {readOnly ? <button onClick={() => startDemoSession('TRADING', '7012345')}><Wallet />Open the portal accounts instead</button>
      : <button onClick={() => { endDemoSession(); window.location.assign('/view'); }}><Eye />Sign in with a read-only password</button>}
    <button onClick={() => endDemoSession()}><LogOut />Leave the demo</button>
  </ToolbarMenu>;
}

/** Entry points on the account-entry screen. */
export function DemoEntry() {
  return <div className="demo-entry">
    <DemoDataPill />
    <p>Try the Xnoma feature screens with mock accounts. Nothing is sent to the trading server.</p>
    <button className="button button-outline full-width" onClick={() => startDemoSession('TRADING', '7012345')}><Wallet aria-hidden="true" />Open portal accounts · Main, Campaign, Copy</button>
    <a className="button button-outline full-width" href="/view"><Eye aria-hidden="true" />View an account with a read-only password</a>
  </div>;
}
