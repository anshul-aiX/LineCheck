import { useEffect, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Settings } from './settings';

export const STRENGTH: Record<Settings['strength'], { depth: number; seconds: number }> = {
  fast: { depth: 14, seconds: 3 },
  normal: { depth: 18, seconds: 10 },
  deep: { depth: 24, seconds: 30 },
};

export interface Line {
  /** Centipawns or moves to mate, always from White's side. */
  score: number;
  mate: boolean;
  /** First move, e.g. "e2e4". */
  first: string;
  text: string;
}

export interface Analysis {
  fen: string;
  depth: number;
  lines: Line[];
  done: boolean;
}

export interface Request {
  fen: string;
  /** Start position and moves played, so the engine knows about repetitions. */
  rootFen: string;
  moves: string[];
  lines: number;
  strength: Settings['strength'];
}

export async function workerUrl(): Promise<string> {
  if (import.meta.env.MODE === 'preview') {
    // The one-file preview has no server, so the engine is packed inside it.
    const [{ default: code }, { default: wasm }] = await Promise.all([
      import('../../node_modules/stockfish/bin/stockfish-19-lite-single.js?raw'),
      import('../../node_modules/stockfish/bin/stockfish-19-lite-single.wasm?url'),
    ]);
    // A page opened from a file cannot fetch blob URLs inside a worker, so the
    // engine's request for its .wasm file is answered from memory instead.
    const shim = `const packed = "${wasm.slice(wasm.indexOf(',') + 1)}";
      self.fetch = async () => new Response(
        Uint8Array.from(atob(packed), (c) => c.charCodeAt(0)),
        { headers: { 'Content-Type': 'application/wasm' } });
`;
    return `${URL.createObjectURL(new Blob([shim, code], { type: 'text/javascript' }))}#engine.wasm`;
  }
  return `${import.meta.env.BASE_URL}engine/stockfish.js`;
}

/** "12. Nf3 Nc6 13. d4" from the engine's coordinate moves. */
function toText(fen: string, pv: string[]): string {
  const chess = new Chess(fen);
  const out: string[] = [];
  for (const uci of pv.slice(0, 12)) {
    const number = chess.moveNumber();
    const white = chess.turn() === 'w';
    try {
      const move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      out.push(white ? `${number}. ${move.san}` : out.length ? move.san : `${number}… ${move.san}`);
    } catch {
      break;
    }
  }
  return out.join(' ');
}

/** Talks to Stockfish. Only one search runs at a time. */
class Engine {
  private worker: Worker | null = null;
  private ready = false;
  private busy = false;
  private next: Request | null = null;
  private current: Request | null = null;
  private lines: Line[] = [];
  private depth = 0;
  private timer = 0;
  private closed = false;

  constructor(private onUpdate: (a: Analysis) => void, private onError: () => void) {
    void this.start();
  }

  private async start() {
    try {
      const url = await workerUrl();
      if (this.closed) return;
      this.worker = new Worker(url);
      this.worker.onmessage = (e: MessageEvent<string>) => this.read(String(e.data));
      this.worker.onerror = () => this.fail();
      this.send('uci');
      this.timer = window.setTimeout(() => this.fail(), 30000);
    } catch {
      this.fail();
    }
  }

  private fail() {
    if (this.closed) return;
    this.quit();
    this.onError();
  }

  private send(command: string) {
    this.worker?.postMessage(command);
  }

  analyse(request: Request | null) {
    this.next = request;
    if (!this.ready) return;
    if (this.busy) this.send('stop'); // the next search starts after "bestmove"
    else this.run();
  }

  private run() {
    const request = this.next;
    this.next = null;
    this.current = request;
    if (!request) return;
    this.busy = true;
    this.lines = [];
    this.depth = 0;
    const { depth, seconds } = STRENGTH[request.strength];
    this.send(`setoption name MultiPV value ${request.lines}`);
    this.send(`position fen ${request.rootFen}${request.moves.length ? ` moves ${request.moves.join(' ')}` : ''}`);
    this.send(`go depth ${depth} movetime ${seconds * 1000}`);
  }

  private publish(done: boolean) {
    if (!this.current || this.next) return;
    this.onUpdate({ fen: this.current.fen, depth: this.depth, lines: this.lines.filter(Boolean), done });
  }

  private read(message: string) {
    if (message === 'uciok') {
      this.send('isready');
    } else if (message === 'readyok') {
      window.clearTimeout(this.timer);
      this.ready = true;
      this.run();
    } else if (message.startsWith('bestmove')) {
      this.busy = false;
      this.publish(true);
      this.run();
    } else if (message.startsWith('info') && this.current && !this.next && !/bound/.test(message)) {
      const match = message.match(/ depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+) .* pv (.+)$/);
      if (!match) return;
      const [, depth, index, kind, value, pv] = match;
      const sign = this.current.fen.split(' ')[1] === 'w' ? 1 : -1;
      const moves = pv.split(' ');
      if (index === '1') this.depth = Number(depth);
      this.lines[Number(index) - 1] = {
        score: Number(value) * sign,
        mate: kind === 'mate',
        first: moves[0],
        text: toText(this.current.fen, moves),
      };
      this.publish(false);
    }
  }

  quit() {
    this.closed = true;
    window.clearTimeout(this.timer);
    this.worker?.terminate();
    this.worker = null;
  }
}

/** Runs Stockfish while `on` is true. A null request means there is nothing to search. */
export function useEngine(on: boolean, request: Request | null) {
  const engine = useRef<Engine | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!on) return;
    setFailed(false);
    engine.current = new Engine(setAnalysis, () => setFailed(true));
    return () => {
      engine.current?.quit();
      engine.current = null;
      setAnalysis(null);
    };
  }, [on]);

  const key = request && [request.fen, request.moves.join(), request.lines, request.strength].join('|');
  useEffect(() => {
    setAnalysis(null);
    engine.current?.analyse(request);
    // `key` stands for the whole request.
  }, [on, key]);

  return { analysis: analysis && analysis.fen === request?.fen ? analysis : null, failed };
}

export function scoreText(line: Line): string {
  if (line.mate) return `${line.score < 0 ? '-' : ''}M${Math.abs(line.score)}`;
  const pawns = line.score / 100;
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

/** White's share of the evaluation bar, from 0 to 1. */
export function whiteShare(line: Line): number {
  if (line.mate) return line.score > 0 ? 1 : 0;
  return Math.min(0.95, Math.max(0.05, 1 / (1 + 10 ** (-line.score / 400))));
}
