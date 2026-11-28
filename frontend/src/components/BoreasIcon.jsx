// Boreas's mark: three lines of wind in a round badge. Decoration only, so screen readers skip it.
import '../styles/boreas-icon.css';

export default function BoreasIcon({ size = 'medium' }) {
  return (
    <span className={`boreas-icon boreas-icon--${size}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 8h10.5A2.5 2.5 0 1 0 11 5.5" />
        <path d="M3 12h15a3 3 0 1 1-3 3" />
        <path d="M3 16h7" />
      </svg>
    </span>
  );
}
