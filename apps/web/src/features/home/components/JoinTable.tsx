import { useState } from 'react';
import { navigate } from '@/shared/router';
import { Button, InputRow, Panel } from '@/shared/ui';

const CODE_LENGTH = 6;

/** Enter a table code to go to that table. */
export function JoinTable() {
  const [code, setCode] = useState('');
  const valid = code.trim().length === CODE_LENGTH;
  return (
    <Panel>
      <h2>Join a table</h2>
      <InputRow
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) navigate(`/t/${code.trim().toUpperCase()}`);
        }}
      >
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Table code, e.g. 9NKK3P"
          maxLength={CODE_LENGTH}
        />
        <Button variant="call" disabled={!valid}>
          Join
        </Button>
      </InputRow>
      <p className="u-muted">No account needed. You can join as a guest.</p>
    </Panel>
  );
}
