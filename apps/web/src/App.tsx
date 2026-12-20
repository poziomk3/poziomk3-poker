import { useEffect, useState } from 'react';
import { type User, getMe, logout } from './api';
import { Home } from './Home';
import { TablePage } from './TablePage';
import { navigate, usePath } from './nav';

export function App() {
  const path = usePath();
  const [user, setUser] = useState<User | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getMe()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoaded(true));
  }, []);

  if (!loaded) return <div className="center muted">Loading…</div>;

  const match = /^\/t\/([A-Za-z0-9]{6})\/?$/.exec(path);
  return (
    <div className="app">
      <header className="topbar">
        <a href="/" onClick={(e) => (e.preventDefault(), navigate('/'))} className="brand">
          <img src="/brand/p3poker-logo.svg" alt="p3poker" width={116} height={32} />
        </a>
        <span className="spacer" />
        {user && (
          <span className="muted who">
            {user.name} <small>({user.kind === 'google' ? 'Google' : 'guest'})</small>
            <button className="link" onClick={() => logout().then(() => setUser(null))}>
              Sign out
            </button>
          </span>
        )}
      </header>
      {match ? <TablePage id={match[1]!.toUpperCase()} user={user} onUser={setUser} /> : <Home user={user} />}
    </div>
  );
}
