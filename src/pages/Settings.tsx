import { feedback } from '../lib/feedback';
import { useSeo } from '../lib/seo';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Board from '../components/Board';
import { startPosition } from '../lib/chess';
import { STRENGTH } from '../lib/engine';
import { EFFORT } from '../lib/review';
const REVIEW_DEPTH = { fast: EFFORT.fast.depth, normal: EFFORT.normal.depth, deep: EFFORT.deep.depth };
import { useAuth } from '../lib/auth';
import { useProfile } from '../lib/profile';
import { speak, voiceName, voiceSupported } from '../lib/voice';
import { useSettings } from '../lib/settings';

function Row({ label, hint, children, stack }: { label: string; hint?: string; children: ReactNode; stack?: boolean }) {
  return (
    <div className={`setting${stack ? ' stack' : ''}`}>
      <div>
        <strong>{label}</strong>
        {hint && <small>{hint}</small>}
      </div>
      {children}
    </div>
  );
}

function Choice<T extends string | number>({ label, value, options, onChange, wide }: {
  label: string; value: T; options: [T, string][]; onChange: (v: T) => void; wide?: boolean;
}) {
  return (
    <div className={`tabs choice${wide ? ' wide' : ''}`} role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>{text}</button>
      ))}
    </div>
  );
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" className="switch-toggle" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}>
      <span />
    </button>
  );
}

/** The one question asked when an account is made. */
function ProfileSection() {
  const { profile, save, missing } = useProfile();
  const [value, setValue] = useState<number | null>(null);
  const [note, setNote] = useState('');
  if (!profile) return <p className="hint">Loading…</p>;
  const shown = value ?? profile.engine_love ?? 5;
  return (
    <>
      {missing && <p className="hint">This is not set up on the server yet, so saving may fail.</p>}
      <Row label={`How much do you want to play like an engine? ${shown} / 10`} hint={note || '1 is hardly at all, 10 is as much as you can'}>
        <input aria-label="Play like an engine, 1 to 10" type="range" min={1} max={10} value={shown} onChange={(e) => { setValue(Number(e.target.value)); setNote(''); }} />
      </Row>
      <Row label="" hint="">
        <button type="button" className="btn primary" disabled={value === null} onClick={async () => { const problem = await save({ engine_love: shown }); setNote(problem ?? 'Saved.'); if (!problem) setValue(null); }}>Save</button>
      </Row>
    </>
  );
}

