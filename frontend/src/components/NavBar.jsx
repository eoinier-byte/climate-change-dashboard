import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../routes';
import Icon from './Icon';
import LogoMark from './LogoMark';
import '../styles/nav.css';

// Paths come from routes.js. A signed-in user sees an "Account" menu (Settings and Log out)
// instead of "Login" (CCD-326).
const NAV_ITEMS = [
  { label: 'Map', icon: 'map', to: ROUTES.home, end: true },
  { label: 'Compare', icon: 'compare', to: ROUTES.compare },
  { label: 'Flooding', icon: 'flooding', to: ROUTES.seaLevel },
  { label: 'About', icon: 'about', to: ROUTES.about },
];

function AccountMenu({ signOut }) {
  const [open, setOpen] = useState(false);
  const itemRef = useRef(null);
  const toggleRef = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // A press anywhere outside closes the menu
  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = (event) => {
      if (!itemRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  // If signing out fails (for example the connection dropped), the user stays signed in and nothing changes
  const logOut = async () => {
    setOpen(false);
    try {
      await signOut();
      navigate(ROUTES.home);
    } catch {
      // still signed in
    }
  };

  return (
    <li
      ref={itemRef}
      className="site-nav__account"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          setOpen(false);
          toggleRef.current.focus();
        }
      }}
      onBlur={(event) => {
        // No relatedTarget: Safari does not focus clicked links, so closing then would swallow the click
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={toggleRef}
        type="button"
        className={pathname === ROUTES.profile ? 'is-current' : undefined}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon name="account" />
        Account
      </button>
      {open && (
        <ul className="site-nav__menu">
          <li>
            <Link to={ROUTES.profile} onClick={() => setOpen(false)}>
              Settings
            </Link>
          </li>
          <li>
            <button type="button" onClick={logOut}>
              Log out
            </button>
          </li>
        </ul>
      )}
    </li>
  );
}

export default function NavBar() {
  const { user, signOut } = useAuth();
  const items = user ? NAV_ITEMS : [...NAV_ITEMS, { label: 'Login', icon: 'account', to: ROUTES.login }];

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
          {user && <AccountMenu signOut={signOut} />}
        </ul>
      </nav>
    </header>
  );
}
