'use client';
import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Eye, FlaskConical } from 'lucide-react';
import { Brand } from '@/components/terminal/Brand';
import { PORTAL_SIGN_IN } from '@/lib/portalHandoff';
import { signInReadOnly } from '@/lib/demoSession';
import { DEMO_SERVERS, READ_ONLY_SIGN_INS } from '@/mocks/terminal';
import { useDemoSession } from '@/store/useDemoSession';

// "View an account": the terminal's only password sign-in, and only for read-only passwords.
// Trading users still arrive from the client portal. Demo build: checked against mock data only.
export function ViewAccountPage() {
  const [login, setLogin] = useState('');
  const [server, setServer] = useState(DEMO_SERVERS[0]);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!login.trim() || !password) { setError('Enter the Login ID and read-only password.'); return; }
    setBusy(true);
    const problem = signInReadOnly(login, server, password);
    if (problem) { setError(problem); setBusy(false); return; }
    // A full load starts the terminal with the new session.
    window.location.assign('/');
  }
  function fill(index: number) {
    const s = READ_ONLY_SIGN_INS[index];
    setLogin(s.tradingUsername); setServer(s.server); setPassword(s.password); setError('');
  }
  return <main className="session-gate session-entry view-account">
    <section className="session-gate-card view-account-card" aria-labelledby="view-account-title">
      <div className="view-account-top"><Brand /><span className="demo-data-pill"><FlaskConical aria-hidden="true" />Demo data</span></div>
      <span className="session-gate-icon"><Eye aria-hidden="true" /></span>
      <h1 id="view-account-title">View an account</h1>
      <p>Sign in with a read-only password to see an account without trading.</p>
      <form className="view-account-form" onSubmit={submit} noValidate>
        {error && <p className="form-error" role="alert">{error}</p>}
        <label>Login ID<input name="login" inputMode="numeric" autoComplete="username" placeholder="7012345" value={login} onChange={e => setLogin(e.target.value)} /></label>
        <label>Server<select name="server" value={server} onChange={e => setServer(e.target.value)}>{DEMO_SERVERS.map(s => <option key={s} value={s}>{s}</option>)}</select></label>
        <label>Read-only password<input name="password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></label>
        <button className="button button-primary full-width" type="submit" disabled={busy}>View account</button>
      </form>
      <p className="view-account-note">To trade, sign in to the <a href={PORTAL_SIGN_IN}>Client Portal<ArrowUpRight aria-hidden="true" /></a> and press Trade.</p>
      <details className="demo-hints">
        <summary>Demo sign-ins</summary>
        <p>Mock data only. Nothing is sent to the server.</p>
        <div className="demo-hint-actions">
          <button type="button" className="button button-outline" onClick={() => fill(0)}>Fill 7012345 · Main account</button>
          <button type="button" className="button button-outline" onClick={() => fill(1)}>Fill 7012399 · disabled by Admin</button>
        </div>
        <p>Any other password shows the wrong-password message. Five wrong tries in a row lock read-only sign-in for 15 minutes.</p>
        <button type="button" className="text-button" onClick={() => { useDemoSession.getState().setFailures({}); setError(''); }}>Reset wrong tries</button>
      </details>
    </section>
  </main>;
}
