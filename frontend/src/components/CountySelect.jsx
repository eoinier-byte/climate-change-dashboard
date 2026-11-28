// "Switch county" search box for the county dashboard (CCD-159, CCD-166).
// Loads the 26 counties from GET /api/counties/ and opens the chosen county's page,
// so every chart on the page switches to that county. Pressing "/" jumps to the box.
// Props: "currentSlug" is the county being shown now, e.g. "cork".
import { useEffect, useId, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getCounties } from '../services/api';
import { countyPath } from '../routes';

export default function CountySelect({ currentSlug }) {
  // The list of counties from the API: [{ name: 'Carlow', slug: 'carlow', ... }, ...]
  const [counties, setCounties] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef(null);
  const inputId = useId();
  const listId = useId();
  const errorId = useId();
  // useNavigate gives us a function that changes the page, like clicking a link
  const navigate = useNavigate();
  // useLocation gives the current URL, so we can keep its "?..." part when switching county
  const location = useLocation();

  // Load the list once, when the box first appears
  useEffect(() => {
    let ignore = false; // stops a late answer updating a box that has gone

    getCounties()
      .then((list) => {
        if (!ignore) setCounties(list);
      })
      .catch(() => {
        // If the list can't load, the box stays hidden. The page still works.
      });

    return () => {
      ignore = true;
    };
  }, []);

  // "/" jumps to the box, unless the person is typing somewhere else
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target.closest?.('input, textarea, select, dialog, [contenteditable="true"]')) return;
      if (!inputRef.current) return;
      event.preventDefault();
      inputRef.current.focus();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  // Nothing to choose from yet (still loading, or the API failed)
  if (counties.length === 0) return null;

  const find = (value) => counties.find((county) => county.name.toLowerCase() === value.trim().toLowerCase());

  // location.search is the "?rcp=...&period=..." part of the URL (CCD-406):
  // keeping it means the chosen scenarios and period stay the same for the new county.
  function open(county) {
    setText('');
    setError('');
    if (county.slug !== currentSlug) navigate({ pathname: countyPath(county.slug), search: location.search });
  }

  function handleChange(event) {
    const value = event.target.value;
    setText(value);
    setError('');
    // Picking from the browser's list is not typing, so open that county straight away
    const typed = event.nativeEvent.inputType && event.nativeEvent.inputType !== 'insertReplacementText';
    const county = find(value);
    if (!typed && county) open(county);
  }

  // Enter opens the county that was typed
  function handleSubmit(event) {
    event.preventDefault();
    const county = find(text);
    if (county) open(county);
    else setError('Choose a county from the list.');
  }

  return (
    <form className="county-select" onSubmit={handleSubmit} noValidate>
      {/* htmlFor links the label to the box, for screen readers */}
      <label htmlFor={inputId} className="visually-hidden">
        Switch county
      </label>
      <div className="county-select__box">
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          list={listId}
          value={text}
          autoComplete="off"
          placeholder="Switch county"
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={handleChange}
        />
        <kbd aria-hidden="true">/</kbd>
      </div>
      <datalist id={listId}>
        {counties.map((county) => (
          <option key={county.slug} value={county.name} />
        ))}
      </datalist>
      {error && (
        <p id={errorId} className="county-select__error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
