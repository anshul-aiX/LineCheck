import { markUsed } from './used';
import { clocksFromPgn } from './clocks';
import { notifyChange } from './sync';
import { Chess } from 'chess.js';
import { newGame, type Game } from './tree';
import type { Color } from './chess';

export interface GameRecord {
  id: string;
  source: 'pgn' | 'chesscom' | 'lichess';
  white: string;
  black: string;
  /** "1-0", "0-1", "1/2-1/2" or "*". */
  result: string;
  date: string;
  time: string;
  pgn: string;
  /** Which side the searched player had. */
  you?: Color;
}

export const SOURCE_NAME = { pgn: 'PGN', chesscom: 'Chess.com', lichess: 'Lichess' };

// ---- PGN ----

function read(pgn: string): Chess {
  const chess = new Chess();
  chess.loadPgn(pgn.trim());
  return chess;
}

/** The moves of a PGN as a move tree, positioned at the start. */
export function treeFromPgn(pgn: string): Game {
  const history = read(pgn).history({ verbose: true });
  if (!history.length) throw new Error('No moves found.');
  const game = newGame(history[0].before);
  const clocks = clocksFromPgn(pgn);
  history.forEach((move, i) => {
    game.nodes[i].children.push(i + 1);
    game.nodes.push({ id: i + 1, parent: i, children: [], fen: move.after, san: move.san, from: move.from, to: move.to, ...(clocks[i] !== undefined ? { clock: clocks[i] } : {}) });
  });
  return game;
}

export function recordFromPgn(text: string): GameRecord {
  // Several games pasted together: take the first.
  const pgn = text.trim().split(/\n\s*\n(?=\[Event )/)[0];
  treeFromPgn(pgn); // throws if it cannot be played
  const headers = read(pgn).getHeaders();
  const tag = (name: string, fallback: string) => {
    const value = headers[name];
    return value && !value.startsWith('?') ? value : fallback;
  };
  return {
    id: `pgn-${hash(pgn)}`,
    source: 'pgn',
    white: tag('White', 'Player 1'),
    black: tag('Black', 'Player 2'),
    result: tag('Result', '*'),
    date: tag('Date', '').replace(/\.\?\?/g, ''),
    time: tag('TimeControl', '').replace('-', ''),
    pgn,
  };
}

function hash(text: string): string {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

// ---- The game being looked at, and saved games (kept in this browser) ----

const CURRENT = 'linecheck.current';
const TREE = 'linecheck.analysis';
const SAVED = 'linecheck.saved';
const memory = new Map<string, string>(); // used if the browser blocks storage

function get<T>(store: () => Storage, key: string): T | null {
  try {
    return JSON.parse(store().getItem(key) ?? memory.get(key) ?? 'null') as T | null;
  } catch {
    return JSON.parse(memory.get(key) ?? 'null') as T | null;
  }
}

function put(store: () => Storage, key: string, value: unknown) {
  const text = JSON.stringify(value);
  try {
    store().setItem(key, text);
    memory.delete(key);
  } catch {
    memory.set(key, text);
  }
}

const session = () => sessionStorage;
const local = () => localStorage;

export const currentGame = () => get<GameRecord>(session, CURRENT);
export const clearCurrent = () => put(session, CURRENT, null);
export const loadTree = () => get<Game>(session, TREE);
export const saveTree = (game: Game) => put(session, TREE, game);

/** Puts a game on the Analysis Board and in the training pages. */
export function openGame(record: GameRecord) {
  markUsed();
  saveTree(treeFromPgn(record.pgn));
  put(session, CURRENT, record);
}

export const savedGames = () => get<GameRecord[]>(local, SAVED) ?? [];

export function setSavedGames(list: GameRecord[]) {
  put(local, SAVED, list);
}

export function saveGame(record: GameRecord) {
  put(local, SAVED, [record, ...savedGames().filter((g) => g.id !== record.id)]);
  notifyChange();
}

export function removeGame(id: string) {
  put(local, SAVED, savedGames().filter((g) => g.id !== id));
  notifyChange();
}

/** The game to train on: the loaded one, or else the moves made on the Analysis Board. */
export function loadedLine() {
  const record = currentGame();
  let nodes;
  try {
    nodes = record ? treeFromPgn(record.pgn).nodes : loadTree()?.nodes;
  } catch {
    nodes = undefined;
  }
  const moves: string[] = [];
  let node = nodes?.[0];
  while (node?.children.length) {
    node = nodes![node.children[0]];
    // The promotion piece is only recorded in the move's notation.
    const promotion = node.san.match(/=([QRBN])/)?.[1].toLowerCase() ?? '';
    moves.push(node.from + node.to + promotion);
  }
  return { record, rootFen: nodes?.[0].fen ?? '', moves };
}
