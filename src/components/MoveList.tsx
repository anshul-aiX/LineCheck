import { useEffect, useRef, type ReactNode } from 'react';
import type { Game } from '../lib/tree';
import { formatClock } from '../lib/clocks';
import GradeBadge from './GradeBadge';
import type { Grade } from '../lib/review';

export default function MoveList({ game, onSelect, grades }: { game: Game; onSelect: (id: number) => void; grades?: Record<number, Grade> }) {
  const box = useRef<HTMLDivElement>(null);
  const { nodes, current } = game;

  // Keep the current move visible without scrolling the whole page.
  useEffect(() => {
    const list = box.current;
    const item = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!list) return;
    if (!item) {
      list.scrollTop = 0;
      return;
    }
    const a = item.getBoundingClientRect();
    const b = list.getBoundingClientRect();
    if (a.bottom > b.bottom) list.scrollTop += a.bottom - b.bottom;
    if (a.top < b.top) list.scrollTop -= b.top - a.top;
  }, [current]);

  const numbering = (id: number) => {
    const [, turn, , , , full] = nodes[nodes[id].parent].fen.split(' ');
    return { number: Number(full), white: turn === 'w' };
  };

  const button = (id: number, label = nodes[id].san) => (
    <button key={id} type="button" className="move" aria-current={current === id} onClick={() => onSelect(id)}>
      {label}
      {label === nodes[id].san && nodes[id].clock !== undefined && <span className="clk" title="Time left on the clock">{formatClock(nodes[id].clock!)}</span>}
      {grades?.[id] && <GradeBadge grade={grades[id]} small />}
    </button>
  );

  // A side line written inline, with deeper side lines in brackets.
  const variation = (start: number): ReactNode[] => {
    const out: ReactNode[] = [];
    let id: number | undefined = start;
    let first = true;
    while (id !== undefined) {
      const { number, white } = numbering(id);
      const prefix = white ? `${number}. ` : first ? `${number}… ` : '';
      out.push(button(id, prefix + nodes[id].san));
      first = false;
      if (id !== start) {
        for (const other of nodes[nodes[id].parent].children.slice(1)) {
          out.push(<span key={`v${other}`} className="nested">({variation(other)})</span>);
          first = true;
        }
      }
      id = nodes[id].children[0];
    }
    return out;
  };

  const rows: ReactNode[] = [];
  let row: { number: number; white?: number; black?: number } | null = null;
  const flush = () => {
    if (!row) return;
    rows.push(
      <div key={`r${row.white ?? row.black}`} className="move-row">
        <span>{row.number}.</span>
        {row.white !== undefined ? button(row.white) : <span>…</span>}
        {row.black !== undefined && button(row.black)}
      </div>,
    );
    row = null;
  };

  for (let id: number | undefined = nodes[0].children[0]; id !== undefined; id = nodes[id].children[0]) {
    const { number, white } = numbering(id);
    if (white) {
      flush();
      row = { number, white: id };
    } else {
      row ??= { number };
      row.black = id;
    }
    const others = nodes[nodes[id].parent].children.slice(1);
    if (others.length) {
      flush();
      others.forEach((other) => rows.push(<div key={`v${other}`} className="variation">{variation(other)}</div>));
    } else if (!white) {
      flush();
    }
  }
  flush();

  return (
    <div className="move-scroll" ref={box}>
      {rows.length ? rows : null}
    </div>
  );
}
