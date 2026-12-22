import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, UserPlus, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const AuthPage: React.FC = () => {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = new URLSearchParams(location.search).get('next') || '/';

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [license, setLicense] = useState('');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const u = await login(email, password);
        if (redirectTo === '/' && (u.role === 'ADMIN' || u.role === 'FLEET_MANAGER')) {
          navigate('/admin');
        } else {
          navigate(redirectTo);
        }
      } else {
        await register({
          fullName,
          email,
          phone,
          password,
          drivingLicenseNumber: license || undefined,
          address: address || undefined,
        });
        navigate(redirectTo);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPass: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
  };

  return (
    <main className="auth-wrap">
      <div className="glass-panel auth-card">
        <span className="eyebrow">IVIRRAL DRIVE Account</span>
        <h1 style={{ fontSize: '1.9rem', marginTop: '0.45rem' }}>
          {mode === 'login' ? 'Welcome Back' : 'Create Member Profile'}
        </h1>
        <p style={{ color: 'var(--ink-muted)', fontSize: '0.88rem', marginTop: '0.35rem' }}>
          {mode === 'login'
            ? 'Access your reservations, downloadable PDF invoices, or fleet command portal.'
            : 'Register to reserve luxury vehicles, track trips, and receive booking alerts.'}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '1.35rem' }}>
          <button
            type="button"
            id="auth-tab-login"
            className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => { setMode('login'); setError(null); }}
          >
            <LogIn size={14} /> Sign In
          </button>
          <button
            type="button"
            id="auth-tab-register"
            className={`btn btn-sm ${mode === 'register' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => { setMode('register'); setError(null); }}
          >
            <UserPlus size={14} /> Register
          </button>
        </div>

        {error && <div className="alert alert-error" style={{ marginTop: '1rem' }}>{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', marginTop: '1.2rem' }}>
          {mode === 'register' && (
            <>
              <div className="form-group">
                <label className="form-label" htmlFor="auth-fullname">Full Name</label>
                <input id="auth-fullname" className="form-input" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Arjun Mehta" />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="auth-phone">Mobile Number</label>
                <input id="auth-phone" className="form-input" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
              </div>
            </>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="auth-email">Email Address</label>
            <input id="auth-email" type="email" className="form-input" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.in" />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="auth-password">Password</label>
            <input id="auth-password" type="password" className="form-input" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimum 8 characters" />
          </div>

          {mode === 'register' && (
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="auth-license">Driving License (optional)</label>
                <input id="auth-license" className="form-input" value={license} onChange={(e) => setLicense(e.target.value)} placeholder="MH01-2021-0048219" />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="auth-address">City / Address</label>
                <input id="auth-address" className="form-input" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Mumbai" />
              </div>
            </div>
          )}

          <button type="submit" id="auth-submit-btn" className="btn btn-primary btn-lg" disabled={submitting} style={{ marginTop: '0.4rem' }}>
            {submitting ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div style={{ marginTop: '1.6rem', paddingTop: '1.1rem', borderTop: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.75rem', color: 'var(--ink-muted)', marginBottom: '0.65rem' }}>
            <ShieldCheck size={14} color="#f96302" /> Seeded Evaluation Accounts
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              id="fill-demo-customer-btn"
              className="btn btn-ghost btn-sm"
              onClick={() => fillDemo('arjun.mehta@example.in', 'Customer@2026')}
            >
              Demo Customer
            </button>
            <button
              type="button"
              id="fill-demo-admin-btn"
              className="btn btn-ghost btn-sm"
              onClick={() => fillDemo('admin@ivirraldrive.in', 'Admin@Ivirral2026')}
            >
              Admin Portal
            </button>
            <button
              type="button"
              id="fill-demo-fleet-btn"
              className="btn btn-ghost btn-sm"
              onClick={() => fillDemo('fleet@ivirraldrive.in', 'Fleet@Ivirral2026')}
            >
              Fleet Manager
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};
