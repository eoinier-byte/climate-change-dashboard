// Every route in the site map, defined once. Pages and tests import from here
// so a path is never typed twice. Other stories plug in by replacing the page
// file, not by changing these paths.
export const ROUTES = {
  home: '/',
  compare: '/compare',
  county: '/county/:slug',
  seaLevel: '/sea-level',
  about: '/about',
  login: '/login',
  register: '/register',
  profile: '/profile',
  forgotPassword: '/forgot-password',
  // The three pages the emails link to (docs/api.md, "Links sent by email"): each address ends with /{user_id}/{code}
  recovery: '/recovery/:userId/:code',
  verifyEmail: '/verify-email/:userId/:code',
  emailUpdated: '/email-updated/:userId/:code',
};

// Build a real county URL from a slug, e.g. countyPath('cork') -> '/county/cork'
export const countyPath = (slug) => `/county/${slug}`;
