import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import apiClient from '../../api/client.js';

export default function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault(); setError(''); setLoading(true);
    try {
      const response = await apiClient.post('/api/auth/login', formData);
      const payload = response.data || response;
      if (!payload.accessToken) throw new Error('The server did not return an access token.');
      localStorage.setItem('adminToken', payload.accessToken);
      if (payload.user) localStorage.setItem('adminUser', JSON.stringify(payload.user));
      localStorage.setItem('adminAuthenticatedAt', new Date().toISOString());
      navigate(location.state?.from?.pathname || '/admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in with those credentials.');
    } finally { setLoading(false); }
  };

  return <main className="auth-shell"><section className="auth-panel auth-panel-copy">
    <span className="eyebrow">FindBack / staff console</span><h1>Keep every return moving.</h1>
    <p>Review reports, verify claims, and keep the lost-and-found register accurate from one focused workspace.</p>
    <div className="auth-orbit"><span /><span /><span /></div>
  </section><section className="auth-panel auth-panel-form">
    <span className="eyebrow">Secure staff access</span><h2>Sign in</h2><p className="text-muted">Use your registered FindBack administrator account.</p>
    {error && <div className="status-error" role="alert">{error}</div>}
    <form onSubmit={handleSubmit} className="stack-form">
      <label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="staff@findback.com" required disabled={loading} />
      <label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="current-password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} placeholder="Enter your password" required disabled={loading} />
      <button className="button button-primary" type="submit" disabled={loading}>{loading ? 'Authenticating…' : 'Enter staff console'}</button>
    </form>
    <p className="auth-footnote">Access is limited to authorized FindBack staff.</p>
  </section></main>;
}
