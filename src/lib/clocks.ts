/** Clock times kept in a PGN as {[%clk 0:09:58.7]}: Chess.com and Lichess both write them. Seconds left after each move. */
export function clocksFromPgn(pgn: string): number[] {
  const out: number[] = [];
  for (const m of pgn.matchAll(/\[%clk\s+(\d+):(\d{1,2}):(\d{1,2}(?:\.\d+)?)\]/g)) {
    out.push(Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]));
  }
  return out;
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
