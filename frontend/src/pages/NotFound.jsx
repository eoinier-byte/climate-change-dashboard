import { Link } from 'react-router-dom';
import ErrorStage from '../components/ErrorStage';
import { countyPath } from '../routes';

// Counties offered as a way on, from the design
const SUGGESTED = ['Cork', 'Dublin', 'Galway', 'Kerry', 'Limerick'];

export default function NotFound() {
  return (
    <main>
      <ErrorStage
        code="404"
        eyebrow="Error 404"
        title="Page not found"
        quote="I have blown from Malin Head to Mizen Head and back, and this page is nowhere below me. Shall we look at the map instead?"
        message={<p>We could not find that page.</p>}
      >
        <p className="error-stage__popular">
          Or open a county
          {SUGGESTED.map((name) => (
            <Link key={name} to={countyPath(name.toLowerCase())}>
              {name}
            </Link>
          ))}
        </p>
      </ErrorStage>
    </main>
  );
}
