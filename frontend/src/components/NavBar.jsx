import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../routes';
import Icon from './Icon';
import LogoMark from './LogoMark';
import '../styles/nav.css';

// Paths come from routes.js. A signed-in user sees "Account" (ROUTES.profile) and a Log out button
// instead of "Login" (CCD-326).
const NAV_ITEMS = [
  { label: 'Map', icon: 'map', to: ROUTES.home, end: true },
  { label: 'Compare', icon: 'compare', to: ROUTES.compare },
  { label: 'Flooding', icon: 'flooding', to: ROUTES.seaLevel },
  { label: 'About', icon: 'about', to: ROUTES.about },
];

export default function NavBar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const items = [...NAV_ITEMS, user ? { label: 'Account', icon: 'account', to: ROUTES.profile } : { label: 'Login', icon: 'account', to: ROUTES.login }];

  // If signing out fails (for example the connection dropped), the user stays signed in and nothing changes
  const logOut = async () => {
    try {
      await signOut();
      navigate(ROUTES.home);
    } catch {
      // still signed in
    }
  };

  return (
    <header className="site-nav">
      <nav className="site-nav__inner" aria-label="Main">
        <Link to={ROUTES.home} className="site-nav__brand">
          <LogoMark size={32} />
          Ireland Climate Futures
        </Link>
        {/* On phones these links are the bottom tab bar (nav.css) */}
        <ul className="site-nav__links">
          {items.map(({ label, icon, to, end }) => (
            <li key={to}>
              <NavLink to={to} end={end}>
                <Icon name={icon} />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
        {user && (
          <button type="button" className="site-nav__logout" onClick={logOut}>
            Log out
          </button>
        )}
      </nav>
    </header>
  );
}
