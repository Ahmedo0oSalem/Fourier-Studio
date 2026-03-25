import { useEffect, useState } from 'react';
import { Activity, GitMerge, Waves, AlertCircle } from 'lucide-react';
import useStore from '@/store/useStore';
import './NavBar.css';

export default function NavBar() {
  const { mode, setMode } = useStore();
  const [backendOk, setBackendOk] = useState(null); // null=checking, true=ok, false=error

  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch('/health');
        setBackendOk(res.ok);
      } catch {
        setBackendOk(false);
      }
    };
    check();
    const id = setInterval(check, 15000);
    return () => clearInterval(id);
  }, []);

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <div className="navbar-logo">
          <Waves size={18} className="logo-icon" />
        </div>
        <span className="navbar-title">
          FT<span className="navbar-title-accent">LAB</span>
        </span>
        <span className="navbar-version badge badge-cyan">v1.0</span>
      </div>

      <div className="navbar-tabs">
        <button
          className={`nav-tab ${mode === 'mixer' ? 'nav-tab-active' : ''}`}
          onClick={() => setMode('mixer')}
        >
          <GitMerge size={13} />
          Mixer
        </button>
        <button
          className={`nav-tab ${mode === 'emphasizer' ? 'nav-tab-active' : ''}`}
          onClick={() => setMode('emphasizer')}
        >
          <Activity size={13} />
          Emphasizer
        </button>
      </div>

      <div className="navbar-right">
        {backendOk === null && (
          <>
            <div className="status-dot status-checking pulse" />
            <span className="text-xs status-text">Connecting…</span>
          </>
        )}
        {backendOk === true && (
          <>
            <div className="status-dot status-ok pulse" />
            <span className="text-xs status-text">Backend Online</span>
          </>
        )}
        {backendOk === false && (
          <>
            <AlertCircle size={12} style={{ color: 'var(--red)' }} />
            <span className="text-xs status-text status-error">
              Backend Offline — start uvicorn on :8000
            </span>
          </>
        )}
      </div>
    </nav>
  );
}
