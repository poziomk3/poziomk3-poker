import { type ChangeEvent, useRef } from 'react';
import type { AvatarMode, Profile } from '@/shared/api';
import { Button } from '@/shared/ui';
import { pictureOptions } from '../lib/pictureOptions';
import { useText } from '../messages';
import s from './Account.module.css';

interface Props {
  profile: Profile;
  busy: boolean;
  onChoose: (mode: AvatarMode) => void;
  onUpload: (file: File) => void;
  onRemove: () => void;
}

/** Pick which picture is yours: your Google photo, one you upload, or a generated one. */
export function AvatarChooser({ profile, busy, onChoose, onUpload, onRemove }: Props) {
  const t = useText();
  const file = useRef<HTMLInputElement>(null);
  const picked = (e: ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0];
    e.target.value = ''; // so choosing the same file again still counts
    if (chosen) onUpload(chosen);
  };
  return (
    <fieldset className={s.chooser} disabled={busy}>
      <legend>{t('picture.legend')}</legend>
      {pictureOptions(profile, t).map((o) => (
        <label key={o.mode} className={s.option} data-disabled={!o.available || undefined}>
          <input
            type="radio"
            name="picture"
            checked={profile.avatarMode === o.mode}
            disabled={!o.available}
            onChange={() => onChoose(o.mode)}
          />
          <span>
            <strong>{o.label}</strong>
            <small className="u-muted">{o.hint}</small>
          </span>
        </label>
      ))}
      <div className={s.upload}>
        <input ref={file} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={picked} />
        <Button variant="call" type="button" onClick={() => file.current?.click()}>
          {profile.hasUpload ? t('upload.another') : t('upload.first')}
        </Button>
        {profile.hasUpload && (
          <Button variant="link" type="button" onClick={onRemove}>
            {t('upload.remove')}
          </Button>
        )}
        <small className="u-muted">{t('upload.note')}</small>
      </div>
    </fieldset>
  );
}
