import { LinkButton } from '@/shared/ui';
import { useText } from '../messages';
import s from './NotFound.module.css';

/** Shown for any address the app does not know. */
export function NotFound() {
  const t = useText();
  return (
    <main className={s.page}>
      <p className={s.code}>404</p>
      <h1>{t('notFound.title')}</h1>
      <p className="u-muted">{t('notFound.text')}</p>
      <div className={s.back}>
        <LinkButton variant="gold" href="/">
          {t('notFound.back')}
        </LinkButton>
      </div>
    </main>
  );
}
