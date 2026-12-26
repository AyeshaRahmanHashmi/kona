import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container inner">
        <div>
          Open daily, 8:00 to 22:00.
        </div>
        <div className="row">
          <Link to="/spaces">Spaces</Link>
          <Link to="/memberships">Memberships</Link>
          <Link to="/contact">Contact</Link>
        </div>
        <div>© {new Date().getFullYear()} Kona Study Café</div>
      </div>
    </footer>
  );
}
