export default function EvalBar({ share, label, flipped }: { share: number; label: string; flipped: boolean }) {
  return (
    <div className={`evalbar${flipped ? ' flipped' : ''}`} role="img" aria-label={`Evaluation ${label}`}>
      <div className="fill" style={{ height: `${share * 100}%` }} />
      <span className={share >= 0.5 ? 'on-white' : 'on-brown'}>{label.replace(/^[+-]/, '')}</span>
    </div>
  );
}
