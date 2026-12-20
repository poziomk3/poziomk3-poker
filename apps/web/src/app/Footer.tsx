import { Link } from '@/shared/router';
import { useText } from './messages';
import s from './Footer.module.css';

/** The bottom of every page except a table. */
export function Footer() {
  const t = useText();
  return (
    <footer className={s.footer}>
      <div className={s.inner}>
        <div className={s.about}>
          <img src="/brand/p3poker-logo.svg" alt="p3poker" width={104} height={28} />
          <p>{t('footer.about')}</p>
        </div>
        <nav className={s.col} aria-label={t('footer.play')}>
          <h2>{t('footer.play')}</h2>
          <Link href="/#play">{t('footer.create')}</Link>
          <Link href="/#play">{t('footer.join')}</Link>
          <Link href="/#features">{t('footer.features')}</Link>
        </nav>
        <nav className={s.col} aria-label={t('footer.learn')}>
          <h2>{t('footer.learn')}</h2>
          <Link href="/#trainer">{t('footer.trainer')}</Link>
          <Link href="/#how-it-works">{t('footer.how')}</Link>
          <Link href="/#faq">{t('footer.faq')}</Link>
        </nav>
        <nav className={s.col} aria-label={t('footer.you')}>
          <h2>{t('footer.you')}</h2>
          <Link href="/account">{t('footer.account')}</Link>
        </nav>
      </div>
      <p className={s.fine}>{t('footer.fine', { year: String(new Date().getFullYear()) })}</p>
    </footer>
  );
}
