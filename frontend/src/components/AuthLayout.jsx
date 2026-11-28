// The frame of the account pages (design/Auth.dc.html): the form or message on the left, and on wide
// screens a panel on the right saying what an account gives you.
import { COUNTY_SHAPES, COUNTY_VIEW_BOX } from './countyShapes';
import '../styles/auth.css';

// The numbers of Boreas questions are the server's limits (THROTTLE_RATES in backend/config/settings.py):
// 'chat_user' is 20 an hour and 'chat_anon' 3. Change them here too if they change there.
const PERKS = [
  ['★', 'Save favourite counties', 'Star a county and find it on your account.'],
  ['↓', 'Download county reports', 'A one-page PDF for any county and future.'],
  ['＋', 'More time with Boreas', '20 questions an hour instead of 3.'],
];

function AccountPerks() {
  return (
    <aside className="auth-perks" aria-label="What an account gives you">
      <svg className="auth-perks__map" viewBox={COUNTY_VIEW_BOX} aria-hidden="true">
        {COUNTY_SHAPES.map((shape) => (
          <path key={shape.slug} d={shape.d} />
        ))}
      </svg>
      <p className="auth-eyebrow">With an account</p>
      <p className="auth-perks__title">Keep your counties close</p>
      {PERKS.map(([icon, title, text]) => (
        <div key={title} className="auth-perk">
          <span className="auth-perk__icon" aria-hidden="true">
            {icon}
          </span>
          <div>
            <p className="auth-perk__title">{title}</p>
            <p className="auth-perk__text">{text}</p>
          </div>
        </div>
      ))}
    </aside>
  );
}

export default function AuthLayout({ children }) {
  return (
    <main className="auth-page">
      <div className="auth-page__content">{children}</div>
      <AccountPerks />
    </main>
  );
}

// The picture above a message: 'ok', 'mail', 'time' or 'bad'. The heading says the same in words.
const STATUS_ICONS = {
  ok: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  mail: <path d="M4 6h16v12H4zM4 7l8 6 8-6" />,
  time: <path d="M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" />,
  bad: <path d="M12 8v5M12 16.5v.1M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" />,
};

export function StatusIcon({ kind }) {
  return (
    <span className={`auth-status auth-status--${kind}`} aria-hidden="true">
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {STATUS_ICONS[kind]}
      </svg>
    </span>
  );
}
