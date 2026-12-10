import { Link, Navigate, useParams } from 'react-router-dom';
import { CONTENT_PAGES, GUIDE_PAGES, TRAINING_PAGES, type ContentPage } from '../content/pages.mjs';
import { useSeo } from '../lib/seo';

function Article({ page }: { page: ContentPage }) {
  useSeo({ title: page.title.includes('LineCheck') ? page.title : `${page.title} | LineCheck.Com`, description: page.description, path: page.path });
  const related = (page.related ?? []).map((p) => CONTENT_PAGES.find((c) => c.path === p)).filter((c): c is ContentPage => !!c);
  return (
    <article className="legal-page guides">
      <p><Link to="/guides">All guides</Link></p>
      <h1>{page.h1}</h1>
      {page.body.map(([heading, paragraphs]) => (
        <section key={heading}>
          <h2>{heading}</h2>
          {paragraphs.map((p) => <p key={p}>{p}</p>)}
        </section>
      ))}
      {page.faq && (
        <section>
          <h2>Frequently asked questions</h2>
          {page.faq.map(([q, a]) => (
            <div key={q}>
              <h3>{q}</h3>
              <p>{a}</p>
            </div>
          ))}
        </section>
      )}
      <p><Link to="/" className="btn primary">Review a game</Link></p>
      {related.length > 0 && (
        <section>
          <h2>Keep reading</h2>
          {related.map((r) => (
            <Link key={r.path} to={r.path} className="card guide-card">
              <strong>{r.h1}</strong>
              <span>{r.summary ?? r.description}</span>
            </Link>
          ))}
        </section>
      )}
    </article>
  );
}

export function GuidesIndex() {
  useSeo({ title: 'Chess Guides: Review, Blunders, Training | LineCheck.Com', description: 'Guides on reviewing chess games, stopping blunders, calculation and training for club and advanced players.', path: '/guides' });
  return (
    <article className="legal-page guides">
      <h1>Guides</h1>
      <p>Training pages and short guides on reviewing games and getting more from LineCheck.</p>
      <h2>Chess training</h2>
      {TRAINING_PAGES.map((g) => (
        <Link key={g.path} to={g.path} className="card guide-card">
          <strong>{g.h1}</strong>
          <span>{g.summary}</span>
        </Link>
      ))}
      <h2>Guides</h2>
      {GUIDE_PAGES.map((g) => (
        <Link key={g.path} to={g.path} className="card guide-card">
          <strong>{g.h1}</strong>
          <span>{g.summary}</span>
        </Link>
      ))}
    </article>
  );
}

export function GuidePage() {
  const { slug } = useParams();
  const page = GUIDE_PAGES.find((g) => g.slug === slug);
  if (!page) return <Navigate to="/guides" replace />;
  return <Article page={page} />;
}

export function TrainingPage({ path }: { path: string }) {
  const page = TRAINING_PAGES.find((g) => g.path === path);
  if (!page) return <Navigate to="/guides" replace />;
  return <Article page={page} />;
}
