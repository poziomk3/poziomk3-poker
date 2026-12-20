import { type EmoteId } from '@poker/table';
import { GROUPS, LOOKS, emotesIn } from '../lib/emotes';
import { useText } from '../messages';
import s from './Emote.module.css';

interface Props {
  onPick: (id: EmoteId) => void;
  /** Sent one a moment ago: the buttons wait so nobody can flood the table. */
  cooling: boolean;
}

/** The emotes to choose from, in groups. */
export function EmotePicker({ onPick, cooling }: Props) {
  const t = useText();
  return (
    <div className={s.picker}>
      {GROUPS.map((group) => (
        <section key={group.id}>
          <h3 className={s.groupTitle}>{t(`emote.group.${group.id}`)}</h3>
          <div className={s.grid}>
            {emotesIn(group.id).map((e) => (
              <button
                key={e.id}
                type="button"
                className={s.pick}
                title={t(`emote.${e.id}`)}
                aria-label={t(`emote.${e.id}`)}
                disabled={cooling}
                onClick={() => onPick(e.id)}
              >
                {LOOKS[e.id].glyph}
              </button>
            ))}
          </div>
        </section>
      ))}
      {cooling && <p className={s.cooling}>{t('emote.cooling')}</p>}
    </div>
  );
}
