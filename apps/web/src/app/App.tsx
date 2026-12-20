import { useEffect, useState } from 'react';
import { type User, getMe, logout } from '@/shared/api';
import { navigate, usePath } from '@/shared/router';
import { cx } from '@/shared/lib';
import { Button } from '@/shared/ui';
import { Home } from '@/features/home';
import { TablePage } from './pages/TablePage';
import s from './App.module.css';

const TABLE_PATH = /^\/t\/([A-Za-z0-9]{6})\/?$/;

/** The shell: top bar plus whichever page the URL selects. Owns the signed-in user. */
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

  if (!loaded) return <div className="u-center u-muted">Loading…</div>;

  const match = TABLE_PATH.exec(path);
  return (
    <div className={s.app}>
      <header className={s.topbar}>
        <a href="/" onClick={(e) => (e.preventDefault(), navigate('/'))} className={s.brand}>
          <img src="/brand/p3poker-logo.svg" alt="p3poker" width={116} height={32} />
        </a>
        <span className="u-spacer" />
        {user && (
          <span className={cx('u-muted', s.who)}>
            {user.name} <small>({user.kind === 'google' ? 'Google' : 'guest'})</small>
            <Button variant="link" onClick={() => logout().then(() => setUser(null))}>
              Sign out
            </Button>
          </span>
        )}
      </header>
      {match ? <TablePage id={match[1]!.toUpperCase()} user={user} onUser={setUser} /> : <Home user={user} />}
    </div>
  );
}
