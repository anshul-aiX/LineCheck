import { Link, useLocation } from 'react-router-dom';
import { useSeo } from '../lib/seo';
import { CONTACT_EMAIL, LEGAL_UPDATED } from '../lib/site';

type Section = [heading: string, paragraphs: string[]];

const PRIVACY: Section[] = [
  ['What we collect', [
    'You can use LineCheck.Com without an account. Without one, your settings, the chess usernames you type into Settings, your saved games, your training streak and your current analysis are stored only in your own browser. We do not receive them, and clearing your browser data removes them.',
    'If you create an account, we store your email address (or the Google account email you sign in with), and the settings, saved games and training days you choose to keep, so that they are available on your other devices. We do not collect payment details, because no paid plan is on sale yet.',
  ]],
  ['Service providers', [
    'Accounts and saved data are handled by Supabase, which stores them in a database and manages sign in. If you choose Sign in with Google, Google tells us your name and email address, and we do not receive your Google password.',
    'The website is hosted by Cloudflare, which may keep standard server logs such as IP addresses for security and reliability.',
    'When you search for games, your browser sends the username you typed directly to Chess.com or Lichess, which also receive technical details such as your IP address. Chess analysis runs in your browser and your games are not sent to us for it.',
    'Fonts are loaded from Google Fonts, so Google receives technical details such as your IP address and browser type when a page loads.',
  ]],
  ['Cookies and advertising', [
    'We use essential browser storage to keep you signed in and to remember your settings and your cookie choice. This storage is needed for the site to work.',
    'We plan to show advertising from Google AdSense to support the site. Advertising and analytics cookies are used only if you choose Accept all in the cookie banner, and you can change your choice at any time from Cookie choices in the footer. Google and its partners may use cookies to show and measure ads. You can learn how Google uses data at policies.google.com/technologies/partner-sites.',
  ]],
  ['How long we keep data', [
    'Account data is kept until you delete it or ask us to remove it. You can delete saved games at any time from inside the site.',
  ]],
  ['Your choices', [
    'You can delete stored information by clearing this site’s data in your browser. You can contact us to ask about your information, to receive a copy, or to request that your account and its data be deleted.',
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
  ['Accounts', ['You are responsible for keeping your sign in details safe and for what happens under your account. You may stop using the service and ask for your account to be deleted at any time.']],
  ['Premium', ['No paid plan is on sale yet. Price, renewal, cancellation and refund terms will be published before anyone can pay.']],
  ['No warranty and liability', [
    'The site is provided as it is, without any promise that it will always be available or free of errors. As far as the law allows, we are not liable for losses from using it.',
  ]],
  ['Governing law', ['These terms are governed by the laws of India.']],
  ['Changes', ['We may update these terms. Using the site after a change means you accept the new version.']],
];

function Document({ title, sections }: { title: string; sections: Section[] }) {
  const { pathname } = useLocation();
  useSeo({ title: `${title} | LineCheck.Com`, description: title === 'Terms of Use' ? 'The terms for using LineCheck.Com.' : 'How LineCheck.Com handles your data, cookies and accounts.', path: pathname });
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
  useSeo({ title: 'Contact | LineCheck.Com', description: 'Contact LineCheck.Com.', path: '/contact' });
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
