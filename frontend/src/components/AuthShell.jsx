// The frame around the account pages (design/Auth.dc.html): only the logo above the page, so the form fits on
// the first screen. The chat is still there, as on every other page.
import { Link, Outlet } from 'react-router-dom';
import { ROUTES } from '../routes';
import ChatPanel from './ChatPanel';
import LogoMark from './LogoMark';
import '../styles/auth.css';
import '../styles/chat-slot.css';
import '../styles/responsive.css';

export default function AuthShell() {
  return (
    <div className="app">
      <header className="auth-header">
        <Link to={ROUTES.home}>
          <LogoMark size={32} />
          Ireland Climate Futures
        </Link>
      </header>
      <Outlet />
      <ChatPanel />
    </div>
  );
}
