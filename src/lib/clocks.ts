/** Clock times kept in a PGN as {[%clk 0:09:58.7]}: Chess.com and Lichess both write them. Seconds left after each move. */
export function clocksFromPgn(pgn: string): number[] {
  const out: number[] = [];
  for (const m of pgn.matchAll(/\[%clk\s+(\d+):(\d{1,2}):(\d{1,2}(?:\.\d+)?)\]/g)) {
    out.push(Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]));
  }
  return out;
}

/** Starting time in seconds from the TimeControl tag, or null. */
export function baseSeconds(pgn: string): number | null {
  const m = pgn.match(/\[TimeControl\s+"(\d+)/);
  return m ? Number(m[1]) : null;
}

/** Seconds left for one side after `ply` half-moves, and the seconds that side spent on its latest move. */
export function clockAt(clocks: number[], ply: number, white: boolean, base: number | null) {
  let idx = -1;
  for (let i = Math.min(ply, clocks.length) - 1; i >= 0; i--) if ((i % 2 === 0) === white) { idx = i; break; }
  if (idx < 0) return { left: base, spent: null as number | null };
  const before = idx >= 2 ? clocks[idx - 2] : base;
  return { left: clocks[idx], spent: before == null ? null : Math.max(0, before - clocks[idx]) };
}

/** 1:05:09, 9:58, or 0:07.4 when the clock is nearly out. */
export function formatClock(seconds: number): string {
  const whole = Math.floor(seconds);
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = whole % 60;
  if (h) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  if (seconds < 10) return `${m}:${String(s).padStart(2, '0')}.${Math.floor((seconds - whole) * 10)}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}
