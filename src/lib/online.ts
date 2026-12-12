import type { GameRecord } from './games';

export type Site = 'chesscom' | 'lichess';

export interface Page {
  games: GameRecord[];
  /** Call to get older games. Absent when there are none. */
  more?: () => Promise<Page>;
}

/** Optional date limits, in milliseconds. */
export interface Range {
  from?: number;
  to?: number;
}

const SIZE = 20;
const day = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

async function request(url: string, accept: string): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url, { headers: { Accept: accept } });
  } catch {
    throw new Error('Could not connect. Check your internet and try again.');
  }
  if (response.status === 404) throw new Error('No player found with that username.');
  if (response.status === 429) throw new Error('Too many requests. Wait a minute and try again.');
  if (!response.ok) throw new Error('The chess site did not respond properly. Try again later.');
  return response;
}

// ---- Chess.com: games are grouped by month ----

interface ChessComGame {
  url: string;
  pgn?: string;
  rules: string;
  time_control: string;
  end_time: number;
  white: { username: string; result: string };
  black: { username: string; result: string };
}

const DRAWS = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'];

function timeControl(raw: string): string {
  if (raw.includes('/')) return 'Daily';
  const [base, extra = '0'] = raw.split('+');
  const minutes = Number(base) / 60;
  return `${Number.isInteger(minutes) ? minutes : minutes.toFixed(1)}+${extra}`;
}

function fromChessCom(game: ChessComGame, user: string): GameRecord {
  return {
    id: game.url,
    source: 'chesscom',
    white: game.white.username,
    black: game.black.username,
    result: game.white.result === 'win' ? '1-0' : game.black.result === 'win' ? '0-1' : DRAWS.includes(game.white.result) ? '1/2-1/2' : '*',
    date: day(game.end_time * 1000),
    time: timeControl(game.time_control),
    pgn: game.pgn!,
    you: game.black.username.toLowerCase() === user.toLowerCase() ? 'b' : 'w',
  };
}

async function chessCom(user: string, { from = 0, to = Infinity }: Range): Promise<Page> {
  const base = `https://api.chess.com/pub/player/${encodeURIComponent(user.toLowerCase())}/games`;
  const list = (await (await request(`${base}/archives`, 'application/json')).json()) as { archives: string[] };
  // Only download the months that overlap the dates (a day or two spare for time zones).
  const spare = 2 * 86_400_000;
  const archives = list.archives.filter((url) => {
    const [year, month] = url.split('/').slice(-2).map(Number);
    return Date.UTC(year, month - 1, 1) <= to + spare && Date.UTC(year, month, 1) >= from - spare;
  });
  const inRange = (g: ChessComGame) => g.end_time * 1000 >= from && g.end_time * 1000 <= to;

  const page = async (month: number, waiting: GameRecord[]): Promise<Page> => {
    const games = [...waiting];
    let next = month;
    while (games.length < SIZE && next >= 0) {
      const data = (await (await request(archives[next], 'application/json')).json()) as { games: ChessComGame[] };
      next--;
      games.push(...data.games.filter((g) => g.pgn && g.rules === 'chess' && inRange(g)).reverse().map((g) => fromChessCom(g, user)));
    }
    const rest = games.slice(SIZE);
    return {
      games: games.slice(0, SIZE),
      more: rest.length || next >= 0 ? () => page(next, rest) : undefined,
    };
  };

  return page(archives.length - 1, []);
}

// ---- Lichess: one JSON game per line ----

interface LichessPlayer {
  user?: { name: string };
  aiLevel?: number;
}
interface LichessGame {
  id: string;
  variant: string;
  createdAt: number;
  status: string;
  winner?: 'white' | 'black';
  speed: string;
  clock?: { initial: number; increment: number };
  players: { white: LichessPlayer; black: LichessPlayer };
  pgn?: string;
}

const lichessName = (p: LichessPlayer) => p.user?.name ?? (p.aiLevel ? `Stockfish level ${p.aiLevel}` : 'Anonymous');

async function lichess(user: string, range: Range): Promise<Page> {
  const query = new URLSearchParams({ max: String(SIZE), pgnInJson: 'true', clocks: 'true' });
  if (range.from) query.set('since', String(range.from));
  if (range.to) query.set('until', String(range.to));
  const response = await request(`https://lichess.org/api/games/user/${encodeURIComponent(user)}?${query}`, 'application/x-ndjson');
  const all = (await response.text()).split('\n').filter(Boolean).map((line) => JSON.parse(line) as LichessGame);

  const games = all
    .filter((g) => g.pgn && (g.variant === 'standard' || g.variant === 'fromPosition'))
    .map((g): GameRecord => ({
      id: `https://lichess.org/${g.id}`,
      source: 'lichess',
      white: lichessName(g.players.white),
      black: lichessName(g.players.black),
      result: g.winner === 'white' ? '1-0' : g.winner === 'black' ? '0-1' : ['draw', 'stalemate', 'outoftime'].includes(g.status) ? '1/2-1/2' : '*',
      date: day(g.createdAt),
      time: g.clock ? `${g.clock.initial / 60}+${g.clock.increment}` : g.speed === 'correspondence' ? 'Daily' : '',
      pgn: g.pgn!,
      you: lichessName(g.players.black).toLowerCase() === user.toLowerCase() ? 'b' : 'w',
    }));

  const oldest = all.at(-1)?.createdAt;
  return { games, more: all.length === SIZE && oldest ? () => lichess(user, { ...range, to: oldest - 1 }) : undefined };
}

export const fetchGames = (site: Site, user: string, range: Range = {}): Promise<Page> =>
  site === 'chesscom' ? chessCom(user, range) : lichess(user, range);
