import { Link } from 'react-router-dom';
import { ROUTES } from '../routes';
import { openBoreas } from './boreasEvents';
import Icon from './Icon';
import LogoMark from './LogoMark';
import '../styles/footer.css';

// Credits and licences match DATA_SOURCES.md section 4 (the combined footer text).
export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div>
          <p className="site-footer__brand">
            <LogoMark size={28} />
            Ireland Climate Futures
          </p>
          <p className="site-footer__tagline">
            The dashboard shows projections from simplified climate models. They are not forecasts.
          </p>
          <p>
            Climate projections: Met Éireann TRANSLATE via{' '}
            <a href="https://www.climateireland.ie/">EPA Climate Ireland</a> (
            <a href="https://doi.org/10.3389/fclim.2023.1166828">O&apos;Brien &amp; Nolan, 2023</a>
            ). Sea level: contains Met Office UKCP18 data licensed under the{' '}
            <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">
              Open Government Licence v3.0
            </a>
            . County boundaries: © Tailte Éireann, Counties – National Statutory Boundaries – 2019 – Generalised 20m,
            licensed under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
          </p>
        </div>
        <nav className="site-footer__column" aria-labelledby="footer-explore">
          <p id="footer-explore" className="site-footer__label">Explore</p>
          <Link to={ROUTES.home}>
            <Icon name="map" size={16} />
            Map
          </Link>
          <Link to={ROUTES.compare}>
            <Icon name="compare" size={16} />
            Compare
          </Link>
          <Link to={ROUTES.seaLevel}>
            <Icon name="flooding" size={16} />
            Flooding
          </Link>
        </nav>
        <nav className="site-footer__column" aria-labelledby="footer-about">
          <p id="footer-about" className="site-footer__label">About</p>
          <Link to={ROUTES.about}>
            <Icon name="about" size={16} />
            About this dashboard
          </Link>
          <Link to={`${ROUTES.about}#sources`}>
            <Icon name="layers" size={16} />
            Data sources
          </Link>
          <button type="button" onClick={openBoreas}>
            <Icon name="boreas" size={16} />
            Ask Boreas
          </button>
        </nav>
      </div>
    </footer>
  );
}
