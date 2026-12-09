import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import { bestStreak, currentStreak, dayKey, trainingDays } from '../lib/streak';

export default function Streak() {
  const [days] = useState(trainingDays);
  const today = new Date();
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  const current = currentStreak(days, today);
  const doneToday = days.has(dayKey(today));
  const blanks = (month.getDay() + 6) % 7; // weeks start on Monday
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const title = month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const move = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));

  return (
    <section className="card streak" aria-label="Training streak">
      <div className="streak-summary">
        <h2>Your streak</h2>
        <div className="streak-count">
          <strong>{current}</strong>
          <span>{current === 1 ? 'day' : 'days'}</span>
        </div>
        <p>{doneToday ? 'Done for today. Come back tomorrow.' : current ? 'Train today to keep it going.' : 'Train today to start a streak.'}</p>
        <div className="streak-stats">
          <div><b>{bestStreak(days)}</b><small>Best streak</small></div>
          <div><b>{days.size}</b><small>Days trained</small></div>
        </div>
        <Link to="/training" className="btn primary">Train now</Link>
      </div>

      <div className="calendar">
        <div className="calendar-head">
          <button type="button" className="btn soft icon" aria-label="Previous month" onClick={() => move(-1)}><Icon name="prev" size={18} /></button>
          <b aria-live="polite">{title}</b>
          <button type="button" className="btn soft icon" aria-label="Next month" onClick={() => move(1)}><Icon name="next" size={18} /></button>
        </div>
        <div className="calendar-grid">
          {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => <small key={d}>{d}</small>)}
          {Array.from({ length: blanks }, (_, i) => <span key={`blank${i}`} />)}
          {Array.from({ length }, (_, i) => {
            const key = dayKey(new Date(month.getFullYear(), month.getMonth(), i + 1));
            const trained = days.has(key);
            return (
              <span key={key} className={`day${trained ? ' trained' : ''}${key === dayKey(today) ? ' today' : ''}`} aria-label={`${i + 1} ${title}${trained ? ', trained' : ''}`}>
                {i + 1}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}
