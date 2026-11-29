import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../auth/AuthContext';
import NavBar from './NavBar';
import { currentLocation, renderWithRouter } from '../test/renderWithRouter';
import App from '../App.jsx';
import { ROUTES, countyPath } from '../routes';

// [link text, where it goes, heading of the page it opens]
const links = [
  ['Map', ROUTES.home, /three futures for Ireland/i],
  ['Compare', ROUTES.compare, 'Compare counties'],
  ['Flooding', ROUTES.seaLevel, 'Flooding in Clare'],
  ['About', ROUTES.about, 'About'],
  ['Login', ROUTES.login, 'Log in'],
];

function renderAt(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

const mainNav = () => screen.getByRole('navigation', { name: 'Main' });

describe('navigation bar', () => {
  it('is on the page with a link to each main page', () => {
    renderAt(countyPath('cork'));
    links.forEach(([label, href]) => {
      expect(within(mainNav()).getByRole('link', { name: label }).getAttribute('href')).toBe(href);
    });
  });

  it.each(links)('the %s link opens its page', async (label, href, heading) => {
    const user = userEvent.setup();
    renderAt(countyPath('cork'));
    await user.click(within(mainNav()).getByRole('link', { name: label }));
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeTruthy();
  });

  it('highlights the current page only', () => {
    renderAt(ROUTES.about);
    const nav = within(mainNav());
    expect(nav.getByRole('link', { name: 'About' }).getAttribute('aria-current')).toBe('page');
    expect(nav.getByRole('link', { name: 'Map' }).getAttribute('aria-current')).toBeNull();
  });
});

// Signed in (CCD-326): the nav shows Account and a Log out button instead of Login
describe('navigation bar when signed in', () => {
  const user = { username: 'ronel' };

  function renderSignedIn(signOut = vi.fn().mockResolvedValue(undefined), url = countyPath('cork')) {
    renderWithRouter(
      <AuthContext.Provider value={{ user, status: 'signedIn', signOut }}>
        <NavBar />
      </AuthContext.Provider>,
      { url },
    );
    return { signOut };
  }

  it('shows an Account link to the profile page and no Login link', () => {
    renderSignedIn();
    expect(within(mainNav()).getByRole('link', { name: 'Account' }).getAttribute('href')).toBe(ROUTES.profile);
    expect(within(mainNav()).queryByRole('link', { name: 'Login' })).toBeNull();
  });

  it('signs out and goes to the home page when Log out is pressed', async () => {
    const actor = userEvent.setup();
    const { signOut } = renderSignedIn();

    await actor.click(within(mainNav()).getByRole('button', { name: 'Log out' }));

    expect(signOut).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(currentLocation()).toBe(ROUTES.home));
  });

  it('stays on the page when signing out fails', async () => {
    const actor = userEvent.setup();
    const { signOut } = renderSignedIn(vi.fn().mockRejectedValue(new Error('offline')));

    await actor.click(within(mainNav()).getByRole('button', { name: 'Log out' }));

    await vi.waitFor(() => expect(signOut).toHaveBeenCalled());
    expect(currentLocation()).toBe(countyPath('cork'));
  });
});

describe('navigation bar when signed out', () => {
  it('shows Login and no Log out button', () => {
    renderAt(countyPath('cork'));
    expect(within(mainNav()).getByRole('link', { name: 'Login' })).toBeTruthy();
    expect(within(mainNav()).queryByRole('button', { name: 'Log out' })).toBeNull();
    expect(within(mainNav()).queryByRole('link', { name: 'Account' })).toBeNull();
  });
});
