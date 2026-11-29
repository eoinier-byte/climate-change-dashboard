// The Compare banner at the bottom of the home page. It only links to the Compare page.
import { Link } from 'react-router-dom';
import { ROUTES } from '../routes';
import Icon from './Icon';
import '../styles/compare.css';

export default function CompareSection() {
  return (
    <section className="compare-banner" aria-label="Compare">
      <div>
        <h2>Put two counties side by side</h2>
        <p>Season by season: temperature and rainfall.</p>
      </div>
      <Link className="btn" to={ROUTES.compare}>
        Compare <Icon name="arrow" size={16} strokeWidth={2} />
      </Link>
    </section>
  );
}
