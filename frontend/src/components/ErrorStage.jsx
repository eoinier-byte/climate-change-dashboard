// The full-page error layout (design/NotFound.dc.html and ServerError.dc.html): a line from Boreas, what
// went wrong, and ways on from here.
//
// Props:
//   eyebrow  - the small line above the title
//   title    - the page's heading
//   quote    - what Boreas says
//   code     - the large number behind the text, e.g. "404" (leave out for none)
//   onRetry  - if given, a "Try again" button calls it
//   children - the message itself, and anything below the buttons
import { Link } from 'react-router-dom';
import { ROUTES } from '../routes';
import BoreasIcon from './BoreasIcon';
import { openBoreas } from './boreasEvents';
import '../styles/error-stage.css';

export default function ErrorStage({ eyebrow, title, quote, code, onRetry, message, children }) {
  return (
    <div className="error-stage">
      {code && (
        <span className="error-stage__code" aria-hidden="true">
          {code}
        </span>
      )}
      <div className="error-stage__boreas">
        <BoreasIcon size="large" />
        <div>
          <p className="error-stage__eyebrow">Boreas</p>
          <p className="error-stage__quote">{quote}</p>
        </div>
      </div>
      <p className="error-stage__eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {message}
      <div className="error-stage__actions">
        <Link to={ROUTES.home} className="btn">
          Back to the map
        </Link>
        {onRetry && (
          <button type="button" className="btn" onClick={onRetry}>
            Try again
          </button>
        )}
        <button type="button" className="btn btn--secondary" onClick={openBoreas}>
          Ask Boreas
        </button>
      </div>
      {children}
    </div>
  );
}
