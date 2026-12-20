import { useEffect, useState } from 'react';
import { type User, getMe, logout } from '@/shared/api';
import { useLocation } from '@/shared/router';
import { Account } from '@/features/account';
import { Home } from '@/features/home';
import { YourTables, useYourTables } from '@/features/mytables';
import { Trainer } from '@/features/trainer';
import { Footer } from './Footer';
import { useText } from './messages';
import { NotFound } from './pages/NotFound';
import { TablePage } from './pages/TablePage';
import { TopBar } from './TopBar';
import { hasFooter, matchRoute } from './routes';
import s from './App.module.css';

/** The shell: top bar plus whichever page the URL selects. Owns the signed-in user. */
export function App() {
  const t = useText();
  const where = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [loaded, setLoaded] = useState(false);
  const { tables, forgetTable } = useYourTables(where.path);

  useEffect(() => {
    getMe()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoaded(true));
  }, []);

  // A link such as /#faq scrolls to that part of the page once the page is there.
  useEffect(() => {
    if (!loaded || !where.hash) return;
    const timer = setTimeout(() => document.getElementById(where.hash.slice(1))?.scrollIntoView(), 0);
    return () => clearTimeout(timer);
  }, [loaded, where]);

  if (!loaded) return <div className="u-center u-muted">{t('table.loading')}</div>;

  const route = matchRoute(where.path);
  const page =
    route.page === 'table' ? (
      <TablePage id={route.id} user={user} onUser={setUser} />
    ) : route.page === 'home' ? (
      <Home user={user} yourTables={<YourTables tables={tables} onForget={forgetTable} />} />
    ) : route.page === 'trainer' ? (
      <Trainer tool={route.tool} />
    ) : route.page === 'account' ? (
      <Account user={user} onUser={setUser} />
    ) : (
      <NotFound />
    );
  return (
    <div className={s.app}>
      <TopBar
        user={user}
        returnTo={where.path}
        tableCount={tables.length}
        onSignOut={() => logout().then(() => setUser(null))}
      />
      {hasFooter(route) ? (
        <div className={s.scroll}>
          <div className={s.content}>{page}</div>
          <Footer />
        </div>
      ) : (
        page
      )}
    </div>
  );
}
