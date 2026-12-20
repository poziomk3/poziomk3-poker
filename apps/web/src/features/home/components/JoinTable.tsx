import { useState } from 'react';
import { navigate } from '@/shared/router';
import { Button, InputRow, Panel } from '@/shared/ui';
import { useText } from '../messages';

const CODE_LENGTH = 6;

/** Enter a table code to go to that table. */
export function JoinTable() {
  const t = useText();
  const [code, setCode] = useState('');
  const valid = code.trim().length === CODE_LENGTH;
  return (
    <Panel>
      <h2>{t('play.join.title')}</h2>
      <InputRow
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) navigate(`/t/${code.trim().toUpperCase()}`);
        }}
      >
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder={t('play.join.placeholder')}
          maxLength={CODE_LENGTH}
        />
        <Button variant="call" disabled={!valid}>
          {t('play.join.submit')}
        </Button>
      </InputRow>
      <p className="u-muted">{t('play.join.hint')}</p>
    </Panel>
  );
}
