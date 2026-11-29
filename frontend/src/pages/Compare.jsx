// The Compare page: two counties side by side (components/CompareCounties.jsx). Its choices live in this page's
// own address, so they never touch the home page's maps or ranking.
import { useEffect } from 'react';
import CompareCounties from '../components/CompareCounties';

export default function Compare() {
  // Arriving from a link at the bottom of another page would otherwise keep that scroll position
  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, []);

  return (
    <main>
      <CompareCounties />
    </main>
  );
}
