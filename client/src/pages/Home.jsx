import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SearchBar from '../components/SearchBar.jsx';
import ItemCard from '../components/ItemCard.jsx';
import apiClient from '../api/client.js';

const MOCK_ITEMS = [
  { _id: 'mock-1', publicToken: 'ITEM-ABC123', kind: 'found', title: 'Red Denim Jacket', description: 'Medium red denim jacket with button closure', category: 'Clothing', color: 'Red', status: 'unclaimed', code: 'ABC123', location: 'Library Entrance', photos: [], createdAt: '2024-01-15T10:00:00Z' },
  { _id: 'mock-2', publicToken: 'ITEM-DEF456', kind: 'found', title: 'Black Backpack', description: 'College-style black backpack with multiple compartments', category: 'Bags', color: 'Black', status: 'claim_pending', code: 'DEF456', location: 'Student Union Building', photos: [], createdAt: '2024-01-18T14:30:00Z' },
  { _id: 'mock-3', publicToken: 'ITEM-GHI789', kind: 'found', title: 'iPhone 13 Pro', description: 'Space Gray iPhone 13 Pro with protective case', category: 'Electronics', color: 'Space Gray', status: 'claimed', code: 'GHI789', location: 'Engineering Building Lobby', photos: [], createdAt: '2024-01-10T09:15:00Z' },
  { _id: 'mock-4', publicToken: 'ITEM-JKL012', kind: 'found', title: 'Blue Water Bottle', description: 'Insulated stainless steel water bottle, 500ml', category: 'Other', color: 'Blue', status: 'unclaimed', code: 'JKL012', location: 'Gym Entrance', photos: [], createdAt: '2024-01-20T08:45:00Z' },
  { _id: 'mock-5', publicToken: 'ITEM-MNO345', kind: 'found', title: 'White Canvas Shoes', description: 'New white canvas sneakers, size 9', category: 'Sports', color: 'White', status: 'unclaimed', code: 'MNO345', location: 'Parking Lot A', photos: [], createdAt: '2024-01-12T16:20:00Z' },
  { _id: 'mock-6', publicToken: 'ITEM-PQR678', kind: 'found', title: 'Gold Wedding Ring', description: '14k gold wedding band with diamond accent', category: 'Jewellery', color: 'Gold', status: 'closed', code: 'PQR678', location: 'Main Entrance Lobby', photos: [], createdAt: '2024-01-05T11:00:00Z' }
];

function Icon({ name }) {
  const paths = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    spark: <><path d="m12 3 1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5Z" /><path d="m19 16 .6 2.4L22 19l-2.4.6L19 22l-.6-2.4L16 19l2.4-.6Z" /></>
  };
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

