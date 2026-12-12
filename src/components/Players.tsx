export default function PlayerRow({ name }: { name: string }) {
  return (
    <div className="player">
      <strong>{name}</strong>
    </div>
  );
}
