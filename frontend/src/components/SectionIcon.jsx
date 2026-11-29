// The boxed icon in front of a county page section heading (design/County.dc.html)
import Icon from './Icon';

export default function SectionIcon({ name }) {
  return (
    <span className="section-icon">
      <Icon name={name} size={22} />
    </span>
  );
}
