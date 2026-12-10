import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../../api/client.js';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalItems: 0,
    unclaimedItems: 0,
    returnedCount: 0,
    pendingClaims: 0,
    avgHours: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await apiClient.get('/api/admin/stats?range=30d');
        const data = response.data !== undefined ? response.data : response;
        setStats({
          totalItems: data.totalItems ?? 0,
          unclaimedItems: data.unclaimedItems ?? 0,
          returnedCount: data.returnedCount ?? data.claimedItems ?? 0,
          pendingClaims: data.pendingClaims ?? data.openClaims ?? 0,
          avgHours: data.avgHours ?? data.avgResponseHours ?? 0
        });
      } catch (err) {
        console.error('Error fetching stats:', err);
        setError(err.message || 'Unable to load dashboard stats');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const kpiItems = [
    { label: 'Total Items', value: stats.totalItems, icon: '📦', variant: 'primary' },
    { label: 'Unclaimed', value: stats.unclaimedItems, icon: '🔍', variant: 'warn' },
    { label: 'Claimed / Returned', value: stats.returnedCount, icon: '✅', variant: 'success' },
    { label: 'Pending Claims', value: stats.pendingClaims, icon: '⏳', variant: 'info' }
  ];

  return (
    <div className="page-wrapper">
      <div className="flex-between flex-wrap gap-m mb-xl">
        <div>
          <span className="eyebrow mb-xs">ADMIN CONSOLE</span>
          <h1 className="text-3xl font-bold mb-xs">Operations Overview</h1>
          <p className="text-muted text-base mb-0">
            {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </p>
        </div>
      </div>

      {error && (
        <div className="status-error mb-l" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid-stats mb-xl">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="stat-card skeleton" />
          ))}
        </div>
      ) : (
        <div className="grid-stats mb-xl">
          {kpiItems.map((kpi) => (
            <div key={kpi.label} className={`stat-card stat-card-${kpi.variant} text-center`}>
              <div className="text-3xl mb-xs" aria-hidden="true">{kpi.icon}</div>
              <div className="text-3xl font-bold mb-xs tabular-nums">{kpi.value}</div>
              <div className="text-muted text-sm">{kpi.label}</div>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-m flex-wrap">
        <Link to="/admin/items/new" className="btn-primary btn-lg">
          + New Item
        </Link>

        <Link
          to="/admin/claims"
          className={stats.pendingClaims > 0 ? 'btn-primary btn-lg' : 'btn-secondary btn-lg'}
        >
          🛡️ Review Claims {!loading && stats.pendingClaims > 0 && `(${stats.pendingClaims})`}
        </Link>

        <Link to="/admin/items" className="btn-secondary btn-lg">
          📦 Manage Items
        </Link>

        <Link to="/admin/scan" className="btn-secondary btn-lg">
          📷 Scan Pickup Pass
        </Link>

        <Link to="/admin/print" className="btn-secondary btn-lg">
          🏷️ Print Tags
        </Link>
      </div>
    </div>
  );
}