export default function Settings() {
  useSeo({ title: 'Settings | LineCheck.Com', path: '/', noindex: true });
  const { settings: s, update, reset } = useSettings();
  const { user, sync, signOut } = useAuth();
  const [message, setMessage] = useState('');

  return (
    <div className="settings">
      <h1>Settings</h1>

      <section className="card premium">
        <div>
          <h2>LineCheck Premium</h2>
          <p>Subscription plans are coming soon.</p>
        </div>
        <button type="button" className="btn gold" onClick={() => setMessage('Premium is not available yet.')}>Get Premium</button>
        <div role="status" className="status">{message}</div>
      </section>

      <section className="card">
        <h2>Appearance</h2>
        <Row label="Mode">
          <Choice label="Mode" value={s.theme} onChange={(theme) => update({ theme })} options={[['slate', 'Slate (default)'], ['forest', 'Dark Forest'], ['dark', 'Dark mode'], ['light', 'Light mode']]} />
        </Row>
        <Row label="Piece style" hint="Default is the clean, familiar set. Simple is flat.">
          <Choice label="Piece style" value={s.pieces} onChange={(pieces) => update({ pieces })} options={[['cburnett', 'Default'], ['simple', 'Simple']]} />
        </Row>
        <Row label="Voice over" hint={voiceSupported() ? (s.voice === 'off' ? 'The coach reads the questions and explanations aloud when this is on' : `Speaking with ${voiceName(s.voice) ?? 'your device voice'}`) : 'Your browser does not support spoken coaching'}>
          <Choice label="Voice over" value={s.voice} onChange={(voice) => { update({ voice }); if (voice !== 'off') speak('Find a better move for White. Take your time.', voice); }} options={[['off', 'Off'], ['a', 'Voice 1'], ['b', 'Voice 2']]} />
        </Row>
        <Row label="When you open a game" hint="Engine Training asks you for the best moves. Review only skips the questions.">
          <Choice label="When you open a game" value={s.flow} onChange={(flow) => update({ flow })} options={[['both', 'Training and review'], ['train', 'Engine Training only'], ['review', 'Review only']]} />
        </Row>
        <Row label="Board colours" hint="Works in every theme" stack>
          <Choice wide label="Board colours" value={s.board} onChange={(board) => update({ board })} options={[['grey', 'Grey and white'], ['green', 'Chess.com green'], ['mint', 'Light green and white'], ['soft', 'Soft brown (low contrast)'], ['classic', 'Classic'], ['walnut', 'Walnut'], ['honey', 'Honey']]} />
        </Row>
        <Row label="Piece colours" hint="Soft is pale and low contrast, easier on the eyes">
          <Choice label="Piece colours" value={s.tone} onChange={(tone) => update({ tone })} options={[['normal', 'Normal'], ['soft', 'Soft (eye friendly)']]} />
        </Row>
        <Row label="Board coordinates" hint="Show a–h and 1–8">
          <Toggle label="Board coordinates" on={s.coordinates} onChange={(coordinates) => update({ coordinates })} />
        </Row>
        <div className="board-preview">
          <Board position={startPosition()} label="Board preview" />
        </div>
      </section>

      <section className="card">
        <h2>Sound and touch</h2>
        <Row label="Move sounds">
          <Toggle label="Move sounds" on={s.sounds} onChange={(sounds) => update({ sounds })} />
        </Row>
        <Row label="Sound style" hint="Natural is wooden and soft. Classic is the simple beeps. A wrong move always gives a low buzz.">
          <Choice label="Sound style" value={s.soundStyle} onChange={(soundStyle) => { update({ soundStyle }); feedback('capture', { ...s, soundStyle }); }} options={[['natural', 'Natural'], ['classic', 'Classic']]} />
        </Row>
        <Row label="Vibration" hint="Works on most Android phones, not on iPhone or computers">
          <Toggle label="Vibration" on={s.haptics} onChange={(haptics) => update({ haptics })} />
        </Row>
      </section>

      <section className="card">
        <h2>Engine</h2>
        <p className="hint">Stockfish runs on your own device and is used on the Analysis Board and for game review.</p>
        <Row label="Engine lines">
          <Choice label="Engine lines" value={s.engineLines} onChange={(engineLines) => update({ engineLines })} options={[[1, '1'], [2, '2'], [3, '3']]} />
        </Row>
        <Row label="Analysis depth" hint={`Depth ${STRENGTH[s.strength].depth} when exploring, up to ${STRENGTH[s.strength].seconds} seconds per position. Game reviews use depth ${REVIEW_DEPTH[s.strength]}. Higher is stronger but slower.`}>
          <Choice label="Analysis strength" value={s.strength} onChange={(strength) => update({ strength })} options={[['fast', 'Fast'], ['normal', 'Normal (default)'], ['deep', 'Chess.com / Lichess level']]} />
        </Row>
      </section>

      <section className="card">
        <h2>Chess accounts</h2>
        <p className="hint">Your usernames fill in automatically on the home page.</p>
        <Row label="Chess.com">
          <input aria-label="Chess.com username" placeholder="Username" value={s.chesscom} onChange={(e) => update({ chesscom: e.target.value })} />
        </Row>
        <Row label="Lichess">
          <input aria-label="Lichess username" placeholder="Username" value={s.lichess} onChange={(e) => update({ lichess: e.target.value })} />
        </Row>
      </section>

      <section className="card">
        <h2>Account</h2>
        {user && <ProfileSection />}
        {user ? (
          <Row label={user.email ?? 'Signed in'} hint={sync === 'saving' ? 'Saving to your account…' : sync === 'saved' ? 'Saved to your account' : sync}>
            <button type="button" className="btn soft" onClick={signOut}>Sign out</button>
          </Row>
        ) : (
          <Row label="You are not signed in" hint="Sign in to keep your games, settings and streak on every device">
            <Link to="/login" className="btn primary">Sign in / Login</Link>
          </Row>
        )}
        <Row label="Reset settings" hint="Go back to the defaults">
          <button type="button" className="btn soft" onClick={reset}>Reset</button>
        </Row>
      </section>

      <p className="hint">
        <Link to="/privacy">Privacy Policy</Link> · <Link to="/terms">Terms</Link> · <Link to="/contact">Contact</Link>
      </p>
    </div>
  );
}
