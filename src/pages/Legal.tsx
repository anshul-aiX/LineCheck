import { Link } from 'react-router-dom';
import { CONTACT_EMAIL, LEGAL_UPDATED } from '../lib/site';

type Section = [heading: string, paragraphs: string[]];

const PRIVACY: Section[] = [
  ['What we collect', [
    'You can use LineCheck.Com without an account. We do not currently collect your name, email address or payment details.',
    'Your settings, any chess usernames you type into Settings your saved games, your training streak and your current analysis are stored in your own browser. We do not receive them. Clearing your browser data removes them.',
  ]],
  ['Third parties', [
    'When you search for games, your browser sends the username you typed directly to Chess.com or Lichess, which also receive technical details such as your IP address.',
    'Fonts are loaded from Google Fonts, so Google receives technical details such as your IP address and browser type when a page loads.',
    'The company that hosts the website may keep standard server logs for security and reliability.',
  ]],
  ['Cookies and advertising', [
    'We do not currently use advertising or analytics cookies. If we add them, we will update this page first and ask for consent where the law requires it.',
  ]],
  ['Accounts and subscriptions', [
    'Sign in and Premium are not available yet. Saved games stay in your browser. This policy will be updated before they launch to explain what they collect and why.',
  ]],
  ['Your choices', [
    'You can delete stored information by clearing this site’s data in your browser. You can contact us to ask about your information or to request its deletion.',
  ]],
  ['Children', [
    'If you are under 18, please use LineCheck.Com with the permission of a parent or guardian.',
  ]],
  ['Changes', ['We may update this policy. The date at the top shows the latest version.']],
];

const TERMS: Section[] = [
  ['Using the site', ['By using LineCheck.Com you agree to these terms. If you do not agree, please do not use the site.']],
  ['What we offer', [
    'LineCheck.Com is a chess review and training tool. Some features are still being built and may change or be removed.',
    'Engine analysis and explanations are study aids and can be wrong.',
  ]],
  ['Acceptable use', [
    'Do not break the law, attack or overload the service, copy it in bulk with automated tools or try to access other people’s data.',
    'Do not use LineCheck.Com to get help during a game that is still being played. That is cheating and breaks the rules of chess sites.',
  ]],
  ['Your games', ['Games you import or paste remain yours. You allow us to process them so we can show you the review.']],
  ['Other services', ['LineCheck.Com is not affiliated with Chess.com, Lichess or Stockfish. Their own terms apply to their services.']],
  ['Premium', ['No paid plan is on sale yet. Price, renewal, cancellation and refund terms will be published before anyone can pay.']],
  ['No warranty and liability', [
    'The site is provided as it is, without any promise that it will always be available or free of errors. As far as the law allows, we are not liable for losses from using it.',
  ]],
  ['Governing law', ['These terms are governed by the laws of India.']],
  ['Changes', ['We may update these terms. Using the site after a change means you accept the new version.']],
];

function Document({ title, sections }: { title: string; sections: Section[] }) {
  return (
    <article className="legal-page">
      <h1>{title}</h1>
      <small>Last updated {LEGAL_UPDATED}</small>
      {sections.map(([heading, paragraphs]) => (
        <section key={heading}>
          <h2>{heading}</h2>
          {paragraphs.map((p) => <p key={p}>{p}</p>)}
        </section>
      ))}
      <p>Questions? See our <Link to="/contact">contact page</Link>.</p>
    </article>
  );
}

export const Privacy = () => <Document title="Privacy Policy" sections={PRIVACY} />;
export const Terms = () => <Document title="Terms of Use" sections={TERMS} />;

export function Contact() {
  return (
    <article className="legal-page">
      <h1>Contact</h1>
      <p>Found a bug, have an idea or a question about your data? Write to us.</p>
      <div className="card contact-card">
        {CONTACT_EMAIL ? <a className="btn primary" href={`mailto:${CONTACT_EMAIL}`}>Email {CONTACT_EMAIL}</a> : <strong>Contact email coming soon.</strong>}
      </div>
      <p><Link to="/privacy">Privacy Policy</Link> · <Link to="/terms">Terms of Use</Link></p>
    </article>
  );
}
