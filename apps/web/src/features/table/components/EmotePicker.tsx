import { type EmoteId } from '@poker/table';
import { cx } from '@/shared/lib';
import { GROUPS, LOOKS, emotesIn } from '../lib/emotes';
import s from './Emote.module.css';

interface Props {
  onPick: (id: EmoteId) => void;
  /** Sent one a moment ago: the buttons wait so nobody can flood the table. */
  cooling: boolean;
}

/** The emotes to choose from, in groups. */
export function EmotePicker({ onPick, cooling }: Props) {
  return (
    <div className={s.picker}>
      {GROUPS.map((group) => (
        <section key={group.id} className={cx(group.id === 'ice' && s.ice)}>
          <h3 className={s.groupTitle}>{group.title}</h3>
          <div className={s.grid}>
            {emotesIn(group.id).map((e) => (
              <button
                key={e.id}
                type="button"
                className={s.pick}
                title={e.label}
                aria-label={e.label}
                disabled={cooling}
                onClick={() => onPick(e.id)}
              >
                {LOOKS[e.id].glyph}
              </button>
            ))}
          </div>
        </section>
      ))}
      {cooling && <p className={s.cooling}>Wait a moment before the next one</p>}
    </div>
  );
}