export default function Home() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(false);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  const fetchItems = async (query = '', category = '') => {
    setLoading(true);
    setApiError(false);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (category) params.set('category', category);
      const response = await apiClient.get(`/api/public/items?${params.toString()}`);
      const data = response.data !== undefined ? response.data : response;
      setItems(data.items || []);
      setTotal(data.total || 0);
    } catch (error) {
      setApiError(true);
      const needle = query.trim().toLowerCase();
      const filtered = MOCK_ITEMS.filter((item) => {
        const matchesQuery = !needle || [item.title, item.category, item.code, item.location].some((value) => value?.toLowerCase().includes(needle));
        const matchesCat = !category || item.category === category;
        return matchesQuery && matchesCat;
      });
      setItems(filtered);
      setTotal(filtered.length);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
    apiClient.get('/api/public/items/stats')
      .then((response) => setStats(response.data || response))
      .catch(() => setStats(null));
  }, []);

  const activeCount = stats?.active ?? (apiError ? MOCK_ITEMS.filter((item) => item.status === 'unclaimed').length : 0);
  const listedCount = stats?.listed ?? (apiError ? items.length : total);
  const pendingCount = stats?.openClaims ?? (apiError ? MOCK_ITEMS.filter((item) => item.status === 'claim_pending').length : 0);
  const returnedCount = stats?.returned ?? (apiError ? MOCK_ITEMS.filter((item) => item.status === 'closed').length : 0);

  const handlePointer = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setPointer({
      x: ((event.clientX - rect.left) / rect.width - 0.5) * 2,
      y: ((event.clientY - rect.top) / rect.height - 0.5) * 2
    });
  };
  const resetPointer = () => setPointer({ x: 0, y: 0 });

  return (
    <div className="home-shell">
      <section className="hero ocean-hero" onPointerMove={handlePointer} onPointerLeave={resetPointer}>
        <div className="ocean-noise" />
        <div className="ocean-light-beam beam-one" />
        <div className="ocean-light-beam beam-two" />
        <div className="container hero-inner">
          <div className="hero-copy animate-fadeInUp">
            <div className="eyebrow">
              <span className="eyebrow-dot" /> COMMUNITY RECOVERY NETWORK <span className="eyebrow-line" />
            </div>
            <h1>Lost is a moment.<br /><em>Found</em> is a feeling.</h1>
            <p className="hero-lede">
              A calmer, smarter way to reconnect people with the things that matter. Browse reported items, share what you’ve lost or found, and track a claim through review.
            </p>
            <div className="hero-actions">
              <Link to="/report" className="btn btn-primary btn-lg">Report an item <Icon name="arrow" /></Link>
              <a href="#catalog" className="btn btn-quiet btn-lg">Explore the catalog</a>
            </div>
            <div className="hero-proof">
              <div className="avatar-stack"><span>FB</span><span>+</span></div>
              <div><strong>{activeCount}</strong><small>items currently unclaimed</small></div>
            </div>
          </div>

          <div className="hero-visual" style={{ '--pointer-x': `${pointer.x}`, '--pointer-y': `${pointer.y}` }} aria-label="Decorative 3D aquarium with drifting fish and bubbles">
            <div className="aquarium-shell">
              <div className="water-surface" />
              <div className="water-column">
                <div className="bubble bubble-a" /><div className="bubble bubble-b" /><div className="bubble bubble-c" /><div className="bubble bubble-d" /><div className="bubble bubble-e" />
                <div className="fish fish-a"><span className="fish-eye" /></div>
                <div className="fish fish-b"><span className="fish-eye" /></div>
                <div className="fish fish-c"><span className="fish-eye" /></div>
                <div className="seaweed seaweed-a" /><div className="seaweed seaweed-b" />
                <div className="coral coral-a" /><div className="coral coral-b" />
                <div className="ocean-floor" />
                <div className="tide-card">
                  <span className="tide-card-mark"><Icon name="spark" /></span>
                  <div><strong>LIVE REGISTER</strong><small>{listedCount} reports tracked</small></div>
                  <span className="status-dot red-dot" />
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="hero-ticker">
          <span>LIVE INDEX</span>
          <div className="ticker-track">
            <b>{activeCount} currently unclaimed</b><i />
            <b>{pendingCount} claims in review</b><i />
            <b>{returnedCount} handovers recorded</b><i />
            <b>{listedCount} reports listed</b>
          </div>
        </div>
      </section>

      <section className="container signal-section">
        <div className="section-heading">
          <div><span className="kicker">01 / DISCOVER</span><h2>Recent signals</h2></div>
          <p>Search the register by item, place, category, or reference code.</p>
        </div>
        <div className="search-panel">
          <div className="search-panel-copy">
            <span className="panel-icon"><Icon name="search" /></span>
            <div><strong>Scan the network</strong><small>Search by item, place, category or reference code</small></div>
          </div>
          <SearchBar onSearch={fetchItems} placeholder="Try “black backpack” or “library”" />
        </div>
        <div className="stats-row">
          <div><strong>{activeCount}</strong><span>unclaimed items</span></div>
          <div><strong>{listedCount}</strong><span>reports listed</span></div>
          <div><strong>{pendingCount}</strong><span>claims in review</span></div>
          <div className="api-note">
            <span className="status-dot green" /> {apiError ? 'Demo fallback data' : stats ? 'Live MongoDB counts' : 'Loading counts'}
          </div>
        </div>
      </section>

      <section className="container catalog-section" id="catalog">
        <div className="catalog-header">
          <div><span className="kicker">02 / BROWSE</span><h2>Items waiting to go home</h2></div>
          <button type="button" onClick={() => fetchItems('', '')} className="text-link" style={{ background: 'none', borderTop: 0, borderLeft: 0, borderRight: 0 }}>
            View all <Icon name="arrow" />
          </button>
        </div>
        {loading ? (
          <div className="item-grid">
            {Array.from({ length: 6 }).map((_, i) => <div className="skeleton-card" key={i} />)}
          </div>
        ) : items.length === 0 ? (
          <div className="card empty-state">
            <div className="empty-state-icon">🔍</div>
            <h3 className="empty-state-title">No matching items</h3>
            <p className="empty-state-message">Try clearing your filter or reporting a missing item.</p>
            <Link to="/report" className="btn-primary">Report Missing Item</Link>
          </div>
        ) : (
          <div className="item-grid">
            {items.map((item, index) => (
              <div className={`item-reveal delay-${Math.min(index + 1, 5)}`} key={item._id}>
                <ItemCard item={item} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="container split-cta">
        <div className="cta-card cta-report">
          <div className="cta-noise" />
          <span className="kicker">CAN’T SEE IT?</span>
          <h3>Put a signal out<br />into the world.</h3>
          <p>Tell us what you lost. The right person may already be looking for you.</p>
          <Link to="/report" className="btn btn-light">Report lost item <Icon name="arrow" /></Link>
        </div>
        <div className="cta-card cta-track">
          <span className="kicker">ALREADY CLAIMED?</span>
          <h3>Keep an eye<br />on the trail.</h3>
          <p>Track your claim status with your reference number and unlock your pickup QR once approved.</p>
          <Link to="/track" className="btn btn-dark">Track a claim <Icon name="arrow" /></Link>
        </div>
      </section>
    </div>
  );
}
