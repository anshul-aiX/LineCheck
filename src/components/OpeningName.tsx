import { openingFor } from '../lib/openings';

/** The name of the opening reached by these positions (the start first), if it has one. */
export default function OpeningName({ fens }: { fens: string[] }) {
  const found = openingFor(fens);
  if (!found) return null;
  return (
    <p className="opening-name" title="Opening">
      <b>{found.eco}</b> {found.name}
    </p>
  );
}
