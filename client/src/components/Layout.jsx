import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

function Logo({ admin }) {
  return (
    <Link to={admin ? '/admin' : '/'} className="brand-lockup">
      <span className="brand-mark"><span /></span>
      <span className="brand-name">find<span>back</span></span>
      {admin && <small>OPS</small>}
    </Link>
  );
}

function Arrow() {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" /><path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export default function Layout({ children, admin = false }) {
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = admin || location.pathname.startsWith('/admin');
  const [menuOpen, setMenuOpen] = useState(false);
  const [token, setToken] = useState('');
  const [tracking, setTracking] = useState(false);
  const hasAdminToken = Boolean(localStorage.getItem('adminToken'));

  const close = () => setMenuOpen(false);

  const submitTrack = (event) => {
    event.preventDefault();
    const trimmed = token.trim();
    if (trimmed) {
      navigate(`/track/${encodeURIComponent(trimmed)}`);
      setToken('');
      setTracking(false);
      close();
    }
  };

  const logout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    localStorage.removeItem('adminAuthenticatedAt');
    navigate('/admin/login');
  };

  return (
    <div className="app-frame">
      <header className={`site-header ${isAdmin ? 'site-header-admin' : ''}`}>
        <div className="container header-inner">
          <Logo admin={isAdmin} />

          <nav className="desktop-nav" aria-label={isAdmin ? 'Admin navigation' : 'Primary navigation'}>
            {isAdmin ? (
              <>
                <Link className={location.pathname === '/admin' ? 'active' : ''} to="/admin">Overview</Link>
                <Link className={location.pathname.includes('/admin/items') ? 'active' : ''} to="/admin/items">Items</Link>
                <Link className={location.pathname.includes('/admin/claims') ? 'active' : ''} to="/admin/claims">Claims</Link>
                <Link className={location.pathname.includes('/admin/scan') ? 'active' : ''} to="/admin/scan">Scan pass</Link>
                <Link className={location.pathname.includes('/admin/print') ? 'active' : ''} to="/admin/print">Print tags</Link>
                <span className="nav-divider" />
                <Link className="nav-muted" to="/">Public site</Link>
                {hasAdminToken && (
                  <button type="button" className="nav-button" onClick={logout}>Log out</button>
                )}
              </>
            ) : (
              <>
                <Link className={location.pathname === '/' ? 'active' : ''} to="/">Browse</Link>
                <button
                  type="button"
                  className={`nav-button ${tracking || location.pathname.startsWith('/track') ? 'active' : ''}`}
                  onClick={() => setTracking((prev) => !prev)}
                  aria-expanded={tracking}
                >
                  Track a claim
                </button>
                <Link className={location.pathname === '/report' ? 'active' : ''} to="/report">Report an item</Link>
                <Link className="header-cta" to={hasAdminToken ? '/admin' : '/admin/login'}>
                  {hasAdminToken ? 'Open console' : 'Staff access'} <Arrow />
                </Link>
              </>
            )}
          </nav>

          <button
            type="button"
            className="menu-toggle"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? '×' : '☰'}
          </button>
        </div>

        {tracking && !isAdmin && (
          <form className="track-popover" onSubmit={submitTrack}>
            <label htmlFor="header-claim-ref">
              Track claim status
              <span>Enter your claim reference number (e.g. CLM-7K2M9P)</span>
            </label>
            <div>
              <input
                id="header-claim-ref"
                autoFocus
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="e.g. CLM-7K2M9P"
                autocorrect="off"
                autocapitalize="characters"
                spellcheck={false}
              />
              <button type="submit" className="btn btn-primary btn-sm">Track</button>
            </div>
            <div className="mt-xs">
              <Link
                to="/track"
                onClick={() => setTracking(false)}
                className="text-xs"
                style={{ color: '#b5b7ba', textDecoration: 'underline' }}
              >
                Open full claim lookup page
              </Link>
            </div>
          </form>
        )}

        {menuOpen && (
          <div className="mobile-nav">
            <div className="mobile-nav-links">
              {isAdmin ? (
                <>
                  <Link onClick={close} to="/admin">Overview</Link>
                  <Link onClick={close} to="/admin/items">Items</Link>
                  <Link onClick={close} to="/admin/claims">Claims</Link>
                  <Link onClick={close} to="/admin/scan">Scan pass</Link>
                  <Link onClick={close} to="/admin/print">Print tags</Link>
                  <Link onClick={close} to="/">Public site</Link>
                  {hasAdminToken && (
                    <button type="button" onClick={() => { close(); logout(); }}>Log out</button>
                  )}
                </>
              ) : (
                <>
                  <Link onClick={close} to="/">Browse items</Link>
                  <Link onClick={close} to="/report">Report an item</Link>
                  <Link onClick={close} to="/track">Track a claim</Link>
                  <Link onClick={close} to={hasAdminToken ? '/admin' : '/admin/login'}>
                    {hasAdminToken ? 'Staff console' : 'Staff access'}
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main>{children}</main>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div>
            <Logo />
            <p>Making the distance between lost and found feel a little smaller.</p>
          </div>
          <div className="footer-links">
            <span>FIND / BACK / HOME</span>
            <Link to="/">Browse the index</Link>
            <Link to="/report">Report an item</Link>
            <Link to="/track">Track claim status</Link>
            <Link to="/admin/login">Staff console</Link>
          </div>
          <div className="footer-status">
            <span className="status-dot green" /> Systems operational<br />
            <small>GridFS storage layer online</small>
          </div>
        </div>
        <div className="container footer-bottom">
          <span>© {new Date().getFullYear()} FindBack</span>
          <span>Built for better returns.</span>
        </div>
      </footer>
    </div>
  );
}
