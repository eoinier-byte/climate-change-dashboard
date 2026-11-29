// The Compare banner at the bottom of the home page. Its button opens the comparison (CompareExplorer) in a
// window over the page.
//
// The window is open while the address has "compare" or any of the comparison's own settings, so a shared
// link opens the same comparison. Closing it takes those settings out of the address.
//
// Props: prefix, see hooks/useExplorerView.js. It must not be empty, or closing could not tell the
// comparison's settings apart from the rest of the address.
import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import CompareExplorer from './CompareExplorer';
import Icon from './Icon';
import '../styles/compare.css';

// A native <dialog>: the browser keeps the keyboard inside it, closes it on Escape, and puts the focus
// back where it was afterwards
function CompareDialog({ prefix, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog.open) return;
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute('open', ''); // the test browser has no showModal
  }, []);

  // close() makes the browser fire "close", which calls onClose
  const close = () => (ref.current.close ? ref.current.close() : onClose());

  return (
    <dialog
      ref={ref}
      className="compare-modal"
      aria-labelledby="compare-modal-title"
      onClose={onClose}
      // A click on the dialog itself, not on anything inside it, is a click on the dark area around it
      onClick={(event) => {
        if (event.target === ref.current) close();
      }}
    >
      <div className="compare-modal__body">
        <div className="compare-modal__head">
          <h2 id="compare-modal-title">Compare counties</h2>
          <button type="button" className="btn btn--secondary" onClick={close}>
            Close compare
          </button>
        </div>
        <CompareExplorer prefix={prefix} />
      </div>
    </dialog>
  );
}

export default function CompareSection({ prefix }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const isOurs = (name) => name === 'compare' || name.startsWith(prefix);
  const open = [...searchParams.keys()].some(isOurs);

  function openCompare() {
    const next = new URLSearchParams(searchParams); // copy, so the map's settings are kept
    next.set('compare', '1');
    setSearchParams(next, { replace: true });
  }

  function closeCompare() {
    setSearchParams(
      (current) => new URLSearchParams([...current].filter(([name]) => !isOurs(name))),
      { replace: true },
    );
  }

  return (
    <section id="compare" className="compare-banner" aria-label="Compare">
      <div>
        <h2>Put two counties side by side</h2>
        <p>Season by season: temperature and rainfall.</p>
      </div>
      <button type="button" className="btn" aria-haspopup="dialog" onClick={openCompare}>
        Compare <Icon name="arrow" size={16} strokeWidth={2} />
      </button>
      {open && <CompareDialog prefix={prefix} onClose={closeCompare} />}
    </section>
  );
}
