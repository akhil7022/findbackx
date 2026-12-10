import { useEffect, useState } from 'react';

export default function LoadingScreen({ onComplete }) {
  const [phase, setPhase] = useState('locating');

  useEffect(() => {
    const signalTimer = window.setTimeout(() => setPhase('locked'), 650);
    const exitTimer = window.setTimeout(onComplete, 1650);
    return () => {
      window.clearTimeout(signalTimer);
      window.clearTimeout(exitTimer);
    };
  }, [onComplete]);

  const locked = phase === 'locked';

  return (
    <div className={`boot-screen boot-${phase}`} role="status" aria-live="polite">
      <div className="boot-sky" aria-hidden="true" />
      <div className="boot-grid" aria-hidden="true" />
      <div className="boot-stage" aria-hidden="true">
        <div className="boot-globe">
          <div className="globe-lat lat-one" />
          <div className="globe-lat lat-two" />
          <div className="globe-long long-one" />
          <div className="globe-long long-two" />
          <div className="globe-land land-one" />
          <div className="globe-land land-two" />
          <span className="globe-pin"><span /></span>
        </div>
        <div className="boot-crosshair" />
      </div>
      <div className="boot-copy">
        <span className="boot-kicker">FINDBACK / NETWORK</span>
        <strong>{locked ? 'Signal locked' : 'Locating the signal'}</strong>
        <small>{locked ? 'Opening the recovery desk' : 'Checking the recovery network'}</small>
        <div className="boot-progress" aria-hidden="true"><i /></div>
      </div>
    </div>
  );
}
