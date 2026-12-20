import { LinkButton } from '@/shared/ui';
import { ChipArt } from './ChipArt';
import { Layer, Scene } from './Scene';
import s from './DealBand.module.css';

/** The last thing on the page: one more way in, with chips drifting behind it. */
export function DealBand() {
  return (
    <Scene className={s.band}>
      <Layer speed={0.22} style={{ left: '6%', top: '18%' }}>
        <ChipArt color="#2c6fbb" size={84} className={s.chip} />
      </Layer>
      <Layer speed={-0.18} style={{ left: '15%', top: '58%' }} className={s.wide}>
        <ChipArt color="#c0392b" size={52} className={s.chip} />
      </Layer>
      <Layer speed={-0.26} style={{ right: '7%', top: '14%' }}>
        <ChipArt color="#e0a82e" size={76} className={s.chip} />
      </Layer>
      <Layer speed={0.16} style={{ right: '16%', top: '60%' }} className={s.wide}>
        <ChipArt color="#1f8a5b" size={58} className={s.chip} />
      </Layer>
      <div className={s.inner}>
        <h2>Your seat is waiting.</h2>
        <p>Make a table, share the link, and deal the first hand. It takes less time than finding the cards.</p>
        <LinkButton variant="gold" href="/#play">
          Start a table
        </LinkButton>
      </div>
    </Scene>
  );
}
