// The Compare page: two ways to compare (components/CompareExplorer.jsx). Its choices live in this page's
// own address, so they never touch the home page's maps or ranking.
import { useEffect } from 'react';
import CompareExplorer from '../components/CompareExplorer';

export default function Compare() {
  // Arriving from a link at the bottom of another page would otherwise keep that scroll position
  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, []);

  return (
    <main>
      <h1>Compare counties</h1>
      <CompareExplorer />
    </main>
  );
}
