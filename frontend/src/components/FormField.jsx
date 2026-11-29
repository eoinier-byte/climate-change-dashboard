import { useState } from 'react';
import { STRENGTH_NAMES, passwordStrength } from '../auth/passwordStrength';
import '../styles/auth.css';

// The eye, and the same eye struck through (shown while the password can be read)
const EYE = ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z', 'M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0'];
const STRIKE = 'M4 4l16 16';

// One labelled input for the account forms (CCD-328).
//
// Props: id (required, ties the label to the input), label, error (text or nothing), hint (help text shown under
// the box), labelAction (a link shown at the other end of the label's line), strength (true on a new password:
// shows the strength bar); every other prop (name, type, value, onChange, autoComplete, ...) goes to the <input>.
// A password field gets a button that shows or hides what was typed.
// A field with an error is marked aria-invalid and linked to its message, so a screen reader reads both.
export default function FormField({ id, label, error, hint, labelAction, strength = false, type, ...inputProps }) {
  const [shown, setShown] = useState(false);
  const password = type === 'password';
  const score = strength ? passwordStrength(inputProps.value) : 0;
  const describedBy = [hint && `${id}-hint`, score > 0 && `${id}-strength`, error && `${id}-error`]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="auth-field">
      <div className="auth-field__label">
        <label htmlFor={id}>{label}</label>
        {labelAction}
      </div>
      <div className={`auth-field__box${password ? ' auth-field__box--password' : ''}`}>
        <input
          id={id}
          type={password && shown ? 'text' : type}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy || undefined}
          {...inputProps}
        />
        {password && (
          <button
            type="button"
            className="auth-field__eye"
            aria-label={shown ? 'Hide password' : 'Show password'}
            aria-controls={id}
            onClick={() => setShown((was) => !was)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {EYE.map((d) => (
                <path key={d} d={d} />
              ))}
              {shown && <path d={STRIKE} />}
            </svg>
          </button>
        )}
      </div>
      {strength && (
        <>
          <div className={`auth-meter auth-meter--${score}`} aria-hidden="true">
            {[1, 2, 3, 4].map((step) => (
              <span key={step} className={step <= score ? 'is-on' : undefined} />
            ))}
          </div>
          {/* The bar in words: always there for screen readers, and shown once something is typed */}
          <p id={`${id}-strength`} className="auth-field__hint">
            {score > 0 ? `Strength: ${STRENGTH_NAMES[score]}` : ''}
          </p>
        </>
      )}
      {hint && (
        <p id={`${id}-hint`} className="auth-field__hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="auth-field__error">
          {error}
        </p>
      )}
    </div>
  );
}
