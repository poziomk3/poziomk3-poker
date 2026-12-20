import { useEffect, useState } from 'react';
import type { Action } from '@poker/engine';
import type { User } from '@/shared/api';
import { getVolume, isMuted, setMuted, setVolume, sounds, unlockAudio } from '@/shared/audio';
import { cx } from '@/shared/lib';
import { navigate } from '@/shared/router';
import { Controls, Felt, Lobby, useGameSounds, useNow, useTable, useTurnTicks } from '@/features/table';
import { History } from '@/features/history';
import { HostPanel } from '@/features/host';
import { ReviewPanel, useReview, useReviewPreference } from '@/features/review';
import { TableHeader } from './TableHeader';
import s from './TablePage.module.css';

type Drawer = 'host' | 'history' | null;

/** A table you are connected to: header, lobby or felt + controls, and the side drawers. */
export function LiveTable({ id, user }: { id: string; user: User }) {
  const { view, error, connected, send, history, review } = useTable(id, true);
  const [reviewOn, setReviewOn] = useReviewPreference();
  const rv = useReview(view, connected, send, review, reviewOn);
  const [drawer, setDrawer] = useState<Drawer>(null);
  const [muted, setMutedState] = useState(isMuted());
  const [volume, setVolumeState] = useState(getVolume());
  const now = useNow(!!view?.deadline);
  useGameSounds(view);
  useTurnTicks(view, now);

  // Browsers only allow audio after a gesture.
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  const handNumber = view?.handNumber;
  const hasResult = !!view?.result;
  useEffect(() => {
    if (drawer === 'history' && connected) send({ t: 'history' });
  }, [drawer, connected, handNumber, hasResult, send]);

  if (!view) return <div className="u-center u-muted">{connected ? 'Loading table…' : 'Connecting…'}</div>;

  const link = `${location.origin}/t/${id}`;
  const isHost = view.hostId === user.id;
  const toggleDrawer = (d: Exclude<Drawer, null>) => setDrawer(drawer === d ? null : d);

  const onReviewClick = () => {
    if (!reviewOn) setReviewOn(true);
    else if (rv.result) rv.setOpen(!rv.open);
    else setReviewOn(false);
  };

  return (
    <main className={s.tablePage}>
      <TableHeader
        id={id}
        view={view}
        connected={connected}
        link={link}
        isHost={isHost}
        muted={muted}
        volume={volume}
        onToggleMute={() => {
          setMuted(!muted);
          setMutedState(!muted);
          if (muted) sounds.chips();
        }}
        onVolume={(v) => {
          setVolume(v);
          setVolumeState(v);
          // Dragging the slider up is a clear wish to hear things again.
          if (v > 0 && muted) {
            setMuted(false);
            setMutedState(false);
          }
        }}
        onVolumeCommit={() => sounds.chips()}
        onHost={() => toggleDrawer('host')}
        onHistory={() => toggleDrawer('history')}
        review={{ label: !reviewOn ? 'Review: off' : rv.pending ? 'Review…' : 'Review', onClick: onReviewClick }}
        onLeave={() => (send({ t: 'leave' }), navigate('/'))}
      />

      <div className={s.tableBody}>
        {view.phase === 'lobby' ? (
          <Lobby view={view} userName={user.name} isHost={isHost} send={send} link={link} />
        ) : (
          <>
            <Felt view={view} onSit={(seat) => send({ t: 'join', name: user.name, seat })} />
            <Controls
              view={view}
              onAction={(action: Action) => send({ t: 'action', action })}
              onRebuy={() => send({ t: 'rebuy' })}
              onShow={(cards) => send({ t: 'show', cards })}
            />
          </>
        )}
        {drawer === 'host' && isHost && <HostPanel view={view} send={send} onClose={() => setDrawer(null)} />}
        {drawer === 'history' && <History hands={history} onClose={() => setDrawer(null)} />}
        {reviewOn && rv.open && rv.result && drawer === null && (
          <ReviewPanel
            number={rv.result.number}
            review={rv.result.review}
            onClose={() => rv.setOpen(false)}
            onDisable={() => setReviewOn(false)}
          />
        )}
      </div>
      {error && <div className={cx('u-slide-in', s.toast)}>{error}</div>}
    </main>
  );
}
