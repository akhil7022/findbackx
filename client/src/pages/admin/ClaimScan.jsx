import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import apiClient from '../../api/client.js';
import StatusPill from '../../components/StatusPill.jsx';
import { getPhotoUrl } from '../../utils/itemImage.js';

export default function ClaimScan() {
  const { claimToken } = useParams();
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const [input, setInput] = useState('');
  const [cameraMessage, setCameraMessage] = useState('');
  const [state, setState] = useState({ loading: Boolean(claimToken), error: '', claim: null });
  const [returned, setReturned] = useState(false);

  useEffect(() => {
    if (!claimToken) {
      setState({ loading: false, error: '', claim: null });
      setReturned(false);
      return;
    }
    setState({ loading: true, error: '', claim: null });
    setReturned(false);
    apiClient
      .get(`/api/admin/claims/scan/${encodeURIComponent(claimToken)}`)
      .then((r) => setState({ loading: false, error: '', claim: r.claim || r.data?.claim }))
      .catch((e) => {
        if (e.error?.code === 'ALREADY_RETURNED' && e.claim) {
          setState({ loading: false, error: '', claim: e.claim });
          setReturned(true);
        } else {
          setState({
            loading: false,
            error: e.message || e.error?.message || 'Unable to verify this claim.',
            claim: null
          });
        }
      });
  }, [claimToken]);

  useEffect(() => {
    if (claimToken || state.claim) return;
    if (!navigator.mediaDevices?.getUserMedia || !('BarcodeDetector' in window)) {
      setCameraMessage('Camera QR scanning is not supported in this browser. Enter the claim reference number below or scan with a mobile camera.');
      return;
    }
    let stream;
    let active = true;
    const detector = new window.BarcodeDetector({ formats: ['qr_code'] });

    const scan = async () => {
      if (!active) return;
      if (!videoRef.current || videoRef.current.readyState < 2) {
        requestAnimationFrame(scan);
        return;
      }
      try {
        const codes = await detector.detect(videoRef.current);
        const value = codes[0]?.rawValue;
        if (value) {
          const match = value.match(/\/admin\/scan\/([^/?#]+)/);
          const token = match ? decodeURIComponent(match[1]) : value.trim();
          active = false;
          navigate(`/admin/scan/${encodeURIComponent(token)}`);
          return;
        }
      } catch {
        // Ignore transient detector frame errors
      }
      if (active) requestAnimationFrame(scan);
    };

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then((media) => {
        stream = media;
        if (videoRef.current) videoRef.current.srcObject = media;
        return videoRef.current?.play();
      })
      .then(() => {
        if (active) scan();
      })
      .catch(() => setCameraMessage('Camera unavailable. Enter the claim reference number below.'));

    return () => {
      active = false;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [claimToken, state.claim, navigate]);

  const markReturned = async () => {
    try {
      await apiClient.post(`/api/admin/items/${state.claim.item.id}/close`, {
        returnedTo: state.claim.claimant.name,
        note: `Collected against approved claim ${state.claim.referenceNumber || state.claim.id}`
      });
      setReturned(true);
    } catch (e) {
      alert(e.message || 'Could not record return');
    }
  };

  if (!claimToken) {
    return (
      <main className="page-wrapper">
        <section className="surface-card claim-scan-card">
          <span className="eyebrow">Admin · QR scanner</span>
          <h1>Scan an approved collection pass</h1>
          <p>Allow camera access and hold the claimant’s QR code inside the frame, or enter their claim reference number.</p>
          <video ref={videoRef} className="claim-camera" muted playsInline />
          <p className="text-muted text-sm">{cameraMessage || 'Camera ready when permission is granted.'}</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const val = input.trim();
              if (!val) return;
              const match = val.match(/\/admin\/scan\/([^/?#]+)/);
              const ref = match ? decodeURIComponent(match[1]) : val;
              navigate(`/admin/scan/${encodeURIComponent(ref)}`);
            }}
          >
            <label htmlFor="claim-ref" className="form-label">Claim reference number</label>
            <div className="claim-scan-input">
              <input
                id="claim-ref"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="e.g. CLM-7K2M9P or QR URL"
                className="form-input"
              />
              <button type="submit" className="btn-primary">Verify</button>
            </div>
          </form>
          <p className="mt-m mb-0"><Link to="/admin/claims" className="text-link">Back to claims</Link></p>
        </section>
      </main>
    );
  }

  if (state.loading) {
    return (
      <main className="page-wrapper">
        <section className="surface-card claim-scan-card empty-state">
          <div className="spinner" />
          <p>Verifying claim pass…</p>
        </section>
      </main>
    );
  }

  if (state.error) {
    return (
      <main className="page-wrapper">
        <section className="surface-card claim-scan-card">
          <span className="eyebrow">Admin · Verification</span>
          <h1>Pass could not be verified</h1>
          <p className="status-error">{state.error}</p>
          <div className="flex gap-s flex-wrap">
            <Link to="/admin/scan" className="btn-primary">Open scanner</Link>
            <Link to="/admin/claims" className="btn-secondary">Back to claims</Link>
          </div>
        </section>
      </main>
    );
  }

  const { claim } = state;
  const refNumber = claim.referenceNumber || claim.claimToken || claimToken;

  return (
    <main className="page-wrapper">
      <section className="surface-card claim-scan-card">
        <span className="eyebrow">Admin · verified collection</span>
        <div className="flex items-center gap-s flex-wrap mt-s">
          <StatusPill status={returned ? 'returned' : 'approved'} size="large" />
          <span className="badge badge-neutral monospace">{refNumber}</span>
        </div>
        <h1>{returned ? 'Return recorded' : 'Claim approved'}</h1>
        <p>
          {returned
            ? 'This item has been marked as returned and the claimant’s reference status is now Returned.'
            : 'Match the claimant and item before handing it over.'}
        </p>

        <dl className="detail-list">
          <div><dt>Reference</dt><dd className="monospace">{refNumber}</dd></div>
          <div><dt>Item</dt><dd>{claim.item.title}</dd></div>
          <div><dt>Item code</dt><dd className="monospace">{claim.item.code}</dd></div>
          <div><dt>Stored at</dt><dd>{claim.item.storageLocation || claim.item.location || 'Not specified'}</dd></div>
          <div><dt>Claimant</dt><dd>{claim.claimant.name}</dd></div>
          <div><dt>Contact</dt><dd>{claim.claimant.email}{claim.claimant.phone ? ` · ${claim.claimant.phone}` : ''}</dd></div>
        </dl>

        {claim.item.photos?.[0]?.gridFsId && (
          <img
            className="scan-item-photo"
            src={getPhotoUrl(claim.item.photos[0].gridFsId)}
            alt={claim.item.title}
          />
        )}

        <div className="flex gap-m flex-wrap items-center">
          {!returned && (
            <button type="button" className="btn-primary btn-lg" onClick={markReturned}>
              Confirm handover / mark returned
            </button>
          )}
          <Link to="/admin/scan" className="btn-secondary">Scan another pass</Link>
          <Link to="/admin/claims" className="btn-outline">Back to review claims</Link>
        </div>
      </section>
    </main>
  );
}
