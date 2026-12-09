export default function PlayerRow({ name }: { name: string }) {
  return (
    <div className="player">
      <strong>{name}</strong>
      <span className="clock">10:00</span>
    </div>
  );
}
