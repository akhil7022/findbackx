import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function ClaimLookup() {
  const [token, setToken] = useState('');
  const navigate = useNavigate();

  const submit = (event) => {
    event.preventDefault();
    const value = token.trim();
    if (value) navigate(`/track/${encodeURIComponent(value)}`);
  };

  return (
    <main className="page-shell">
      <section className="surface-card form-card">
        <span className="eyebrow">Claim tracking</span>
        <h1>Track your claim status</h1>
        <p>
          Enter the claim reference number issued when you submitted your claim (for example, <code className="monospace">CLM-7K2M9P</code>).
          Once approved by staff, your pickup QR code will appear on your status page.
        </p>
        <form onSubmit={submit} className="stack-form">
          <label htmlFor="claim-reference">Claim reference number</label>
          <input
            id="claim-reference"
            className="form-input"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="e.g. CLM-7K2M9P"
            autocorrect="off"
            autocapitalize="characters"
            spellcheck={false}
            required
          />
          <button className="button button-primary" type="submit">View claim status</button>
        </form>
      </section>
    </main>
  );
}
