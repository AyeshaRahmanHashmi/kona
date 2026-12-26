// Keep these in step with OPEN_HOUR / CLOSE_HOUR in backend/.env
export const OPEN_HOUR = 8;
export const CLOSE_HOUR = 22;
export const REDEEM_POINTS = 200;

export const PUBLIC_LINKS = [
  { to: '/spaces', label: 'Spaces' },
  { to: '/menu', label: 'Menu' },
  { to: '/memberships', label: 'Memberships' },
  { to: '/events', label: 'Events' },
  { to: '/blog', label: 'Blog' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];
export const MEMBER_LINKS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/book', label: 'Book a Seat' },
  { to: '/my-bookings', label: 'My Bookings' },
  { to: '/rewards', label: 'Rewards' },
  { to: '/profile', label: 'Profile & Settings' },
];
export const ADMIN_LINKS = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/bookings', label: 'Bookings' },
  { to: '/admin/spaces', label: 'Spaces & Seats' },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/content', label: 'Content' },
  { to: '/admin/reports', label: 'Reports' },
];
