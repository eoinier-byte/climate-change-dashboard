// "Copy link to this view" button for the county page actions (CCD-180).
// The URL already holds the county, scenarios and period (CCD-406),
// so copying it lets someone else open exactly the same view.
import { useState } from 'react';
import { useLocation } from 'react-router-dom';

// Two looks: a small icon button (the default), or with "bar" the address in a box with a Copy button
export default function ShareLink({ bar = false }) {
  // The current page and its "?..." settings, e.g. /county/cork?rcp=85
  const location = useLocation();
  // '' (nothing yet), 'copied' or 'failed'
  const [status, setStatus] = useState('');

  // The full address, e.g. https://our-site/county/cork?rcp=85
  const link = `${window.location.origin}${location.pathname}${location.search}`;

  function handleClick() {
    // navigator.clipboard only exists on https (or localhost); fall back to a message otherwise
    if (!navigator.clipboard) {
      setStatus('failed');
      return;
    }
    navigator.clipboard
      .writeText(link)
      .then(() => setStatus('copied'))
      .catch(() => setStatus('failed'));
  }

  return (
    <div className={bar ? 'share-link share-link--bar' : 'share-link'}>
      {bar ? (
        <div className="share-link__url">
          <span>{link}</span>
          <button type="button" className="btn" onClick={handleClick}>
            {status === 'copied' ? 'Copied' : 'Copy'}
          </button>
        </div>
      ) : (
        <button type="button" className="icon-button" aria-label="Copy link to this view" title="Copy link to this view" onClick={handleClick}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
            <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
          </svg>
        </button>
      )}
      {/* role="status" makes screen readers announce the message when it appears */}
      <p role="status" className="share-link__status">
        {status === 'copied' && 'Link copied.'}
        {status === 'failed' && "Couldn't copy the link. Copy it from the address bar instead."}
      </p>
    </div>
  );
}